// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {AggregatorV3Interface} from "./interfaces/AggregatorV3Interface.sol";
import {LoanTierSeed} from "./libraries/LoanTierSeed.sol";
import {ReferralNode} from "./libraries/ReferralNode.sol";
import {QuatriviumFameLib} from "./libraries/QuatriviumFameLib.sol";

interface ICollectionsCredit {
    function nextPayee(uint8 via) external returns (address);
}

/**
 * @title Quatrivium Finance (Sovereign / LUSD)
 * @notice Collateral-free microcredit on Arbitrum One, settled in LUSD at par without a price oracle.
 *         Three admins vote 2 of 3 with a 72 h timelock. They can only pause new loans.
 *         A pause lifts after 7 days, followed by a 7-day cooldown.
 *
 * Scale: 1000 levels, 1 LUSD to 1,000,000 LUSD. Levels 1-100 in LoanTierSeed; 101-1000 in _levelTier.
 * Level 1 = 1e18. Onboarding: 15 LUSD (with code 10 sponsor, 2 pool, 1 founder, 1 welcome,
 * 1 Reserve; without code 12 founder, 2 pool, 1 Reserve). The sponsor is paid at registration.
 * The founder receives 15% of the interest
 * in the same transaction. Founder collections (onboarding, interest, donations and Reserve) are split
 * across 3 wallets by fixed per-channel rotation (QuatriviumCollections). Founder rotation is voted by
 * 2 of 3 admins with 72 h, like every other admin action.
 * Donating or providing liquidity grants visible, non-redeemable fame. Redeemable fame comes from interest paid.
 * Commissions travel up to 40 generations.
 *
 * EIP-170: this file must not exceed 24,576 bytes (an Ethereum limit, not ours).
 * The protocol is not trimmed: each new piece lives in a sibling contract or library
 * (QuatriviumLeveling, QuatriviumFameLib, etc.), each with its own limit.
 *
 * Canonical networks and constants:
 * - Arbitrum One (chainId: 42161):
 *   LUSD (18 dec): 0x93b346b6BC2548dA6A1E7d98E9a421B42541425b
 * - Ethereum Mainnet (chainId: 1, reference):
 *   LUSD (18 dec): 0x5f98805A4E8be255a32880FDeC7F6728C6568bA0
 */
contract QuatriviumCredit is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant TIMELOCK_DELAY = 72 hours;
    uint256 public constant LOAN_PAUSE_PERIOD = 7 days;
    uint256 public constant LOAN_COOLDOWN = 24 hours;
    /// @notice Liquidator reward: 5% of the amount covered by the insurance fund.
    uint256 public constant LIQUIDATION_REWARD_BPS = 500;
    uint256 public constant SEQUENCER_GRACE = 1 hours;
    uint256 internal constant DEFAULT_GRACE = 30 days;
    uint256 internal constant FAME_LOST_PER_DEFAULT_DAY = 10;
    uint256 public constant ORIGINATION_WINDOW = 1 days;
    uint256 public constant MAX_ADMINS = 3;
    uint256 internal constant MAX_LEVEL_TOTAL = 1000;
    /// @notice Requests per level: 5 from level 1 to 500 and 3 from 501 to 1000.
    uint256 public constant REQUESTS_PER_LEVEL = 5;
    uint256 public constant REQUESTS_PER_LEVEL_HIGH = 3;
    uint256 public constant REQUEST_LEVEL_THRESHOLD = 500;
    /// @notice At level 1000 the bonus can be claimed again every 5 on-time repayments.
    uint256 public constant MAX_LEVEL_REPEAT_EVERY = 5;
    /// @notice The 1000 milestone becomes claimable again once milestoneClaimed drops to 900.
    uint256 internal constant MILESTONE_RESET_STEP = 100;

    /// @notice 1 LUSD first seal (firstSeal) backing the first level-1 loan.
    uint256 public constant ACTIVATION_BONUS = 1e18;
    uint8 internal constant MAX_GENERATIONS = 40;
    uint256 internal constant INITIAL_REPUTATION = 100;
    uint256 public constant POINTS_PER_REFERRAL = 50;
    uint256 public constant REFERRAL_BONUS_THRESHOLD = 250;
    uint256 public constant REFERRAL_BONUS = 5e17;
    uint256 internal constant REFERRAL_BONUS_CASH_FLOOR_BPS = 2000;
    /// @notice Milestones 100-1000: 400 / 4k / 7k / 8.5k / 9k / 11.5k / 13.5k / 16k / 18k / 20k.
    /// @dev 15% founder + 15/8/6/4/2% for the first 5 generations. The rest goes to the pool;
    ///      generations 6+ draw from that remainder (0.8%, then 0.4%) without breaching the pool floor.
    uint256 internal constant RECURRING_POOL_BPS = 5000;
    uint256 internal constant POOL_FLOOR_BP = 4000;
    uint256 internal constant FOUNDER_BPS = 1500;
    uint256 internal constant GEN1_BP = 1500;
    uint256 internal constant GEN2_BP = 800;
    uint256 internal constant GEN3_BP = 600;
    uint256 internal constant GEN4_BP = 400;
    uint256 internal constant GEN5_BP = 200;

    mapping(address => IERC20) public stableTokens;
    mapping(address => bool) public supportedToken;
    address public founder;
    address public pendingFounder;
    uint256 public founderEta;
    /// @notice Founder rotation vote: 2 of 3 admins and 72 h, like every other admin action.
    uint256 private founderVoteId;
    uint256 private founderVoteCount;
    uint256 public loansPausedUntil;
    /// @notice No further pause may be proposed before this timestamp: 7 days paused plus 7 days cooldown.
    uint256 public pauseCooldownUntil;
    /// @notice Sequencer uptime feed. It cannot be the zero address on Arbitrum One (42161).
    /// @dev The feed only publishes on state changes. A stale round with
    ///      answer 0 means the sequencer is still up, not that the data is dead.
    AggregatorV3Interface public immutable sequencerFeed;

    mapping(address => bool) public admins;
    address[] public adminList;
    uint256 public constant requiredConfirmations = 2;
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

    mapping(address => uint256) public totalLiquidity;
    /// @notice 5% of pool inflows. It only covers the default reward. It cannot be withdrawn.
    mapping(address => uint256) public insuranceFund;
    /// @notice Ranking prize pool. It is neither lendable capital nor withdrawable.
    mapping(address => uint256) public prizePool;
    uint256 public coveredDefaultTotal;
    mapping(address => uint256) public outstandingLoans;
    mapping(address => mapping(address => uint256)) public lpShares;
    mapping(address => uint256) public totalShares;
    /// @notice Kept in the ABI. No longer caps credit; the pool (80%) governs.
    uint256 public maxOriginationsPerWindow = 10000;
    uint256 public maxUtilizationBps = 8000;
    uint256 public constant FIRST_SEAL = 7 days;
    mapping(address => uint256) public verificationToPool;
    mapping(address => uint256) public firstSeal;
    mapping(address => uint256) public firstSealExpiry;
    mapping(address => address) public firstSealToken;
    mapping(address => uint256) public totalFirstSealReserved;
    struct Level { uint256 loanAmount; uint256 term; uint256 interestRateBps; }
    mapping(uint256 => Level) private _tiers;

    struct Account {
        uint256 currentLevel;
        uint256 activePrincipal;
        uint256 dueAt;
        bool inDefault;
        address activeToken;
        uint256 appliedRateBps;
    }
    mapping(address => Account) public accounts;

    /// @notice Unilevel node. Organic registrations attach to the founder.
    mapping(address => ReferralNode) public referralNodes;
    mapping(address => uint256) public closedLoans;
    /// @notice True once the user has repaid (not liquidated) a level-1 loan.
    mapping(address => bool) public l1Paid;

    struct RepaymentPlan {
        uint128 paid;
        uint64 installmentDueAt;
        uint8 totalInstallments;
        uint8 paidInstallments;
        bool onTime;
    }
    mapping(address => RepaymentPlan) public repaymentPlans;

    mapping(address => bool) public verifiedHumans;
    mapping(address => bool) public delinquent;
    mapping(address => uint256) internal defaultSince;
    mapping(address => uint256) internal defaultDaysCounted;
    mapping(address => uint256) public reputation;
    mapping(address => uint256) public onTimeRepayments;
    mapping(address => uint256) public lateRepayments;
    mapping(address => uint256) public penaltiesApplied;
    /// @notice Principal already written down by liquidate that the borrower still owes. Later repayments return it to the pool.
    mapping(address => uint256) public reputationPunished;
    /// @notice The fixed reputation penalty for this default was already applied. Cleared when the loan closes.
    mapping(address => bool) internal reputationPunishmentDone;

    struct LevelProgress {
        uint256 currentLevel;
        uint256 completedRequests;
        uint256 lastLoanAt;
    }
    mapping(address => LevelProgress) public progress;
    /// @notice Last 100-step milestone claimed (0, 100, 200... 1000).
    mapping(address => uint256) public milestoneClaimed;
    /// @notice LUSD donated by this account. It goes to the donations channel of QuatriviumCollections.
    mapping(address => uint256) public donated;
    /// @notice Direct invitees that paid onboarding with this account code.
    mapping(address => uint32) public directReferrals;
    /// @notice Principal repaid across all loans. This is the Loans board metric.
    mapping(address => uint256) public totalRepaid;

    uint256 public baseRateBps;
    uint256 public optimalUtilBps;
    uint256 public slope1Bps;
    uint256 public slope2Bps;
    uint256 public pointsPerOnTimePayment;
    uint256 public defaultPenalty;
    uint256 public governanceReputationThreshold;

    /// @notice Fame/redemption contract. Set in the constructor (does not fit in this bytecode).
    address public immutable fameContract;
    /// @notice Ranking contract: it can only draw from the prize pool.
    address public immutable ranking;
    /// @notice Founder collections split across 3 wallets with a fixed per-channel rotation.
    address public immutable collections;
    /// @notice 25% of pool inflows go to the ranking prize pool.
    uint256 public constant PRIZE_POOL_BPS = 2500;

    event HumanVerified(address indexed user);
    event ReferralRegistered(address indexed user, address indexed parent);
    event GenerationalCommission(address indexed beneficiary, address indexed borrower, uint8 generation, uint256 amount, address indexed token);
    event InterestRetained(address indexed token, uint256 amount);
    event InterestDistributed(
        address indexed borrower,
        address indexed token,
        uint256 interest,
        uint256 comisionesRed,
        uint256 retainedPool,
        bool activationBonus
    );
    event LiquidityAdded(address indexed provider, uint256 amount, address indexed token);
    event LoanOriginated(address indexed user, uint256 amount, uint256 dueAt, address indexed token);
    event LoanRepaid(address indexed user, uint256 principalAmount, uint256 fee, address indexed token);
    event LiquidationExecuted(address indexed liquidator, address indexed user, address indexed token, uint256 paidAmount, uint256 reward);
    event LoanLiquidated(address indexed borrower, address indexed liquidator, address indexed token, uint256 amount);
    event LevelUpdated(address indexed user, uint256 newLevel);
    event MorosityUpdated(address indexed user, bool delinquent);
    event ReputationUpdated(address indexed user, uint256 newReputation);
    event ReferralPoints(address indexed user, uint256 points);
    event ReferralBonusPaid(address indexed user, uint256 threshold, uint256 amount, address indexed token);
    event MilestoneBonusPaid(address indexed user, uint256 milestone, uint256 amount, address indexed token);
    event DonationReceived(address indexed user, uint256 amount, address indexed token);
    event AdminActionProposed(uint256 indexed id, address indexed proposer, bytes4 selector, uint256 eta);
    event AdminActionConfirmed(uint256 indexed id, address indexed admin, uint256 confirms);
    event AdminActionCancelled(uint256 indexed id, address indexed admin);
    event AdminActionExecuted(uint256 indexed id, bytes4 selector);
    event AdminAdded(address indexed admin);
    event AdminRemoved(address indexed admin);
    event OwnerTransferred(address indexed previousOwner, address indexed newOwner);
    event FounderUpdated(address indexed previous, address indexed next);
    event FounderProposed(address indexed next, uint256 eta);
    event FounderCancelled();

    error SequencerFeedRequired();
    error SequencerUnavailable();
    error LiquidationGrace();
    error PoolLoss();
    error InsufficientVotes();
    error RateExceeded();
    error NotEOA();
    error PauseCooldown();
    event NewLoansPaused(uint256 until);
    event SecurityParamsUpdated(uint256 maxOriginations, uint256 maxUtilizationBps);

    modifier onlyAdmin() {
        require(admins[msg.sender], "only admin");
        _;
    }

    modifier onlySelf() {
        require(msg.sender == address(this), "only timelock");
        _;
    }

    modifier onlySupportedToken(address token) {
        require(supportedToken[token], "unsupported token");
        _;
    }

    /// @dev Entry points: the caller must be the transaction origin without code. EIP-7702 delegations are rejected.
    function _onlyEOA() internal view {
        if (msg.sender != tx.origin || msg.sender.code.length != 0) revert NotEOA();
    }

    constructor(
        address _usdtAddress,
        address[] memory _initialAdmins,
        address _fameContract,
        address _sequencerFeed,
        address _ranking,
        address _collections
    ) {
        if (block.chainid == 42161 && _sequencerFeed == address(0)) revert SequencerFeedRequired();
        require(_usdtAddress != address(0), "zero token");
        require(_fameContract != address(0) && _fameContract != address(this), "fame");
        require(_ranking != address(this) && _ranking != _fameContract, "ranking");
        require(_collections != address(0), "collections");
        require(_initialAdmins.length == MAX_ADMINS, "bad admins");

        stableTokens[_usdtAddress] = IERC20(_usdtAddress);
        supportedToken[_usdtAddress] = true;

        founder = _initialAdmins[0];
        verifiedHumans[founder] = true;
        referralNodes[founder] = ReferralNode({ parent: address(0), activationBonusClaimed: true });
        progress[founder].currentLevel = 1;
        reputation[founder] = INITIAL_REPUTATION;
        emit HumanVerified(founder);
        emit ReferralRegistered(founder, address(0));

        for (uint256 i = 0; i < _initialAdmins.length; i++) {
            address admin = _initialAdmins[i];
            require(admin != address(0), "zero admin");
            require(!admins[admin], "dup admin");
            admins[admin] = true;
            adminList.push(admin);
        }

        (uint16[100] memory usd, uint16[100] memory bps, uint8[100] memory termDays) = LoanTierSeed.tables();
        for (uint256 i = 0; i < LoanTierSeed.MAX_LEVEL; i++) {
            _tiers[i + 1] = Level({
                loanAmount: uint256(usd[i]) * 1e18,
                term: uint256(termDays[i]) * 1 days,
                interestRateBps: uint256(bps[i])
            });
        }
        _assertAntiSybilLevelOne(_tiers[1].loanAmount, _tiers[1].interestRateBps);
        require(
            RECURRING_POOL_BPS + FOUNDER_BPS + GEN1_BP + GEN2_BP + GEN3_BP + GEN4_BP + GEN5_BP == 10000,
            "bad recurrent split"
        );

        baseRateBps = 100;
        optimalUtilBps = 8000;
        slope1Bps = 400;
        slope2Bps = 2000;
        pointsPerOnTimePayment = 100;
        defaultPenalty = 200;
        governanceReputationThreshold = 1000;

        allowedAdminSelector[this.addAdmin.selector] = true;
        allowedAdminSelector[this.removeAdmin.selector] = true;
        allowedAdminSelector[this.pauseNewLoans.selector] = true;
        fameContract = _fameContract;
        ranking = _ranking;
        collections = _collections;
        sequencerFeed = AggregatorV3Interface(_sequencerFeed);
    }

    /// @notice Pays by rotation in QuatriviumCollections: 0 onboarding, 1 interest, 2 donations, 3 Reserve.
    function _payee(uint8 via) internal returns (address) {
        return ICollectionsCredit(collections).nextPayee(via);
    }

    function _requiredConfirmations() internal pure returns (uint256) {
        return 2;
    }

    function _currentVotes(uint256 id) internal view returns (uint256 n) {
        uint256 len = adminList.length;
        for (uint256 i; i < len; ++i) {
            if (confirmed[id][adminList[i]]) n += 1;
        }
    }

    function proposeAdminAction(bytes calldata data) external onlyAdmin returns (uint256 id) {
        require(data.length >= 4, "bad data");
        bytes4 sel = bytes4(data);
        require(allowedAdminSelector[sel], "selector not allowed");
        if (sel == this.pauseNewLoans.selector && block.timestamp < pauseCooldownUntil) {
            revert PauseCooldown();
        }
        id = ++proposalCount;
        proposals[id] = AdminProposal({
            proposer: msg.sender,
            eta: block.timestamp + TIMELOCK_DELAY,
            data: data,
            confirms: 1,
            executed: false,
            cancelled: false
        });
        confirmed[id][msg.sender] = true;
        emit AdminActionProposed(id, msg.sender, sel, proposals[id].eta);
    }

    function confirmAdminAction(uint256 id) external onlyAdmin {
        AdminProposal storage p = proposals[id];
        require(p.eta != 0 && !p.executed && !p.cancelled, "closed");
        require(!confirmed[id][msg.sender], "already confirmed");
        confirmed[id][msg.sender] = true;
        p.confirms += 1;
        emit AdminActionConfirmed(id, msg.sender, p.confirms);
    }

    function cancelAdminAction(uint256 id) external onlyAdmin {
        AdminProposal storage p = proposals[id];
        require(p.eta != 0 && !p.executed && !p.cancelled, "closed");
        require(msg.sender == p.proposer, "only proposer");
        p.cancelled = true;
        emit AdminActionCancelled(id, msg.sender);
    }

    function executeAdminAction(uint256 id) external nonReentrant onlyAdmin {
        AdminProposal storage p = proposals[id];
        require(p.eta != 0 && !p.executed && !p.cancelled, "closed");
        require(block.timestamp >= p.eta, "timelock");
        if (_currentVotes(id) < _requiredConfirmations()) revert InsufficientVotes();
        bytes4 sel = bytes4(p.data);
        require(allowedAdminSelector[sel], "selector not allowed");
        p.executed = true;
        (bool ok, ) = address(this).call(p.data);
        require(ok);
        emit AdminActionExecuted(id, sel);
    }

    function _assertAntiSybilLevelOne(uint256 loanAmount, uint256 interestRateBps) internal pure {
        uint256 interest = (loanAmount * interestRateBps) / 10000;
        uint256 extracto = (REFERRAL_BONUS * POINTS_PER_REFERRAL) / REFERRAL_BONUS_THRESHOLD;
        require(interest > extracto, "L1 interest must exceed referral extract");
    }

    /// @notice Pauses new loans only. Callable by the contract itself after a 2-of-3 vote and 72 h.
    ///         It lifts by itself after 7 days. Another vote waits a further 7-day cooldown.
    function pauseNewLoans() external onlySelf {
        if (block.timestamp < pauseCooldownUntil) revert PauseCooldown();
        loansPausedUntil = block.timestamp + LOAN_PAUSE_PERIOD;
        pauseCooldownUntil = loansPausedUntil + LOAN_PAUSE_PERIOD;
        emit NewLoansPaused(loansPausedUntil);
    }

    /// @notice Proposes a founder rotation. Repeating the pending candidate counts as a vote.
    function proposeFounder(address next) external onlyAdmin {
        require(next != address(0) && next != founder, "founder");
        if (next != pendingFounder) {
            pendingFounder = next;
            founderEta = block.timestamp + TIMELOCK_DELAY;
            founderVoteId = type(uint256).max - (++founderVoteCount);
            emit FounderProposed(next, founderEta);
        }
        confirmed[founderVoteId][msg.sender] = true;
    }

    function cancelFounder() external onlyAdmin {
        require(pendingFounder != address(0), "no pending proposal");
        pendingFounder = address(0);
        founderEta = 0;
        emit FounderCancelled();
    }

    /// @notice Applies the rotation: 2 of 3 admins and 72 h after the proposal.
    function applyFounder() external onlyAdmin {
        require(pendingFounder != address(0) && block.timestamp >= founderEta, "timelock");
        require(_currentVotes(founderVoteId) >= _requiredConfirmations(), "not enough votes");
        address previous = founder;
        founder = pendingFounder;
        pendingFounder = address(0);
        founderEta = 0;
        if (!verifiedHumans[founder]) {
            verifiedHumans[founder] = true;
            referralNodes[founder] = ReferralNode({ parent: address(0), activationBonusClaimed: true });
            // A zero value means the founder has no level recorded yet.
            if (progress[founder].currentLevel == 0) {
                progress[founder].currentLevel = 1;
            }
            // A zero value means the initial reputation was not recorded yet.
            if (reputation[founder] == 0) reputation[founder] = INITIAL_REPUTATION;
            emit HumanVerified(founder);
            emit ReferralRegistered(founder, address(0));
        }
        emit FounderUpdated(previous, founder);
    }

    function addAdmin(address newAdmin) external onlySelf {
        require(newAdmin != address(0), "zero admin");
        require(!admins[newAdmin], "already admin");
        require(adminList.length < MAX_ADMINS, "max owners reached");
        admins[newAdmin] = true;
        adminList.push(newAdmin);
        emit AdminAdded(newAdmin);
    }

    function removeAdmin(address admin) external onlySelf {
        require(admins[admin], "not admin");
        require(adminList.length > 2, "vacancy");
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

    function registerWithSponsor(address _parent) external {
        _onlyEOA();
        require(!verifiedHumans[msg.sender], "already registered");
        require(msg.sender != founder, "already registered");

        address parent = _parent == address(0) ? founder : _parent;
        require(parent != msg.sender, "self referral");
        require(verifiedHumans[parent], "parent not registered");
        require(parent != address(this), "invalid parent");

        if (progress[msg.sender].currentLevel == 0) {
            progress[msg.sender].currentLevel = 1;
        }
        if (reputation[msg.sender] == 0) {
            reputation[msg.sender] = INITIAL_REPUTATION;
        }

        referralNodes[msg.sender] = ReferralNode({ parent: parent, activationBonusClaimed: false });
        verifiedHumans[msg.sender] = true;
        directReferrals[parent] += 1;
        emit HumanVerified(msg.sender);
        emit ReferralRegistered(msg.sender, parent);
    }

    function depositLiquidity(address token, uint256 _amount) external nonReentrant onlySupportedToken(token) {
        _onlyEOA();
        require(_amount >= 1e18, "amount>0");

        (uint256 toPool, uint256 insurance) = QuatriviumFameLib.splitInsurance(_amount);
        uint256 shares;
        if (totalShares[token] == 0 || totalLiquidity[token] == 0) {
            shares = toPool;
        } else {
            shares = (toPool * totalShares[token]) / totalLiquidity[token];
        }
        if (shares > 0) {
            lpShares[msg.sender][token] += shares;
            totalShares[token] += shares;
        }
        totalLiquidity[token] += toPool;
        insuranceFund[token] += insurance;
        uint256 pts = (_amount * 100) / 1e18;
        reputation[msg.sender] += pts;
        stableTokens[token].safeTransferFrom(msg.sender, address(this), _amount);
        _addFame(msg.sender, pts);
        emit LiquidityAdded(msg.sender, _amount, token);
        emit ReputationUpdated(msg.sender, reputation[msg.sender]);
    }

    function requestLoan(address token, uint256 level) external {
        _onlyEOA();
        _borrow(token, level, type(uint256).max);
    }

    /// @notice Reverts if the current rate exceeds the rate accepted by the user.
    function requestLoanWithCap(address token, uint256 level, uint256 maxRateBps) external {
        _onlyEOA();
        _borrow(token, level, maxRateBps);
    }

    function _borrow(address token, uint256 level, uint256 maxRateBps) internal nonReentrant onlySupportedToken(token) {
        require(block.timestamp >= loansPausedUntil, "loans paused");
        QuatriviumFameLib.requireOnboardingPaid(fameContract, msg.sender);
        require(verifiedHumans[msg.sender], "not verified");
        require(!_isBlocked(msg.sender), "user delinquentNow");
        require(accounts[msg.sender].activePrincipal == 0, "loan already active");

        LevelProgress storage progressNow = progress[msg.sender];
        if (progressNow.currentLevel == 0) {
            progressNow.currentLevel = 1;
        }
        uint256 desbloqueado = progressNow.currentLevel;
        uint256 requested = level == 0 ? desbloqueado : level;
        require(requested >= 1 && requested <= desbloqueado && requested <= MAX_LEVEL_TOTAL, "level locked");
        require(
            block.timestamp >= progressNow.lastLoanAt + LOAN_COOLDOWN,
            "cooldown 24h"
        );

        Level memory L = _levelTier(requested);
        require(L.loanAmount > 0, "tier not set");
        QuatriviumFameLib.releaseSealIfExpired(
            firstSeal,
            firstSealExpiry,
            firstSealToken,
            totalFirstSealReserved,
            token,
            msg.sender
        );
        bool seal = QuatriviumFameLib.usesFirstSeal(
            firstSeal[msg.sender],
            firstSealExpiry[msg.sender],
            block.timestamp,
            L.loanAmount,
            requested,
            progressNow.lastLoanAt == 0
        ) && firstSealToken[msg.sender] == token;
        if (seal) {
            QuatriviumFameLib.consumeSeal(
                firstSeal,
                firstSealExpiry,
                firstSealToken,
                totalFirstSealReserved,
                token,
                msg.sender
            );
        } else {
            uint256 reservedAmount = totalFirstSealReserved[token];
            uint256 base = QuatriviumFameLib.generalLiquidity(totalLiquidity[token], reservedAmount);
            uint256 cashView = base > outstandingLoans[token] ? base - outstandingLoans[token] : 0;
            QuatriviumFameLib.requireAccess(
                totalLiquidity[token],
                reservedAmount,
                outstandingLoans[token],
                L.loanAmount,
                maxUtilizationBps,
                QuatriviumFameLib.isSmallTier(cashView, L.loanAmount)
            );
        }
        require(stableTokens[token].balanceOf(address(this)) >= L.loanAmount, "insufficient liquidity");

        progressNow.lastLoanAt = block.timestamp;
        accounts[msg.sender].currentLevel = requested;
        accounts[msg.sender].activePrincipal = L.loanAmount;
        accounts[msg.sender].dueAt = block.timestamp + L.term;
        accounts[msg.sender].inDefault = false;
        accounts[msg.sender].activeToken = token;
        uint256 rateCurve = currentInterestRate(token);
        uint256 floorRate = L.interestRateBps;
        accounts[msg.sender].appliedRateBps = rateCurve > floorRate ? rateCurve : floorRate;
        if (accounts[msg.sender].appliedRateBps > maxRateBps) revert RateExceeded();

        outstandingLoans[token] += L.loanAmount;
        uint256 m = L.loanAmount;
        uint8 n = m >= 100000e18 ? 12 : m >= 25000e18 ? 6 : m >= 60e18 ? 3 : m >= 50e18 ? 2 : 1;
        repaymentPlans[msg.sender] = RepaymentPlan({
            paid: 0,
            installmentDueAt: uint64(n <= 1 ? block.timestamp + L.term : block.timestamp + (L.term / n)),
            totalInstallments: n,
            paidInstallments: 0,
            onTime: true
        });
        stableTokens[token].safeTransfer(msg.sender, L.loanAmount);
        emit LoanOriginated(msg.sender, L.loanAmount, accounts[msg.sender].dueAt, token);
    }

    function _levelTier(uint256 id) internal view returns (Level memory L) {
        if (id <= LoanTierSeed.MAX_LEVEL) return _tiers[id];
        if (id > MAX_LEVEL_TOTAL) return L;
        uint256 t = id - LoanTierSeed.MAX_LEVEL;
        L.loanAmount = (10000 + 1100 * t) * 1e18;
        L.term = (90 + t / 10) * 1 days;
        L.interestRateBps = 800 - (t > 394 ? 394 : t);
    }

    function _installmentAmount(
        uint256 totalDue,
        uint256 paid,
        uint8 totalInstallments,
        uint8 paidInstallments
    ) internal pure returns (uint256) {
        if (totalDue <= paid) return 0;
        uint256 remainingAmount = totalDue - paid;
        uint8 left = totalInstallments > paidInstallments ? totalInstallments - paidInstallments : 1;
        if (left <= 1) return remainingAmount;
        return remainingAmount / left;
    }


    function _currentDebt(address user) internal view returns (uint256 principal, uint256 interest, uint256 total, address token) {
        principal = accounts[user].activePrincipal;
        token = accounts[user].activeToken;
        uint256 rateBps = accounts[user].appliedRateBps;
        if (rateBps == 0 && principal > 0) {
            uint256 level = accounts[user].currentLevel;
            if (level == 0) level = 1;
            rateBps = _levelTier(level).interestRateBps;
        }
        interest = (principal * rateBps) / 10000;
        total = principal + interest;
    }

    function outstandingDebt(address user) external view returns (uint256 principal, uint256 interest, uint256 total, address token) {
        return _currentDebt(user);
    }

    function _reduceOutstanding(address token, uint256 amount) internal {
        if (outstandingLoans[token] <= amount) {
            outstandingLoans[token] = 0;
        } else {
            outstandingLoans[token] -= amount;
        }
    }

    function _advanceLevelIfOnTime(address borrower, bool onTime) internal {
        if (
            !onTime
            || accounts[borrower].dueAt == 0
            || block.timestamp > accounts[borrower].dueAt
        ) {
            return;
        }
        reputation[borrower] += pointsPerOnTimePayment;
        onTimeRepayments[borrower] += 1;
        emit ReputationUpdated(borrower, reputation[borrower]);
        LevelProgress storage paymentProgress = progress[borrower];
        uint256 unlocked = paymentProgress.currentLevel == 0 ? 1 : paymentProgress.currentLevel;
        if (accounts[borrower].activePrincipal != _levelTier(unlocked).loanAmount) {
            return;
        }
        paymentProgress.completedRequests++;
        if (unlocked >= MAX_LEVEL_TOTAL) {
            if (
                paymentProgress.completedRequests % MAX_LEVEL_REPEAT_EVERY == 0
                    && milestoneClaimed[borrower] >= MAX_LEVEL_TOTAL
            ) {
                milestoneClaimed[borrower] = MAX_LEVEL_TOTAL - MILESTONE_RESET_STEP;
            }
            return;
        }
        uint256 requiredRequests =
            unlocked <= REQUEST_LEVEL_THRESHOLD ? REQUESTS_PER_LEVEL : REQUESTS_PER_LEVEL_HIGH;
        if (paymentProgress.completedRequests >= requiredRequests) {
            paymentProgress.completedRequests = 0;
            paymentProgress.currentLevel++;
            emit LevelUpdated(borrower, paymentProgress.currentLevel);
        }
    }

    function _clearLoan(address borrower) internal {
        uint256 level = accounts[borrower].currentLevel;
        if (level == 1) l1Paid[borrower] = true;
        accounts[borrower].activePrincipal = 0;
        accounts[borrower].dueAt = 0;
        accounts[borrower].inDefault = false;
        accounts[borrower].activeToken = address(0);
        accounts[borrower].appliedRateBps = 0;
        delete repaymentPlans[borrower];
        delete defaultSince[borrower];
        reputationPunishmentDone[borrower] = false;
        progress[borrower].lastLoanAt = block.timestamp;
        closedLoans[borrower] += 1;
        if (delinquent[borrower]) {
            delinquent[borrower] = false;
            emit MorosityUpdated(borrower, false);
        }
    }

    function _distributePayment(address borrower, address token, uint256 interestPart) internal returns (uint256 comisionesRed) {
        uint256 loanLevel = accounts[borrower].currentLevel;
        if (loanLevel == 0) loanLevel = 1;
        uint256 retainedPool;
        bool usedBonusA;
        (comisionesRed, retainedPool, usedBonusA) = QuatriviumFameLib.distributeInterest(
            referralNodes,
            reputation,
            totalLiquidity,
            outstandingLoans,
            stableTokens[token],
            token,
            borrower,
            _payee(1),
            interestPart,
            loanLevel,
            closedLoans[borrower],
            fameContract
        );
        QuatriviumFameLib.reserveInsurance(totalLiquidity, insuranceFund, token, retainedPool);
        _fundPrizePool(token, retainedPool);
        emit InterestDistributed(borrower, token, interestPart, comisionesRed, retainedPool, usedBonusA);
    }

    /// @notice 25% of pool inflows are set aside in the ranking prize pool.
    /// @dev Taken from accounted liquidity, so it can be neither lent nor withdrawn.
    function _fundPrizePool(address token, uint256 enteredPool) internal {
        if (ranking == address(0) || enteredPool == 0) return;
        // Same 5% insurance split as QuatriviumFameLib.splitInsurance; the remainder is net.
        uint256 net = enteredPool - (enteredPool * 500) / 10000;
        uint256 share = (net * PRIZE_POOL_BPS) / 10000;
        if (share == 0 || totalLiquidity[token] < share) return;
        totalLiquidity[token] -= share;
        prizePool[token] += share;
    }

    function repayLoan(address token, uint256 amount) external nonReentrant onlySupportedToken(token) {
        require(amount > 0, "amount>0");
        require(accounts[msg.sender].activePrincipal > 0, "no active loan");
        require(accounts[msg.sender].activeToken == token, "token mismatch");
        _repayFor(msg.sender, token, amount);
    }

    function _repayFor(address borrower, address token, uint256 amount) internal {
        // The default marker (and defaultSince) is set before the daily penalty. Otherwise a repayment
        // after the grace period without a prior mark would skip the 10 points per day.
        _applyDefaultIfOverdue(borrower);
        _applyDailyPenalty(borrower);
        (uint256 principalDue, uint256 interestDue, uint256 totalDue, ) = _currentDebt(borrower);
        RepaymentPlan storage plan = repaymentPlans[borrower];
        require(totalDue > plan.paid, "already paid");
        uint8 totalInstallments = plan.totalInstallments == 0 ? 1 : plan.totalInstallments;
        uint256 cuota = _installmentAmount(totalDue, plan.paid, totalInstallments, plan.paidInstallments);
        require(amount >= cuota, "insufficient amount");

        uint256 paidBefore = plan.paid;
        uint256 remainingAmount = totalDue - paidBefore;
        uint256 payment = amount < remainingAmount ? amount : remainingAmount;
        if (_isOverdue(borrower)) {
            plan.onTime = false;
            // The fixed penalty was already applied in _applyDailyPenalty if grace had elapsed.
            // reputationPunishmentDone prevents counting it twice.
            _applyDefaultReputationPenalty(borrower);
        }

        stableTokens[token].safeTransferFrom(borrower, address(this), payment);
        uint256 interestAlready = (interestDue * paidBefore) / totalDue;
        uint256 interestPart = payment == remainingAmount
            ? interestDue - interestAlready
            : (interestDue * (paidBefore + payment)) / totalDue - interestAlready;
        if (interestPart > payment) interestPart = payment;
        uint256 principalParte = payment - interestPart;
        totalRepaid[borrower] += principalParte;
        uint256 punishedNow = reputationPunished[borrower];
        if (punishedNow > 0) {
            uint256 returnsToPool = principalParte < punishedNow ? principalParte : punishedNow;
            reputationPunished[borrower] = punishedNow - returnsToPool;
            totalLiquidity[token] += returnsToPool;
            principalParte -= returnsToPool;
        }
        _reduceOutstanding(token, principalParte);
        // repayLoan already holds nonReentrant during these calls.
        uint256 comisionesRed = _distributePayment(borrower, token, interestPart);

        plan.paid = uint128(paidBefore + payment);
        if (uint256(plan.paid) < totalDue) {
            plan.paidInstallments += 1;
            uint256 due = accounts[borrower].dueAt;
            uint256 left = totalInstallments > plan.paidInstallments ? totalInstallments - plan.paidInstallments : 1;
            plan.installmentDueAt = uint64(due > block.timestamp ? block.timestamp + ((due - block.timestamp) / left) : due);
            return;
        }

        bool onTime = plan.onTime;
        _advanceLevelIfOnTime(borrower, onTime);
        _clearLoan(borrower);
        emit LoanRepaid(borrower, principalDue, comisionesRed, token);
    }

    function _isBlocked(address user) internal view returns (bool) {
        return delinquent[user] || _isOverdue(user);
    }

    /// @notice After the grace month, the user commissions and bonuses go to the pool.
    function isDistributionFrozen(address user) public view returns (bool) {
        if (user == founder) return false;
        uint256 due = accounts[user].dueAt;
        return due != 0 && block.timestamp > due + DEFAULT_GRACE;
    }

    function _freeCash(address token) internal view returns (uint256) {
        uint256 liq = totalLiquidity[token];
        uint256 out = outstandingLoans[token];
        return liq > out ? liq - out : 0;
    }

    function _addFame(address who, uint256 pts) internal {
        QuatriviumFameLib.addFame(fameContract, who, pts);
    }

    function referralReputation(address user) external view returns (
        uint256 points,
        uint256 bonusesClaimed,
        uint256 threshold,
        uint256 bono,
        uint256 pointsPerReferral
    ) {
        (bool ok, bytes memory raw) = fameContract.staticcall(
            abi.encodeWithSelector(bytes4(keccak256("networkFameState(address)")), user)
        );
        if (ok && raw.length >= 64) (points, bonusesClaimed) = abi.decode(raw, (uint256, uint256));
        threshold = REFERRAL_BONUS_THRESHOLD;
        // El 0,5 LUSD de bonificacion no se paga: la vista no anuncia algo que nadie cobra.
        bono = 0;
        pointsPerReferral = POINTS_PER_REFERRAL;
    }

    function lpValue(address user, address token) public view returns (uint256) {
        if (totalShares[token] == 0) return 0;
        return (lpShares[user][token] * totalLiquidity[token]) / totalShares[token];
    }

    function _adjustLiquidityForInterest(address token, uint256 interest, uint256 fee) internal {
        if (interest >= fee) {
            totalLiquidity[token] += (interest - fee);
        } else {
            uint256 dip = fee - interest;
            require(totalLiquidity[token] >= dip, "fee exceeds pool");
            totalLiquidity[token] -= dip;
        }
    }

    /// @notice The pool is for lending, not a redeemable LP. The UI and the contract agree.
    function withdrawLiquidity(address, uint256) external pure {
        revert("pool locked");
    }

    function _isOverdue(address user) internal view returns (bool) {
        if (accounts[user].activePrincipal == 0) return false;
        uint256 due = accounts[user].dueAt;
        return due > 0 && block.timestamp > due;
    }

    function _applyDailyPenalty(address user) internal {
        uint256 since = defaultSince[user];
        if (!delinquent[user] || since < 1 || block.timestamp <= since + DEFAULT_GRACE) return;
        _applyDefaultReputationPenalty(user);
        uint256 elapsedDays = (block.timestamp - since - DEFAULT_GRACE) / 1 days;
        uint256 already = defaultDaysCounted[user];
        if (elapsedDays <= already) return;
        uint256 level = progress[user].currentLevel;
        if (level < 1) level = 1;
        uint256 penalty = (elapsedDays - already) * FAME_LOST_PER_DEFAULT_DAY * level;
        reputation[user] = reputation[user] > penalty ? reputation[user] - penalty : 0;
        defaultDaysCounted[user] = elapsedDays;
        penaltiesApplied[user] += penalty;
        emit ReputationUpdated(user, reputation[user]);
    }

    function _applyDefaultIfOverdue(address user) internal {
        if (!_isOverdue(user) || delinquent[user]) return;
        delinquent[user] = true;
        accounts[user].inDefault = true;
        defaultSince[user] = accounts[user].dueAt;
        defaultDaysCounted[user] = 0;
        lateRepayments[user] += 1;
        emit MorosityUpdated(user, true);
    }

    /// @dev The fixed penalty waits DEFAULT_GRACE from the due date. Once per default.
    ///      Repaying the full debt before that deadline clears the marker and skips the penalty.
    function _applyDefaultReputationPenalty(address user) internal {
        if (reputationPunishmentDone[user] || !delinquent[user]) return;
        uint256 since = defaultSince[user];
        if (since < 1 || block.timestamp <= since + DEFAULT_GRACE) return;
        reputationPunishmentDone[user] = true;
        uint256 penaltyAmount = defaultPenalty;
        penaltiesApplied[user] += penaltyAmount;
        reputation[user] = reputation[user] > penaltyAmount ? reputation[user] - penaltyAmount : 0;
        emit ReputationUpdated(user, reputation[user]);
    }

    function flagDefaultIfOverdue(address user) external nonReentrant {
        require(accounts[user].activePrincipal > 0 && _isOverdue(user), "not due");
        _applyDefaultIfOverdue(user);
        _applyDailyPenalty(user);
        _applyDefaultReputationPenalty(user);
    }

    /// @dev answer 0 = sequencer up. Downtime comes from the previous round, not from a counter.
    ///      Without a feed only DEFAULT_GRACE (30 days) applies. A reverting feed or startedAt zero postpones.
    function _syncSequencer(uint256 dueAt) internal view returns (uint256 extra, bool postpone) {
        if (address(sequencerFeed) == address(0)) return (0, false);
        // updatedAt and answeredInRound do not affect the grace period.
        try sequencerFeed.latestRoundData() returns (
            uint80 roundId,
            int256 answer,
            uint256 startedAt,
            uint256,
            uint80
        ) {
            if (startedAt == 0 || startedAt > block.timestamp || answer != 0) return (0, true);
            if (block.timestamp <= startedAt + SEQUENCER_GRACE) return (0, true);
            if (startedAt > dueAt && roundId > 0) {
                extra = _previousDowntime(roundId, startedAt);
            }
            return (extra, false);
        } catch {
            return (0, true);
        }
    }

    function _previousDowntime(uint80 roundId, uint256 roundIndex) internal view returns (uint256 downtime) {
        // Only answer and startedAt matter from the previous round.
        try sequencerFeed.getRoundData(roundId - 1) returns (
            uint80,
            int256 prevAnswer,
            uint256 prevStarted,
            uint256,
            uint80
        ) {
            if (prevAnswer != 0 && prevStarted != 0 && prevStarted < roundIndex) {
                downtime = roundIndex - prevStarted;
            }
        } catch {}
    }

    /// @notice Accounting write-down of a default after the 30-day grace period. The debt is not erased:
    ///         the borrower still owes, stays delinquent and cannot request again until fully repaid.
    ///         The liquidator receives 5% of what the insurance fund covers. Anything repaid
    ///         afterwards returns to the pool. Callable once per loan.
    function liquidate(address borrower, address tokenAddress) external nonReentrant onlySupportedToken(tokenAddress) {
        _onlyEOA();
        require(msg.sender != borrower, "self");
        require(accounts[borrower].activePrincipal > 0, "no active loan");
        require(accounts[borrower].activeToken == tokenAddress, "token mismatch");
        require(_isOverdue(borrower), "not defaulted");
        require(reputationPunished[borrower] == 0, "ya reputationPunished");
        (uint256 extra, bool postpone) = _syncSequencer(accounts[borrower].dueAt);
        if (postpone) revert SequencerUnavailable();
        if (block.timestamp <= accounts[borrower].dueAt + DEFAULT_GRACE + extra) {
            revert LiquidationGrace();
        }

        uint256 principal = accounts[borrower].activePrincipal;
        (, uint256 interest, uint256 totalDue, ) = _currentDebt(borrower);
        uint256 paid = repaymentPlans[borrower].paid;
        require(totalDue > paid, "already paid");
        uint256 remainingAmount = totalDue - paid;
        uint256 principalRestante = principal - (paid - (interest * paid) / totalDue);
        require(principalRestante > 0, "nothing to punish");

        uint256 fund = insuranceFund[tokenAddress];
        uint256 cubierto = principalRestante <= fund ? principalRestante : fund;
        uint256 prize = (cubierto * LIQUIDATION_REWARD_BPS) / 10000;
        if (prize > fund - cubierto) prize = fund - cubierto;
        if (cubierto > 0) {
            coveredDefaultTotal += cubierto;
        }
        if (cubierto + prize > 0) {
            insuranceFund[tokenAddress] = fund - cubierto - prize;
        }
        if (prize > 0) stableTokens[tokenAddress].safeTransfer(msg.sender, prize);
        uint256 loss = principalRestante - cubierto;
        if (loss > 0) {
            if (totalLiquidity[tokenAddress] < loss) revert PoolLoss();
            totalLiquidity[tokenAddress] -= loss;
        }
        _reduceOutstanding(tokenAddress, principalRestante);
        reputationPunished[borrower] = principalRestante;

        _applyDefaultIfOverdue(borrower);
        // Past the 30-day grace the fixed penalty lands here once (same guard as any other default).
        _applyDefaultReputationPenalty(borrower);

        emit LiquidationExecuted(msg.sender, borrower, tokenAddress, remainingAmount, prize);
        emit LoanLiquidated(borrower, msg.sender, tokenAddress, remainingAmount);
    }

    function utilizationRate(address tokenAddress) public view returns (uint256) {
        uint256 pool = totalLiquidity[tokenAddress];
        if (pool < 1) return 0;
        return (outstandingLoans[tokenAddress] * 10000) / pool;
    }

    function currentInterestRate(address tokenAddress) public view returns (uint256) {
        return QuatriviumFameLib.rateCurve(
            utilizationRate(tokenAddress),
            baseRateBps,
            optimalUtilBps,
            slope1Bps,
            slope2Bps
        );
    }

    function loanHistory(address user) external view returns (
        uint256 reputationPoints,
        bool delinquentNow,
        uint256 onTimeCount,
        uint256 lateCount,
        uint256 totalPenalties
    ) {
        return (
            reputation[user],
            delinquent[user],
            onTimeRepayments[user],
            lateRepayments[user],
            penaltiesApplied[user]
        );
    }

    function progressOf(address user) external view returns (
        uint256 currentLevel,
        uint256 completedRequests,
        uint256 lastLoanAt
    ) {
        LevelProgress storage progressNow = progress[user];
        uint256 level = progressNow.currentLevel == 0 ? 1 : progressNow.currentLevel;
        return (level, progressNow.completedRequests, progressNow.lastLoanAt);
    }

    function claimMilestoneBonus(address token) external nonReentrant onlySupportedToken(token) {
        _onlyEOA();
        require(verifiedHumans[msg.sender] && !isDistributionFrozen(msg.sender));
        uint256 level = progress[msg.sender].currentLevel;
        if (level < 1) level = 1;
        uint256 next = milestoneClaimed[msg.sender] + 100;
        require(next <= MAX_LEVEL_TOTAL && next <= level - (level % 100));
        uint256 bono = QuatriviumFameLib.milestoneBonus(next);
        uint256 cash = _freeCash(token);
        uint256 floor = (totalLiquidity[token] * REFERRAL_BONUS_CASH_FLOOR_BPS) / 10000;
        require(cash > floor && cash - floor >= bono);
        milestoneClaimed[msg.sender] = next;
        totalLiquidity[token] -= bono;
        stableTokens[token].safeTransfer(msg.sender, bono);
        emit MilestoneBonusPaid(msg.sender, next, bono, token);
    }

    function donate(address token, uint256 amount) external nonReentrant onlySupportedToken(token) {
        _onlyEOA();
        require(amount > 0 && founder != address(0) && msg.sender != founder);
        uint256 prev = donated[msg.sender];
        donated[msg.sender] += amount;
        uint256 pts = QuatriviumFameLib.donationPoints(prev, amount);
        if (pts != 0) {
            reputation[msg.sender] += pts;
        }
        stableTokens[token].safeTransferFrom(msg.sender, _payee(2), amount);
        if (pts != 0) {
            _addFame(msg.sender, pts);
        }
        emit DonationReceived(msg.sender, amount, token);
        emit ReputationUpdated(msg.sender, reputation[msg.sender]);
    }

    /// @notice Onboarding credit-pool share (2 LUSD). Only callable by Onboarding. No fame or LP shares.
    function payVerification(address token, uint256 amount) external nonReentrant onlySupportedToken(token) {
        address user = QuatriviumFameLib.verificationPayer(fameContract, msg.sender);
        QuatriviumFameLib.feedPool(totalLiquidity, stableTokens[token], token, amount);
        QuatriviumFameLib.reserveInsurance(totalLiquidity, insuranceFund, token, amount);
        _fundPrizePool(token, amount);
        uint256 prev = verificationToPool[user];
        verificationToPool[user] = prev + amount;
        if (prev < 1e18 && prev + amount >= 1e18) {
            QuatriviumFameLib.sealFirst(
                firstSeal,
                firstSealExpiry,
                firstSealToken,
                totalFirstSealReserved,
                progress[user].lastLoanAt,
                token,
                user,
                FIRST_SEAL
            );
        }
    }

    /// @notice If the 7-day seal expired, that 1 LUSD returns to general cash.
    function releaseFirstSealIfExpired(address token, address user) external onlySupportedToken(token) {
        QuatriviumFameLib.releaseSealIfExpired(
            firstSeal,
            firstSealExpiry,
            firstSealToken,
            totalFirstSealReserved,
            token,
            user
        );
    }

    function isCommissionReady(address who) external view returns (bool) {
        return l1Paid[who] && QuatriviumFameLib.isRegistered(fameContract, who);
    }

    /// @notice Only the ranking contract can pay from the prize pool.
    /// @dev No nonReentrant: the caller is fixed and the destination cannot re-enter.
    function payPrizePool(address token, address to, uint256 amount) external {
        require(
            msg.sender == ranking && supportedToken[token] && to != address(0) && amount > 0,
            "ranking"
        );
        require(prizePool[token] >= amount, "prizePool");
        prizePool[token] -= amount;
        stableTokens[token].safeTransfer(to, amount);
    }

    function payRedemption(address token, address to, uint256 amount) external onlySupportedToken(token) {
        require(msg.sender == fameContract);
        QuatriviumFameLib.withdrawFromPool(
            totalLiquidity,
            stableTokens[token],
            token,
            to,
            amount,
            _freeCash(token),
            (totalLiquidity[token] * REFERRAL_BONUS_CASH_FLOOR_BPS) / 10000
        );
    }

    function loanTier(uint256 id) external view returns (uint256, uint256, uint256) {
        Level memory L = _levelTier(id);
        return (L.loanAmount, L.term, L.interestRateBps);
    }
}
