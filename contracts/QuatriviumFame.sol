// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface IOnboardingStreak {
    function registered(address) external view returns (bool);
    function registeredWithCode(address) external view returns (bool);
}

interface ICreditFame {
    function payRedemption(address token, address to, uint256 amount) external;
    function isDistributionFrozen(address user) external view returns (bool);
    function delinquent(address) external view returns (bool);
    function referralNodes(address)
        external
        view
        returns (address parent, bool activationBonusClaimed);
    function accounts(address)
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

    function founder() external view returns (address);
    function isCommissionReady(address) external view returns (bool);
}

/**
 * @title QuatriviumFame
 * @notice Credit sibling: cash fame, redemption and daily streak.
 *         100 fame per USDT donated or provided, from the first. Onboarding does not pass through donate.
 *         Network fame: generations 2-40 and the founder cut, same scale as money.
 *         Redemption: 500 network fame = 1 LUSD. Profile fame never decreases.
 *         Streak: a referral that borrows and repays adds one day; 1 grace day;
 *         streak fame is never lost; rankings can drop.
 *         EIP-170: lives outside QuatriviumCredit.
 */
contract QuatriviumFame is ReentrancyGuard {
    uint256 public constant FAME_PER_L1_REFERRAL = 100;
    /// @notice 500 network fame per LUSD redeemed. Paid from the pool, not from deposits.
    uint256 public constant FAME_PER_LUSD_REDEEM = 500;
    uint256 public constant FAME_PER_STREAK_DAY = 100;
    uint256 public constant STREAK_GRACE_DAYS = 1;
    uint256 public constant STREAK_MILESTONE_7 = 7;
    uint256 public constant STREAK_MILESTONE_30 = 30;
    uint256 public constant STREAK_MILESTONE_100 = 100;
    uint256 public constant STREAK_MILESTONE_365 = 365;
    uint256 public constant STREAK_REWARD_7 = 5e18;
    uint256 public constant STREAK_REWARD_30 = 25e18;
    uint256 public constant STREAK_REWARD_100 = 100e18;
    uint256 public constant STREAK_REWARD_365 = 500e18;

    address public immutable credit;
    address public immutable token;
    address public immutable onboarding;
    address public immutable reserve;

    /// @notice Fame from donating or providing liquidity. Shown in the profile; not redeemable.
    mapping(address => uint256) public visibleFame;
    mapping(address => uint256) public networkFame;
    mapping(address => uint256) public streakFame;
    mapping(address => uint256) public redeemedNetworkFame;

    struct Streak {
        uint32 dayCount;
        uint32 maxDayCount;
        uint32 lastDay;
        uint32 decayApplied;
        uint32 dayFame;
        uint32 milestoneClaimed;
    }
    mapping(address => Streak) public streaks;
    /// @notice The invitee already added its streak day by paying onboarding with a code.
    mapping(address => bool) public onboardingStreakCounted;

    error OnlyCredit();
    error SoloEOA();
    error ZeroAddress();
    error NotVerified();
    error InvalidFame();
    error NoFame();
    error NoStreakReward();
    error NotClosed();
    error OnlyReserve();

    event FameCredited(address indexed user, uint256 pts);
    event FameRedeemed(address indexed user, uint256 fame, uint256 amount, address indexed token);
    event FameCleared(address indexed user);
    event StreakDayAdded(address indexed sponsor, uint32 dayCount, uint32 dayFame, uint32 day);
    event StreakRewardPaid(address indexed user, uint32 milestone, uint256 amount, address indexed token);

    constructor(address token_, address credit_, address alta_, address reserve_) {
        if (token_ == address(0) || credit_ == address(0) || alta_ == address(0) || reserve_ == address(0)) {
            revert ZeroAddress();
        }
        token = token_;
        credit = credit_;
        onboarding = alta_;
        reserve = reserve_;
    }

    modifier onlyCredit() {
        if (msg.sender != credit) revert OnlyCredit();
        _;
    }

    function networkFameState(address user) external view returns (uint256 earned, uint256 cobrada) {
        earned = networkFame[user];
        cobrada = redeemedNetworkFame[user];
    }

    function availableNetworkFame(address user) public view returns (uint256) {
        uint256 earned = networkFame[user];
        uint256 cobrada = redeemedNetworkFame[user];
        return earned > cobrada ? earned - cobrada : 0;
    }

    function profileFame(address user) public view returns (uint256) {
        return visibleFame[user] + networkFame[user] + streakFame[user];
    }

    function payFromPool(address to, uint256 amount) external {
        if (msg.sender != reserve) revert OnlyReserve();
        if (to == address(0) || amount == 0) revert ZeroAddress();
        ICreditFame(credit).payRedemption(token, to, amount);
    }

    /// @notice Fame from donating or providing liquidity. Not redeemable: profile only.
    function creditVisibleFame(address who, uint256 pts) external onlyCredit {
        if (who == address(0) || pts == 0) return;
        visibleFame[who] += pts;
        emit FameCredited(who, pts);
    }

    function fameForGeneration(uint8 gen) public pure returns (uint256) {
        if (gen <= 1) return 0;
        uint256 bp = gen == 2 ? 800 : gen == 3 ? 600 : gen == 4 ? 400 : gen == 5 ? 200 : gen <= 12 ? 80 : 40;
        return (FAME_PER_L1_REFERRAL * bp) / 1500;
    }

    function creditNetworkFame(address borrower) external onlyCredit {
        if (borrower == address(0)) return;
        ICreditFame core = ICreditFame(credit);
        // referralNodes returns the bonus flag; it is not claimed here.
        (address parent,) = core.referralNodes(borrower);
        address cursor = parent;
        for (uint8 gen = 1; gen <= 40; gen++) {
            if (cursor == address(0) || cursor == borrower) break;
            uint256 pts = fameForGeneration(gen);
            if (pts > 0 && !core.isDistributionFrozen(cursor)) {
                networkFame[cursor] += pts;
                emit FameCredited(cursor, pts);
            }
            // Only the parent is followed; the bonus is not used in the loop.
            (cursor,) = core.referralNodes(cursor);
        }
        // The founder already receives 15% of interest in money and does not earn network fame.
    }

    function wipe(address who) external onlyCredit {
        visibleFame[who] = 0;
        networkFame[who] = 0;
        streakFame[who] = 0;
        redeemedNetworkFame[who] = 0;
        delete streaks[who];
        emit FameCleared(who);
    }

    function currentDay() public view returns (uint32) {
        return uint32(block.timestamp / 1 days);
    }

    function nextStreakMilestone(uint256 cobrado) public pure returns (uint256) {
        // The milestone is an identifier, not a balance.
        if (cobrado == 0) return STREAK_MILESTONE_7;
        // The milestone is an identifier, not a balance.
        if (cobrado == STREAK_MILESTONE_7) return STREAK_MILESTONE_30;
        // The milestone is an identifier, not a balance.
        if (cobrado == STREAK_MILESTONE_30) return STREAK_MILESTONE_100;
        // The milestone is an identifier, not a balance.
        if (cobrado == STREAK_MILESTONE_100) return STREAK_MILESTONE_365;
        return 0;
    }

    function streakMilestoneReward(uint256 milestone) public pure returns (uint256) {
        if (milestone == STREAK_MILESTONE_7) return STREAK_REWARD_7;
        if (milestone == STREAK_MILESTONE_30) return STREAK_REWARD_30;
        if (milestone == STREAK_MILESTONE_100) return STREAK_REWARD_100;
        if (milestone == STREAK_MILESTONE_365) return STREAK_REWARD_365;
        return 0;
    }

    function streakDays(address user) public view returns (uint32) {
        return _daysAfterDecay(streaks[user], currentDay());
    }

    function getStreak(address user)
        external
        view
        returns (
            uint32 dayCount,
            uint32 maxDayCount,
            uint32 lastDay,
            uint32 dayFame,
            uint32 milestoneClaimed,
            uint256 nextMilestone,
            uint256 pendingBonus,
            bool graceActive
        )
    {
        Streak memory r = streaks[user];
        uint32 today = currentDay();
        dayCount = _daysAfterDecay(r, today);
        maxDayCount = r.maxDayCount;
        lastDay = r.lastDay;
        dayFame = r.dayFame;
        milestoneClaimed = r.milestoneClaimed;
        nextMilestone = nextStreakMilestone(milestoneClaimed);
        if (nextMilestone != 0 && dayCount >= nextMilestone) {
            pendingBonus = streakMilestoneReward(nextMilestone);
        }
        graceActive = r.dayCount != 0 && r.lastDay != 0 && today <= r.lastDay + 1 + uint32(STREAK_GRACE_DAYS);
    }

    function claimStreakReward() external nonReentrant {
        if (msg.sender != tx.origin || msg.sender.code.length != 0) revert SoloEOA();
        ICreditFame core = ICreditFame(credit);
        // Only amount, due date and default flag matter from accounts.
        (, uint256 activePrincipal, uint256 dueAt, bool inDefault,,) = core.accounts(msg.sender);
        bool overdue = activePrincipal > 0 && dueAt > 0 && block.timestamp > dueAt;
        if (
            !core.isCommissionReady(msg.sender)
                || core.isDistributionFrozen(msg.sender)
                || core.delinquent(msg.sender)
                || inDefault
                || overdue
        ) revert NotVerified();

        uint32 vis = _persistDecay(msg.sender);
        uint256 next = nextStreakMilestone(streaks[msg.sender].milestoneClaimed);
        if (next == 0 || vis < next) revert NoStreakReward();
        uint256 total = streakMilestoneReward(next);
        streaks[msg.sender].milestoneClaimed = uint32(next);
        core.payRedemption(token, msg.sender, total);
        emit StreakRewardPaid(msg.sender, uint32(next), total, token);
    }

    function redeemNetworkFame(uint256 fame) external nonReentrant {
        if (msg.sender != tx.origin || msg.sender.code.length != 0) revert SoloEOA();
        ICreditFame core = ICreditFame(credit);
        // Only amount, due date and default flag matter from accounts.
        (, uint256 activePrincipal, uint256 dueAt, bool inDefault,,) = core.accounts(msg.sender);
        bool overdue = activePrincipal > 0 && dueAt > 0 && block.timestamp > dueAt;
        if (
            !core.isCommissionReady(msg.sender)
                || core.isDistributionFrozen(msg.sender)
                || core.delinquent(msg.sender)
                || inDefault
                || overdue
        ) revert NotVerified();
        if (fame < FAME_PER_LUSD_REDEEM || fame % FAME_PER_LUSD_REDEEM != 0) revert InvalidFame();
        if (fame > availableNetworkFame(msg.sender)) revert NoFame();
        uint256 payment = (fame * 1e18) / FAME_PER_LUSD_REDEEM;
        redeemedNetworkFame[msg.sender] += fame;
        core.payRedemption(token, msg.sender, payment);
        emit FameRedeemed(msg.sender, fame, payment, token);
    }

    /// @notice Adds the streak day to the sponsor when its invitee paid onboarding with a code.
    /// @dev Called by the Onboarding contract when payment uses a code; if Onboarding is not
    ///      linked, the invitee or its sponsor may call it. Onboarding records the payment flag.
    function creditOnboardingStreak(address child) external {
        bool sinceOnboarding = msg.sender == onboarding;
        if (!sinceOnboarding && (msg.sender != tx.origin || msg.sender.code.length != 0)) revert SoloEOA();
        if (child == address(0)) revert ZeroAddress();
        if (onboardingStreakCounted[child]) revert NotClosed();
        if (!IOnboardingStreak(onboarding).registered(child) || !IOnboardingStreak(onboarding).registeredWithCode(child)) {
            revert NotClosed();
        }
        ICreditFame core = ICreditFame(credit);
        (address parent,) = core.referralNodes(child);
        if (parent == address(0) || parent == child) revert NotClosed();
        if (!sinceOnboarding && msg.sender != child && msg.sender != parent) revert SoloEOA();
        onboardingStreakCounted[child] = true;
        _addDay(parent);
    }

    function _persistDecay(address who) internal returns (uint32 vis) {
        Streak storage r = streaks[who];
        uint32 today = currentDay();
        vis = _daysAfterDecay(r, today);
        // Compares the stored day counter with the visible one.
        if (r.dayCount == vis) return vis;
        r.dayCount = vis;
        if (r.lastDay != 0 && today > r.lastDay + 2) {
            r.decayApplied = today - (r.lastDay + 2);
        }
    }

    function _daysAfterDecay(Streak memory r, uint32 today) internal pure returns (uint32) {
        uint32 dayCount = r.dayCount;
        // Zero means "no streak", not a token balance.
        if (dayCount == 0 || r.lastDay == 0 || today <= r.lastDay + 2) return dayCount;
        uint32 decay = today - (r.lastDay + 2);
        if (decay <= r.decayApplied) return dayCount;
        uint32 extra = decay - r.decayApplied;
        return extra >= dayCount ? 0 : dayCount - extra;
    }

    function _addDay(address parent) internal {
        uint32 today = currentDay();
        Streak storage r = streaks[parent];
        // The same calendar day does not add again.
        if (r.lastDay == today) return;
        uint32 vis = _daysAfterDecay(r, today);
        r.dayCount = vis + 1;
        if (r.dayCount > r.maxDayCount) r.maxDayCount = r.dayCount;
        r.lastDay = today;
        r.decayApplied = 0;
        r.dayFame += 1;
        streakFame[parent] += FAME_PER_STREAK_DAY;
        emit FameCredited(parent, FAME_PER_STREAK_DAY);
        emit StreakDayAdded(parent, r.dayCount, r.dayFame, today);
    }
}
