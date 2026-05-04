// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
}

/**
 * @title Escrow
 * @notice Minimal USDC escrow: payer locks funds for payee with an expiry.
 *         Payer releases on satisfaction; either party can refund after expiry.
 */
contract Escrow {
    IERC20 public immutable usdc;

    enum Status { None, Funded, Released, Refunded }

    struct Deal {
        address payer;
        address payee;
        uint256 amount;
        uint64  expiry;
        Status  status;
        bytes32 ref;
    }

    uint256 public nextId;
    mapping(uint256 => Deal) public deals;

    event Funded(uint256 indexed id, address indexed payer, address indexed payee, uint256 amount, uint64 expiry, bytes32 ref);
    event Released(uint256 indexed id);
    event Refunded(uint256 indexed id);

    constructor(address _usdc) {
        require(_usdc != address(0), "usdc=0");
        usdc = IERC20(_usdc);
    }

    function fund(address payee, uint256 amount, uint64 expiry, bytes32 ref) external returns (uint256 id) {
        require(payee != address(0) && payee != msg.sender, "bad payee");
        require(amount > 0, "amount=0");
        require(expiry > block.timestamp, "expiry past");
        require(usdc.transferFrom(msg.sender, address(this), amount), "xfer failed");
        id = ++nextId;
        deals[id] = Deal(msg.sender, payee, amount, expiry, Status.Funded, ref);
        emit Funded(id, msg.sender, payee, amount, expiry, ref);
    }

    function release(uint256 id) external {
        Deal storage d = deals[id];
        require(d.status == Status.Funded, "bad status");
        require(msg.sender == d.payer, "only payer");
        d.status = Status.Released;
        require(usdc.transfer(d.payee, d.amount), "xfer failed");
        emit Released(id);
    }

    function refund(uint256 id) external {
        Deal storage d = deals[id];
        require(d.status == Status.Funded, "bad status");
        require(block.timestamp >= d.expiry, "not expired");
        require(msg.sender == d.payer || msg.sender == d.payee, "not party");
        d.status = Status.Refunded;
        require(usdc.transfer(d.payer, d.amount), "xfer failed");
        emit Refunded(id);
    }
}
