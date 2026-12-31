// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ICreditRanking {
    function directReferrals(address user) external view returns (uint32);
    function totalRepaid(address user) external view returns (uint256);
    function progress(address user)
        external
        view
        returns (uint256 currentLevel, uint256 completedRequests, uint256 lastLoanAt);
    function delinquent(address user) external view returns (bool);
    function totalLiquidity(address token) external view returns (uint256);
    function outstandingLoans(address token) external view returns (uint256);
    function prizePool(address token) external view returns (uint256);
    function payPrizePool(address token, address to, uint256 amount) external;
}

interface IFameStreakRanking {
    function streakDays(address user) external view returns (uint32);
}

/// @title QuatriviumRanking
/// @notice Ranking of four boards of four hundred seats. Each board has four
///         divisions of one hundred seats: I (1-100), II (101-200), III (201-300) and IV (301-400).
///         The metric only ranks and unlocks thresholds; points come from the seat (401 - seat) and
///         unlocked thresholds multiply the points of that board. Each division has its
///         own threshold ladder: division I uses the board base and each division
///         below doubles it. The monthly prize is distributed in proportion to the points of
///         eligible accounts (level 15 and above, not delinquent).
/// @dev No administrators. Prize money lives in the core prize pool
///      (QuatriviumCredit.prizePool), funded with 25% of pool inflows.
///      Nothing in this contract can touch the lending pool capital.
contract QuatriviumRanking is ReentrancyGuard {
    uint8 public constant BOARD_REFERRALS = 0;
    uint8 public constant BOARD_LOANS = 1;
    uint8 public constant BOARD_STREAK = 2;
    uint8 public constant BOARD_LEVEL = 3;
    uint256 public constant BOARDS = 4;
    /// @notice Seats per board: four divisions of one hundred.
    uint256 public constant BOARD_SIZE = 400;
    /// @notice Seats per division.
    uint256 public constant DIVISION_SIZE = 100;
    /// @notice Divisions per board: I, II, III and IV.
    uint256 public constant DIVISION_COUNT = 4;
    /// @notice Below this level the seat is stored but does not count for the prize.
    uint256 public constant MIN_LEVEL = 15;
    /// @notice 0.5% of free cash above the 20% floor.
    uint256 public constant POT_BPS = 50;
    uint256 public constant FLOOR_BPS = 2000;
    /// @notice Days after month close before another account can claim on your behalf.
    uint256 public constant CLAIM_WINDOW_DAYS = 30;
    /// @notice Days after month close when the prize expires and stays in the pool.
    uint256 public constant CLAIM_DAYS = 60;
    /// @notice Commission of the claimer, deducted from the winner prize.
    uint256 public constant COMMISSION_BPS = 1000;
    /// @notice The ranking month is exactly 30 days.
    uint256 public constant PERIOD = 30 days;
    /// @notice Participants added up per transaction when closing a month (keeps gas bounded).
    uint256 public constant PAGE_SIZE = 200;

    address public immutable token;
    address public immutable credit;
    address public immutable fame;

    // Written per seat through a storage reference in _place/_reindex; Slither cannot see that write.
    // slither-disable-next-line uninitialized-state
    mapping(uint8 => address[400]) private _boards;
    /// @notice Filled seats per board: seats 1..length are occupied.
    uint256[4] private _length;
    /// @notice Seat 1..400 of each account on each board. Zero if not placed.
    mapping(address => mapping(uint8 => uint256)) public placeOf;
    /// @notice Best metric seen for each account on each board. It never decreases.
    mapping(address => uint256[4]) private _metric;
    mapping(address => bool) private _onAnyBoard;
    address[] private _participants;
    /// @notice Monthly prize already claimed.
    mapping(uint256 => mapping(address => bool)) public claimed;
    /// @notice Monthly pot, fixed when someone claims after the month closes.
    mapping(uint256 => uint256) public lockedPot;
    mapping(uint256 => uint256) public lockedPoints;
    mapping(uint256 => bool) private _closed;
    mapping(uint256 => uint256) private _pageCursor;

    event RankingJoined(address indexed user, uint256 referidos, uint256 paid, uint256 streaks, uint256 level);
    event BoardUpdated(uint8 indexed board, address indexed user, uint256 metrica, uint256 seat);
    event PeriodClosed(uint256 indexed period, uint256 pot, uint256 points);
    event PrizeClaimed(
        uint256 indexed period,
        address indexed winner,
        address indexed cobrador,
        uint256 amount,
        uint256 comision
    );

    error ZeroAddress();
    error InvalidPeriod();
    error ClaimWindowClosed();
    error AlreadyClaimed();
    error NotEligible();
    error NothingToPay();
    error NotClosed();

    constructor(address token_, address credit_, address fama_) {
        if (token_ == address(0) || credit_ == address(0) || fama_ == address(0)) revert ZeroAddress();
        token = token_;
        credit = credit_;
        fame = fama_;
    }

    // ---------------------------------------------------------------- divisions

    /// @notice Division of a seat: 0 = I (1-100), 1 = II, 2 = III and 3 = IV (301-400).
    /// @dev Off the board it returns DIVISION_COUNT, which has no thresholds or points.
    function divisionOf(uint256 seat) public pure returns (uint8) {
        if (seat == 0 || seat > BOARD_SIZE) return uint8(DIVISION_COUNT);
        return uint8((seat - 1) / DIVISION_SIZE);
    }

    // ---------------------------------------------------------------- thresholds

    /// @notice Base threshold ladder of each board: the one for division I.
    function baseThreshold(uint8 board, uint8 step) public pure returns (uint256) {
        if (step > 4) return 0;
        if (board == BOARD_REFERRALS) {
            uint256[5] memory t = [uint256(5), 25, 100, 400, 1000];
            return t[step];
        }
        if (board == BOARD_LOANS) {
            uint256[5] memory t = [uint256(100e18), 500e18, 2000e18, 10000e18, 50000e18];
            return t[step];
        }
        if (board == BOARD_STREAK) {
            uint256[5] memory t = [uint256(7), 30, 100, 200, 365];
            return t[step];
        }
        uint256[5] memory t = [uint256(15), 30, 60, 100, 200];
        return t[step];
    }

    /// @notice Threshold of a division: the board base doubles for each division below.
    function threshold(uint8 board, uint8 division, uint8 step) public pure returns (uint256) {
        if (division >= DIVISION_COUNT) return 0;
        return baseThreshold(board, step) << division;
    }

    /// @notice Step added by each unlocked threshold: +0.25, +0.25, +0.5, +0.5, +0.5.
    function stepBps(uint8 step) public pure returns (uint256) {
        if (step == 0) return 2500;
        if (step == 1) return 2500;
        if (step == 2 || step == 3 || step == 4) return 5000;
        return 0;
    }

    /// @notice Multiplier in basis points: 10,000 (x1) up to 30,000 (x3).
    function multiplierBps(uint8 board, uint8 division, uint256 metrica) public pure returns (uint256 mult) {
        mult = 10000;
        for (uint8 i = 0; i < 5; ++i) {
            uint256 u = threshold(board, division, i);
            if (u != 0 && metrica >= u) mult += stepBps(i);
        }
    }

    // ------------------------------------------------------------------ boards

    /// @notice Reads the four metrics from the source contracts.
    function metricOf(address user)
        public
        view
        returns (uint32 referidos, uint256 paid, uint32 streaks, uint256 level, bool delinquentNow)
    {
        ICreditRanking core = ICreditRanking(credit);
        referidos = core.directReferrals(user);
        paid = core.totalRepaid(user);
        (uint256 n, , ) = core.progress(user);
        level = n == 0 ? 1 : n;
        delinquentNow = core.delinquent(user);
        streaks = IFameStreakRanking(fame).streakDays(user);
    }

    /// @notice Records the caller metric and places it on all four boards.
    function join() external nonReentrant {
        (uint32 refs, uint256 paid, uint32 streakDayCount, uint256 level, ) = metricOf(msg.sender);
        uint256[4] memory m = [uint256(refs), paid, uint256(streakDayCount), level];
        for (uint8 t = 0; t < BOARDS; ++t) {
            if (m[t] > _metric[msg.sender][t]) _metric[msg.sender][t] = m[t];
            if (_metric[msg.sender][t] > 0) _place(t, msg.sender, _metric[msg.sender][t]);
        }
        emit RankingJoined(msg.sender, m[0], m[1], m[2], m[3]);
    }

    /// @dev The row is always packed from seat 1: the gap shifts down.
    ///      Each seat value is the stored best metric, so it is not duplicated;
    ///      the loop only walks the filled seats (_length), not all four hundred.
    function _place(uint8 t, address who, uint256 value) internal {
        address[400] storage row = _boards[t];
        uint256 length = _length[t];
        uint256 currentPayee = placeOf[who][t];
        uint256 since = BOARD_SIZE;
        if (currentPayee != 0) {
            uint256 idx = currentPayee - 1;
            for (uint256 i = idx; i + 1 < length; ++i) {
                row[i] = row[i + 1];
            }
            row[length - 1] = address(0);
            length -= 1;
            placeOf[who][t] = 0;
            since = idx;
        }

        uint256 pos = length;
        for (uint256 i = 0; i < length; ++i) {
            if (_metric[row[i]][t] < value) {
                pos = i;
                break;
            }
        }
        if (pos >= BOARD_SIZE) {
            _length[t] = length;
            _reindex(t, since, length);
            _reviewParticipation(who);
            return;
        }
        if (pos < since) since = pos;

        address left = length == BOARD_SIZE ? row[BOARD_SIZE - 1] : address(0);
        uint256 fin = length < BOARD_SIZE ? length : BOARD_SIZE - 1;
        for (uint256 i = fin; i > pos; --i) {
            row[i] = row[i - 1];
        }
        row[pos] = who;
        if (length < BOARD_SIZE) length += 1;
        _length[t] = length;
        if (left != address(0) && left != who) placeOf[left][t] = 0;
        _reindex(t, since, length);
        _reviewParticipation(left);
        _reviewParticipation(who);
        emit BoardUpdated(t, who, value, pos + 1);
    }

    function _reindex(uint8 t, uint256 since, uint256 length) internal {
        address[400] storage row = _boards[t];
        for (uint256 i = since; i < length; ++i) {
            placeOf[row[i]][t] = i + 1;
        }
    }

    function _isOnBoard(address who) internal view returns (bool) {
        for (uint8 t = 0; t < BOARDS; ++t) {
            if (placeOf[who][t] != 0) return true;
        }
        return false;
    }

    function _reviewParticipation(address who) internal {
        if (who == address(0)) return;
        bool dentro = _isOnBoard(who);
        if (dentro && !_onAnyBoard[who]) {
            _onAnyBoard[who] = true;
            _participants.push(who);
        } else if (!dentro && _onAnyBoard[who]) {
            _onAnyBoard[who] = false;
            uint256 n = _participants.length;
            for (uint256 i = 0; i < n; ++i) {
                if (_participants[i] == who) {
                    _participants[i] = _participants[n - 1];
                    _participants.pop();
                    break;
                }
            }
        }
    }

    /// @notice True once the whole month has been added up and closed.
    function periodClosed(uint256 period) external view returns (bool) {
        return _closed[period];
    }

    /// @notice A board row, from seat 1 to 400.
    function board(uint8 t) external view returns (address[400] memory) {
        return _boards[t];
    }

    function participantCount() external view returns (uint256) {
        return _participants.length;
    }

    // ------------------------------------------------------------------ points

    /// @notice (401 - seat) x division multiplier of that seat. Outside the top 400: zero.
    function pointsOf(address who) public view returns (uint256 total) {
        for (uint8 t = 0; t < BOARDS; ++t) {
            uint256 p = placeOf[who][t];
            if (p == 0 || p > BOARD_SIZE) continue;
            uint8 division = divisionOf(p);
            uint256 mult = multiplierBps(t, division, _metric[who][t]);
            total += ((BOARD_SIZE + 1 - p) * mult) / 10000;
        }
    }

    /// @notice Claimable only from level 15 and not delinquent.
    function isEligible(address who) public view returns (bool) {
        ICreditRanking core = ICreditRanking(credit);
        (uint256 level, , ) = core.progress(who);
        return level >= MIN_LEVEL && !core.delinquent(who);
    }

    function eligiblePoints() public view returns (uint256 total) {
        uint256 n = _participants.length;
        for (uint256 i = 0; i < n; ++i) {
            address who = _participants[i];
            if (!isEligible(who)) continue;
            total += pointsOf(who);
        }
    }

    // ----------------------------------------------------------------------- pot

    function prizePool() public view returns (uint256) {
        return ICreditRanking(credit).prizePool(token);
    }

    function _freeCash() internal view returns (uint256) {
        ICreditRanking core = ICreditRanking(credit);
        uint256 liq = core.totalLiquidity(token);
        uint256 out = core.outstandingLoans(token);
        return liq > out ? liq - out : 0;
    }

    /// @notice Monthly pot: 0.5% of free cash above the 20% floor, never more than the prize pool.
    function pot() public view returns (uint256) {
        uint256 cash = _freeCash();
        uint256 floor = (ICreditRanking(credit).totalLiquidity(token) * FLOOR_BPS) / 10000;
        if (cash <= floor) return 0;
        uint256 cap = ((cash - floor) * POT_BPS) / 10000;
        uint256 h = prizePool();
        return cap < h ? cap : h;
    }

    function currentPeriod() public view returns (uint256) {
        return block.timestamp / PERIOD;
    }

    /// @dev Fixes the pot and points of a closed month, in pages. Anyone may call it as many
    ///      times as needed; the month is closed when the last participant page has been added up.
    function closePeriod(uint256 period) public {
        if (period >= currentPeriod()) revert InvalidPeriod();
        if (_closed[period]) return;
        lockedPot[period] = pot();
        uint256 total = _participants.length;
        uint256 from = _pageCursor[period];
        uint256 to = from + PAGE_SIZE;
        if (to > total) to = total;
        uint256 acc = lockedPoints[period];
        for (uint256 i = from; i < to; i++) {
            address who = _participants[i];
            if (!isEligible(who)) continue;
            acc += pointsOf(who);
        }
        _pageCursor[period] = to;
        lockedPoints[period] = acc;
        if (to >= total) {
            _closed[period] = true;
            emit PeriodClosed(period, lockedPot[period], lockedPoints[period]);
        }
    }

    function _potAndTotal(uint256 period) internal view returns (uint256 potP, uint256 totalP) {
        if (period == currentPeriod()) return (pot(), eligiblePoints());
        if (!_closed[period]) return (0, 0);
        return (lockedPot[period], lockedPoints[period]);
    }

    /// @notice An account share for a month, in LUSD (18 decimals).
    function prizeOf(address who, uint256 period) public view returns (uint256) {
        if (period > currentPeriod()) return 0;
        if (block.timestamp >= (period + 1) * PERIOD + CLAIM_DAYS * 1 days) return 0;
        if (!isEligible(who)) return 0;
        (uint256 potP, uint256 totalP) = _potAndTotal(period);
        if (potP == 0 || totalP == 0) return 0;
        uint256 amount = (potP * pointsOf(who)) / totalP;
        uint256 h = prizePool();
        return amount > h ? h : amount;
    }

    /// @notice Claims the monthly prize of a closed month. Winner only.
    function claim(uint256 period) external nonReentrant {
        if (period >= currentPeriod()) revert InvalidPeriod();
        if (block.timestamp >= (period + 1) * PERIOD + CLAIM_DAYS * 1 days) revert ClaimWindowClosed();
        if (!_closed[period]) closePeriod(period);
        if (!_closed[period]) revert NotClosed();
        if (claimed[period][msg.sender]) revert AlreadyClaimed();
        if (!isEligible(msg.sender)) revert NotEligible();
        uint256 amount = prizeOf(msg.sender, period);
        if (amount == 0) revert NothingToPay();
        claimed[period][msg.sender] = true;
        ICreditRanking(credit).payPrizePool(token, msg.sender, amount);
        emit PrizeClaimed(period, msg.sender, msg.sender, amount, 0);
    }

    /// @notice Claims on someone else behalf after 30 days unclaimed. The commission comes from their prize.
    function claimFor(address who, uint256 period) external nonReentrant {
        if (period >= currentPeriod()) revert InvalidPeriod();
        uint256 since = (period + 1) * PERIOD + CLAIM_WINDOW_DAYS * 1 days;
        if (block.timestamp < since) revert ClaimWindowClosed();
        if (block.timestamp >= (period + 1) * PERIOD + CLAIM_DAYS * 1 days) revert ClaimWindowClosed();
        if (!_closed[period]) closePeriod(period);
        if (!_closed[period]) revert NotClosed();
        if (claimed[period][who]) revert AlreadyClaimed();
        uint256 amount = prizeOf(who, period);
        if (amount == 0) revert NothingToPay();
        uint256 comision = (amount * COMMISSION_BPS) / 10000;
        claimed[period][who] = true;
        ICreditRanking(credit).payPrizePool(token, who, amount - comision);
        if (comision > 0) ICreditRanking(credit).payPrizePool(token, msg.sender, comision);
        emit PrizeClaimed(period, who, msg.sender, amount, comision);
    }
}
