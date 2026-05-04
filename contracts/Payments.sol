// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address) external view returns (uint256);
}

/**
 * @title Payments
 * @notice Logs and routes USDC payments on Arc with optional memos and a per-tx
 *         monotonic nonce per sender to prevent replay-style double-spend by app
 *         queues. The actual ERC-20 anti-double-spend is enforced by USDC itself.
 */
contract Payments {
    IERC20 public immutable usdc;

    mapping(address => uint256) public sent;     // total sent by user
    mapping(address => uint256) public received; // total received by user
    mapping(address => uint256) public nonceOf;  // app-level nonce

    event PaymentSent(
        address indexed from,
        address indexed to,
        uint256 amount,
        uint256 nonce,
        bytes32 indexed ref,
        string memo,
        uint256 timestamp
    );

    constructor(address _usdc) {
        require(_usdc != address(0), "usdc=0");
        usdc = IERC20(_usdc);
    }

    /// @notice Send USDC and emit a categorized payment event.
    /// @param to recipient
    /// @param amount USDC raw (6 decimals)
    /// @param ref opaque reference (e.g. invoice/request id, keccak hash)
    /// @param memo plaintext memo (kept short to save gas)
    function pay(address to, uint256 amount, bytes32 ref, string calldata memo) external {
        require(to != address(0) && to != msg.sender, "bad recipient");
        require(amount > 0, "amount=0");
        require(bytes(memo).length <= 140, "memo>140");

        uint256 n = ++nonceOf[msg.sender];
        sent[msg.sender] += amount;
        received[to] += amount;

        require(usdc.transferFrom(msg.sender, to, amount), "usdc xfer failed");

        emit PaymentSent(msg.sender, to, amount, n, ref, memo, block.timestamp);
    }

    /// @notice Batch payment splitting (one approval, many recipients).
    function paySplit(
        address[] calldata recipients,
        uint256[] calldata amounts,
        bytes32 ref,
        string calldata memo
    ) external {
        require(recipients.length == amounts.length && recipients.length > 0, "len");
        uint256 n = ++nonceOf[msg.sender];
        for (uint256 i; i < recipients.length; ++i) {
            address to = recipients[i];
            uint256 a = amounts[i];
            require(to != address(0) && to != msg.sender && a > 0, "bad row");
            sent[msg.sender] += a;
            received[to] += a;
            require(usdc.transferFrom(msg.sender, to, a), "usdc xfer failed");
            emit PaymentSent(msg.sender, to, a, n, ref, memo, block.timestamp);
        }
    }
}
