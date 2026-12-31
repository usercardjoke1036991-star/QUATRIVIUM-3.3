// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

interface ICreditOnboarding {
    function founder() external view returns (address);
    function collections() external view returns (address);
    function payVerification(address token_, uint256 amount) external;
    function verifiedHumans(address) external view returns (bool);
    function referralNodes(address user)
        external
        view
        returns (address parent, bool activationBonusClaimed);
}

interface IReserveOnboarding {
    function onOnboarding(uint256 amount) external;
}

interface ICollectionsOnboarding {
    function nextPayee(uint8 via) external returns (address);
}

interface IFameStreakOnboarding {
    function creditOnboardingStreak(address child) external;
}

/// @title QuatriviumOnboarding
/// @notice One-time onboarding fee of 15 LUSD. With sponsor code: 10 to the sponsor, 2 to the credit pool,
///         1 to the founder, 1 welcome bonus to the new user and 1 to the Reserve.
///         Without code: 12 to the founder, 2 to the credit pool and 1 to the Reserve.
///         No pause switch and no attester.
contract QuatriviumOnboarding is ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant TOTAL_REGISTRATION = 15e18;
    uint256 public constant TO_SPONSOR = 10e18;
    uint256 public constant TO_FOUNDER_WITH_CODE = 1e18;
    uint256 public constant TO_FOUNDER_WITHOUT_CODE = 12e18;
    uint256 public constant WELCOME_BONUS = 1e18;
    uint256 public constant TO_CREDIT_POOL = 2e18;
    uint256 public constant TO_RESERVE = 1e18;

    IERC20 public immutable token;
    ICreditOnboarding public immutable credit;
    address public immutable reserve;
    mapping(address => bool) public registered;
    /// @notice While Credit is being called, the seal is recorded for this user rather than for the caller.
    address public chargedTo;
    /// @notice Onboarding was paid with a sponsor code; enables the sponsor streak day.
    mapping(address => bool) public registeredWithCode;
    /// @notice Linked Fame contract: adds the sponsor streak day within the same transaction.
    address public immutable fame;

    error ZeroAddress();
    error SoloEOA();
    error AlreadyRegistered();
    error NotRegistered();
    error InvalidSponsor();

    event RegistrationPaid(address indexed user);
    event SponsorPaid(
        address indexed sponsor,
        address indexed user,
        uint256 amount,
        address indexed token
    );
    event WelcomePaid(address indexed user, uint256 amount, address indexed token);

    constructor(address token_, address credit_, address reserve_, address famaCaja_) {
        if (
            token_ == address(0) || credit_ == address(0) || reserve_ == address(0)
                || famaCaja_ == address(0)
        ) revert ZeroAddress();
        token = IERC20(token_);
        credit = ICreditOnboarding(credit_);
        reserve = reserve_;
        fame = famaCaja_;
    }

    function payRegistration(address sponsor) external nonReentrant {
        if (msg.sender != tx.origin || msg.sender.code.length != 0) revert SoloEOA();
        if (registered[msg.sender]) revert AlreadyRegistered();
        address founder = credit.founder();
        if (founder == address(0)) revert ZeroAddress();

        bool conCodigo = sponsor != address(0);
        if (msg.sender == founder) {
            if (conCodigo) revert InvalidSponsor();
        } else {
            if (!credit.verifiedHumans(msg.sender)) revert NotRegistered();
            (address parent, ) = credit.referralNodes(msg.sender);
            if (conCodigo) {
                if (sponsor == msg.sender) revert InvalidSponsor();
                if (sponsor != founder && !registered[sponsor]) revert InvalidSponsor();
                if (parent != sponsor) revert InvalidSponsor();
            } else if (parent != founder) {
                revert InvalidSponsor();
            }
        }

        token.safeTransferFrom(msg.sender, address(this), TOTAL_REGISTRATION);
        registered[msg.sender] = true;
        // The founder 1 or 12 LUSD goes to the onboarding channel (0) of QuatriviumCollections.
        address cobrador = ICollectionsOnboarding(credit.collections()).nextPayee(0);
        if (cobrador == address(0)) revert ZeroAddress();
        if (conCodigo) {
            token.safeTransfer(sponsor, TO_SPONSOR);
            token.safeTransfer(msg.sender, WELCOME_BONUS);
            token.safeTransfer(cobrador, TO_FOUNDER_WITH_CODE);
        } else {
            token.safeTransfer(cobrador, TO_FOUNDER_WITHOUT_CODE);
        }
        token.safeTransfer(reserve, TO_RESERVE);
        IReserveOnboarding(reserve).onOnboarding(TO_RESERVE);
        chargedTo = msg.sender;
        token.forceApprove(address(credit), TO_CREDIT_POOL);
        credit.payVerification(address(token), TO_CREDIT_POOL);
        chargedTo = address(0);

        if (conCodigo) registeredWithCode[msg.sender] = true;
        if (conCodigo && fame != address(0)) {
            // The sponsor streak day is added here, without relying on the app.
            try IFameStreakOnboarding(fame).creditOnboardingStreak(msg.sender) {} catch {}
        }
        emit RegistrationPaid(msg.sender);
        if (conCodigo) {
            emit SponsorPaid(sponsor, msg.sender, TO_SPONSOR, address(token));
            emit WelcomePaid(msg.sender, WELCOME_BONUS, address(token));
        }
    }
}
