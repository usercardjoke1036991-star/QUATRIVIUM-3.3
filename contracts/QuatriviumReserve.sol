// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface IFamePoolPay {
    function payFromPool(address to, uint256 amount) external;
}

interface ICollectionsReserve {
    function nextPayee(uint8 via) external returns (address);
}

interface ICreditView {
    function referralNodes(address user) external view returns (address parent, bool activationBonusClaimed);
    function delinquent(address user) external view returns (bool);
    function accounts(address user)
        external
        view
        returns (
            uint256 currentLevel,
            uint256 activePrincipal,
            uint256 dueAt,
            bool inDefault,
            address activeToken,
            uint256 appliedRateBps
        );
    function progressOf(address user)
        external
        view
        returns (uint256 currentLevel, uint256 completedRequests, uint256 lastLoanAt);
    function admins(address) external view returns (bool);
    function founder() external view returns (address);
    function collections() external view returns (address);
}

/**
 * @title QuatriviumReserve
 * @notice Credit sibling: 30-day LUSD lock with a 12% annual cap.
 *         Principal is returned. Yield comes from a separate pot, not from the lending pool.
 *         Governance: 3 admins, 2-of-3 quorum and 72 h. Nobody can withdraw the pot. No owner or guardians.
 *         EIP-170: lives outside Credit.
 */
contract QuatriviumReserve is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant LOCK = 30 days;
    uint256 public constant MAX_APY_BP = 1200;
    uint256 public constant YEAR = 365 days;
    uint256 public constant MID_TIER = 50e18;
    uint256 public constant HIGH_TIER = 500e18;
    uint256 public constant MIN_LEVEL = 10;
    uint256 public constant CHANGE_DELAY = 72 hours;
    uint256 public constant BOOST_COOLDOWN = 1 days;
    uint256 public constant BOOST_DAILY_CAP = 50e18;
    uint256 public constant MAX_ADMINS = 3;

    IERC20 public immutable token;
    address public immutable credit;
    address public immutable fame;
    uint256 public pot;
    address public immutable onboardingSource;
    uint256 public totalLocked;
    uint256 public boostUsedToday;
    uint256 public boostDayStart;

    mapping(address => bool) public admins;
    address[] public adminList;
    uint256 public requiredConfirmations;
    mapping(bytes4 => bool) public allowedAdminSelector;
    struct AdminProposal {
        address proposer;
        uint256 eta;
        bytes data;
        uint256 confirms;
        bool executed;
        bool cancelled;
    }
    uint256 public proposalCount;
    mapping(uint256 => AdminProposal) public proposals;
    mapping(uint256 => mapping(address => bool)) public confirmed;

    struct Position {
        uint256 principal;
        uint256 since;
        bool active;
        bool inNetwork;
    }

    mapping(address => Position) public positions;
    mapping(address => uint256) public boostPaid;
    mapping(bytes32 => bool) public boostUsed;
    mapping(address => uint256) public lastBoostAt;

    error Unauthorized();
    error SoloEOA();
    error ZeroAmount();
    error ActivePosition();
    error NothingToMove();
    error StillLocked();
    error InDefault();
    error ZeroAddress();
    error AlreadyPaid();
    error LevelTooLow();
    error OnlyAdmin();
    error TimelockActive();
    error SameKey();
    error DailyCap();
    error BoostClosed();
    error QuorumNotReached();

    event Locked(address indexed user, uint256 amount, uint256 desbloqueo);
    event Unlocked(address indexed user, uint256 principal, uint256 yield, uint256 founderFee);
    event Renewed(address indexed user, uint256 principal, uint256 yield, uint256 founderFee);
    event PotFunded(address indexed de, uint256 amount);
    event CommissionBoost(address indexed beneficiary, uint256 baseAmount, uint256 extra, uint256 founderFee);
    event AdminAdded(address indexed admin);
    event AdminRemoved(address indexed admin);
    event AdminProposed(uint256 indexed id, address indexed proposer, bytes4 selector);
    event AdminConfirmed(uint256 indexed id, address indexed confirmante, uint256 confirms);

    modifier onlyAdmin() {
        if (!admins[msg.sender]) revert OnlyAdmin();
        _;
    }

    modifier onlyEOA() {
        if (msg.sender != tx.origin || msg.sender.code.length != 0) revert SoloEOA();
        _;
    }

    constructor(
        address token_,
        address founder_,
        address credit_,
        address famaCaja_,
        address alta_,
        address[] memory admins_
    ) {
        if (token_ == address(0) || founder_ == address(0) || credit_ == address(0) || alta_ == address(0)) {
            revert ZeroAddress();
        }
        if (admins_.length != MAX_ADMINS) revert QuorumNotReached();
        token = IERC20(token_);
        credit = credit_;
        fame = famaCaja_;
        onboardingSource = alta_;
        requiredConfirmations = 2;
        for (uint256 i = 0; i < admins_.length; i++) {
            if (admins_[i] == address(0) || admins[admins_[i]]) revert ZeroAddress();
            admins[admins_[i]] = true;
            adminList.push(admins_[i]);
        }
        allowedAdminSelector[this.addAdmin.selector] = true;
        allowedAdminSelector[this.removeAdmin.selector] = true;
    }

    function founder() public view returns (address) {
        return ICreditView(credit).founder();
    }

    /// @notice Founder fee: paid to the Reserve channel (3) of QuatriviumCollections.
    function _reservePayee() internal returns (address to) {
        to = ICollectionsReserve(ICreditView(credit).collections()).nextPayee(3);
        if (to == address(0)) revert ZeroAddress();
    }

    function tier(uint256 principal) public pure returns (uint256) {
        if (principal >= HIGH_TIER) return 3;
        if (principal >= MID_TIER) return 2;
        return 1;
    }

    function networkBoostBps(uint256 t) public pure returns (uint256) {
        if (t == 3) return 2000;
        if (t == 2) return 1000;
        return 0;
    }

    function founderFeeBps(uint256 t) public pure returns (uint256) {
        if (t == 3) return 1200;
        if (t == 2) return 800;
        return 500;
    }

    function currentApyBps() public view returns (uint256) {
        if (totalLocked == 0) return MAX_APY_BP;
        uint256 raw = (pot * 10000) / totalLocked;
        return raw > MAX_APY_BP ? MAX_APY_BP : raw;
    }

    function reserveHealth() external view returns (uint256 pot_, uint256 bloqueado_, uint256 apyBps) {
        return (pot, totalLocked, currentApyBps());
    }

    /// @notice Period cap: 12% annual. If the pot is short, the payout is reduced without reverting.
    function yieldCap(uint256 principal, uint256 elapsed) public pure returns (uint256) {
        if (elapsed > LOCK) elapsed = LOCK;
        return (principal * MAX_APY_BP * elapsed) / (10000 * YEAR);
    }

    function unlockAt(address user) public view returns (uint256) {
        Position memory p = positions[user];
        if (!p.active) return 0;
        return p.since + LOCK;
    }

    function lock(uint256 amount) external onlyEOA nonReentrant {
        if (amount < 1e18) revert ZeroAmount();
        Position storage p = positions[msg.sender];
        if (p.active) revert ActivePosition();
        _requireEligible();

        bool inNetwork = false;
        if (credit != address(0)) {
            // Only the parent matters from the referral node.
            (address parent,) = ICreditView(credit).referralNodes(msg.sender);
            inNetwork = parent != address(0);
        }

        token.safeTransferFrom(msg.sender, address(this), amount);
        positions[msg.sender] = Position(amount, block.timestamp, true, inNetwork);
        totalLocked += amount;
        boostPaid[msg.sender] = 0;
        emit Locked(msg.sender, amount, block.timestamp + LOCK);
    }

    function unlock() external nonReentrant {
        (uint256 principal, uint256 userPay, uint256 founderCut) = _close(false);
        emit Unlocked(msg.sender, principal, userPay, founderCut);
    }

    function renew() external onlyEOA nonReentrant {
        _requireEligible();
        (uint256 principal, uint256 userPay, uint256 founderCut) = _close(true);
        emit Renewed(msg.sender, principal, userPay, founderCut);
    }

    function fundPot(uint256 amount) external onlyEOA nonReentrant {
        if (amount == 0) revert ZeroAmount();
        token.safeTransferFrom(msg.sender, address(this), amount);
        pot += amount;
        emit PotFunded(msg.sender, amount);
    }

    function onOnboarding(uint256 amount) external {
        if (msg.sender != onboardingSource) revert OnlyAdmin();
        if (amount == 0) revert ZeroAmount();
        pot += amount;
        if (token.balanceOf(address(this)) < totalLocked + pot) revert NothingToMove();
        emit PotFunded(msg.sender, amount);
    }

    function boostId(address beneficiary, uint256 baseAmount, bytes32 salt) public view returns (bytes32) {
        return keccak256(abi.encode(block.chainid, credit, beneficiary, baseAmount, salt));
    }

    /// @notice Extra on a network commission paid by Credit. Paid from the pool, not from the pot.
    ///         100% on-chain: called directly by credit while distributing interest (no attester).
    function payCommissionBoost(address beneficiary, uint256 baseAmount, bytes32 salt)
        external
        nonReentrant
    {
        if (msg.sender != credit) revert Unauthorized();
        if (beneficiary == address(0) || baseAmount == 0 || salt == bytes32(0)) revert ZeroAmount();
        bytes32 id = boostId(beneficiary, baseAmount, salt);
        if (boostUsed[id]) revert AlreadyPaid();
        if (lastBoostAt[beneficiary] != 0 && block.timestamp < lastBoostAt[beneficiary] + BOOST_COOLDOWN) {
            revert AlreadyPaid();
        }

        (uint256 extra, uint256 founderCut) = commissionExtra(beneficiary, baseAmount);
        // Zero means "no extra to move", not a balance.
        if (extra == 0) revert NothingToMove();
        _consumeDailyCap(extra);

        if (fame == address(0)) revert ZeroAddress();
        boostUsed[id] = true;
        lastBoostAt[beneficiary] = block.timestamp;
        boostPaid[beneficiary] += extra;
        uint256 userPay = extra - founderCut;
        if (userPay > 0) IFamePoolPay(fame).payFromPool(beneficiary, userPay);
        if (founderCut > 0) IFamePoolPay(fame).payFromPool(_reservePayee(), founderCut);
        emit CommissionBoost(beneficiary, baseAmount, extra, founderCut);
    }

    function commissionExtra(address beneficiary, uint256 baseAmount) public view returns (uint256 extra, uint256 founderCut) {
        Position memory p = positions[beneficiary];
        if (!p.active || baseAmount == 0) return (0, 0);
        uint256 t = tier(p.principal);
        // The fee is computed on the already rounded extra.
        extra = (baseAmount * networkBoostBps(t)) / 10000;
        uint256 cap = (p.principal * networkBoostBps(t)) / 10000;
        uint256 ya = boostPaid[beneficiary];
        if (ya >= cap) return (0, 0);
        uint256 room = cap - ya;
        if (extra > room) extra = room;
        // The founder collects a fee on the payable extra.
        founderCut = (extra * founderFeeBps(t)) / 10000;
    }

    function proposeAdmin(bytes calldata data) external onlyAdmin returns (uint256 id) {
        if (data.length < 4 || !allowedAdminSelector[bytes4(data)]) revert Unauthorized();
        id = ++proposalCount;
        proposals[id] = AdminProposal({
            proposer: msg.sender,
            eta: block.timestamp + CHANGE_DELAY,
            data: data,
            confirms: 1,
            executed: false,
            cancelled: false
        });
        confirmed[id][msg.sender] = true;
        emit AdminProposed(id, msg.sender, bytes4(data));
    }

    function confirmAdmin(uint256 id) external onlyAdmin {
        AdminProposal storage p = proposals[id];
        if (p.eta == 0 || p.executed || p.cancelled || confirmed[id][msg.sender]) revert Unauthorized();
        confirmed[id][msg.sender] = true;
        p.confirms += 1;
        emit AdminConfirmed(id, msg.sender, p.confirms);
    }

    function _currentVotes(uint256 id) internal view returns (uint256 n) {
        uint256 len = adminList.length;
        for (uint256 i; i < len; ++i) {
            if (confirmed[id][adminList[i]]) n += 1;
        }
    }

    function executeAdmin(uint256 id) external onlyAdmin {
        AdminProposal storage p = proposals[id];
        if (p.eta == 0 || p.executed || p.cancelled) revert NothingToMove();
        if (block.timestamp < p.eta) revert TimelockActive();
        if (_currentVotes(id) < 2) revert QuorumNotReached();
        if (!allowedAdminSelector[bytes4(p.data)]) revert Unauthorized();
        p.executed = true;
        (bool ok,) = address(this).call(p.data);
        if (!ok) revert NothingToMove();
    }

    function addAdmin(address next) external {
        if (msg.sender != address(this)) revert OnlyAdmin();
        if (next == address(0) || admins[next] || adminList.length >= MAX_ADMINS) revert ZeroAddress();
        admins[next] = true;
        adminList.push(next);
        emit AdminAdded(next);
    }

    function removeAdmin(address admin) external {
        if (msg.sender != address(this)) revert OnlyAdmin();
        if (!admins[admin] || adminList.length <= 2) revert QuorumNotReached();
        admins[admin] = false;
        for (uint256 i = 0; i < adminList.length; i++) {
            if (adminList[i] == admin) {
                adminList[i] = adminList[adminList.length - 1];
                adminList.pop();
                break;
            }
        }
        emit AdminRemoved(admin);
    }

    function _consumeDailyCap(uint256 extra) internal {
        // Zero means the daily window has not started yet.
        if (boostDayStart == 0 || block.timestamp >= boostDayStart + 1 days) {
            boostDayStart = block.timestamp;
            boostUsedToday = 0;
        }
        if (boostUsedToday + extra > BOOST_DAILY_CAP) revert DailyCap();
        boostUsedToday += extra;
    }

    /// @dev lock/renew enforce default status and level 10. unlock does not, so principal is never trapped.
    function _requireEligible() internal view {
        if (credit == address(0)) return;
        ICreditView creditView = ICreditView(credit);
        if (creditView.delinquent(msg.sender)) revert InDefault();
        // Only amount, due date and default flag matter from the debt.
        (, uint256 activePrincipal, uint256 dueAt, bool inDefault,,) = creditView.accounts(msg.sender);
        if (inDefault || (activePrincipal > 0 && dueAt > 0 && block.timestamp > dueAt)) {
            revert InDefault();
        }
        // Only the level matters from the progress.
        (uint256 level,,) = creditView.progressOf(msg.sender);
        if (level < MIN_LEVEL) revert LevelTooLow();
    }

    function _close(bool renovarPos) internal returns (uint256 principal, uint256 userPay, uint256 founderCut) {
        Position storage p = positions[msg.sender];
        if (!p.active) revert NothingToMove();
        if (block.timestamp < p.since + LOCK) revert StillLocked();

        principal = p.principal;
        (userPay, founderCut) = _payYield(p);

        if (renovarPos) {
            p.since = block.timestamp;
            boostPaid[msg.sender] = 0;
            if (credit != address(0)) {
                // Only the parent matters from the referral node.
                (address parent,) = ICreditView(credit).referralNodes(msg.sender);
                p.inNetwork = parent != address(0);
            }
        } else {
            totalLocked -= principal;
            delete positions[msg.sender];
            delete boostPaid[msg.sender];
            token.safeTransfer(msg.sender, principal);
        }
        if (userPay > 0) token.safeTransfer(msg.sender, userPay);
        if (founderCut > 0) token.safeTransfer(_reservePayee(), founderCut);
    }

    function _payYield(Position memory p) internal returns (uint256 userPay, uint256 founderCut) {
        uint256 elapsed = block.timestamp - p.since;
        uint256 cap = yieldCap(p.principal, elapsed);
        uint256 t = tier(p.principal);
        uint256 gross = cap < pot ? cap : pot;
        founderCut = (gross * founderFeeBps(t)) / 10000;
        userPay = gross - founderCut;
        if (p.inNetwork) {
            uint256 extra = (userPay * networkBoostBps(t)) / 10000;
            uint256 leftover = pot - gross;
            if (extra > leftover) extra = leftover;
            // The cap covers the whole period (founder + user), not just the user share.
            if (gross + extra > cap) extra = cap - gross;
            userPay += extra;
            gross += extra;
        }
        pot -= gross;
    }
}
