// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface ICreditCollections {
    function admins(address) external view returns (bool);
}

/**
 * @title QuatriviumCollections
 * @notice Splits founder collections across 3 wallets with a fixed per-channel rotation:
 *         onboarding (0), interest (1), donations (2) and Reserve (3). Rotation: 1 -> 2 -> 3 -> 1.
 *         Deterministic and never split: each payment goes to a single wallet.
 *         Only the paying contract (Credit, Onboarding or Reserve) may advance the rotation.
 *         Payee changes require 2 of 3 Credit admins and 72 h (the same signers as Credit).
 *         Kept separate from Credit due to EIP-170.
 */
contract QuatriviumCollections {
    uint8 public constant CHANNELS = 4;
    uint256 public constant CHANGE_DELAY = 72 hours;
    uint256 public constant CONFIRMATIONS = 2;

    ICreditCollections public immutable credit;
    /// @notice The 3 rotating payees: [founder, payee 2, payee 3].
    address[3] public payees;
    /// @notice Current turn per channel: 0 onboarding, 1 interest, 2 donations, 3 Reserve.
    uint8[4] public turns;
    /// @notice Contracts allowed to advance the rotation: Credit, Onboarding and Reserve.
    mapping(address => bool) public payer;

    struct PayeeChange {
        address[3] payees;
        uint256 eta;
        uint256 confirmations;
        bool executed;
        bool cancelled;
    }

    uint256 public changeCount;
    mapping(uint256 => PayeeChange) public changes;
    mapping(uint256 => mapping(address => bool)) public confirmed;

    event TurnPaid(uint8 indexed via, address indexed cobrador, uint8 nextPayee);
    event PayeeChangeProposed(uint256 indexed id, address indexed caller, uint256 eta);
    event PayeeChangeConfirmed(uint256 indexed id, address indexed caller, uint256 confirmations);
    event PayeeChangeCancelled(uint256 indexed id, address indexed caller);
    event PayeesUpdated(uint256 indexed id);

    error Unauthorized();
    error InvalidChannel();
    error InvalidPayees();
    error ProposalClosed();
    error TooEarly();
    error InsufficientVotes();
    error AlreadyConfirmed();

    modifier onlyAdmin() {
        if (!ICreditCollections(credit).admins(msg.sender)) revert Unauthorized();
        _;
    }

    constructor(address credit_, address[3] memory initial, address[3] memory payers_) {
        if (credit_ == address(0)) revert InvalidPayees();
        credit = ICreditCollections(credit_);
        for (uint256 i; i < 3; ++i) {
            if (initial[i] == address(0)) revert InvalidPayees();
            if (payers_[i] == address(0)) revert InvalidPayees();
            payees[i] = initial[i];
            payer[payers_[i]] = true;
        }
    }

    /// @notice Current payee for a channel, without advancing the rotation.
    function currentPayee(uint8 via) external view returns (address) {
        if (via >= CHANNELS) revert InvalidChannel();
        return payees[turns[via]];
    }

    /// @notice Advances the channel rotation and returns the payee.
    ///         Only callable by the paying contract (Credit, Onboarding or Reserve).
    function nextPayee(uint8 via) external returns (address to) {
        if (!payer[msg.sender]) revert Unauthorized();
        if (via >= CHANNELS) revert InvalidChannel();
        uint8 t = turns[via];
        to = payees[t];
        uint8 nextTurn = t == 2 ? 0 : t + 1;
        turns[via] = nextTurn;
        emit TurnPaid(via, to, nextTurn);
    }

    function propose(address[3] calldata newPayees) external onlyAdmin returns (uint256 id) {
        _validate(newPayees);
        id = ++changeCount;
        uint256 eta = block.timestamp + CHANGE_DELAY;
        changes[id] = PayeeChange({
            payees: newPayees,
            eta: eta,
            confirmations: 1,
            executed: false,
            cancelled: false
        });
        confirmed[id][msg.sender] = true;
        emit PayeeChangeProposed(id, msg.sender, eta);
    }

    function confirm(uint256 id) external onlyAdmin {
        PayeeChange storage c = changes[id];
        if (c.eta == 0 || c.executed || c.cancelled) revert ProposalClosed();
        if (confirmed[id][msg.sender]) revert AlreadyConfirmed();
        confirmed[id][msg.sender] = true;
        c.confirmations += 1;
        emit PayeeChangeConfirmed(id, msg.sender, c.confirmations);
    }

    function cancel(uint256 id) external onlyAdmin {
        PayeeChange storage c = changes[id];
        if (c.eta == 0 || c.executed || c.cancelled) revert ProposalClosed();
        c.cancelled = true;
        emit PayeeChangeCancelled(id, msg.sender);
    }

    function execute(uint256 id) external onlyAdmin {
        PayeeChange storage c = changes[id];
        if (c.eta == 0 || c.executed || c.cancelled) revert ProposalClosed();
        if (block.timestamp < c.eta) revert TooEarly();
        if (c.confirmations < CONFIRMATIONS) revert InsufficientVotes();
        c.executed = true;
        for (uint256 i; i < 3; ++i) {
            payees[i] = c.payees[i];
        }
        emit PayeesUpdated(id);
    }

    function _validate(address[3] calldata list) internal pure {
        for (uint256 i; i < 3; ++i) {
            if (list[i] == address(0)) revert InvalidPayees();
        }
    }
}
