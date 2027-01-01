
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

contract DAOReward is Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable rewardToken;

    uint256 public nextDistributionId;

    struct Distribution {
    bytes32 merkleRoot;
    uint256 totalAmount;
    uint256 totalClaimed;
    bool active;
}

    mapping(uint256 => Distribution) public distributions;

    mapping(uint256 => mapping(address => bool))
        public hasClaimed;

    event DistributionCreated(
        uint256 indexed distributionId,
        bytes32 merkleRoot,
        uint256 totalAmount
    );

    event RewardClaimed(
        uint256 indexed distributionId,
        address indexed account,
        uint256 amount
    );

    constructor(address tokenAddress) Ownable(msg.sender) {
        require(tokenAddress != address(0), "Invalid token address");
        rewardToken = IERC20(tokenAddress);
    }

    function createDistribution(
        bytes32 merkleRoot,
        uint256 totalAmount
    ) external onlyOwner {
        require(merkleRoot != bytes32(0), "Invalid Merkle Root");
        require(totalAmount > 0, "Invalid amount");

        uint256 distributionId = nextDistributionId++;

        distributions[distributionId] = Distribution({
    merkleRoot: merkleRoot,
    totalAmount: totalAmount,
    totalClaimed: 0,
    active: true
});

        rewardToken.safeTransferFrom(
            msg.sender,
            address(this),
            totalAmount
        );

        emit DistributionCreated(
            distributionId,
            merkleRoot,
            totalAmount
        );
    }

    function claimReward(
        uint256 distributionId,
        uint256 amount,
        bytes32[] calldata merkleProof
    ) external {
        Distribution storage distribution =
    distributions[distributionId];

        require(distribution.active, "Distribution inactive");
        require(amount > 0, "Invalid amount");
        require(
            !hasClaimed[distributionId][msg.sender],
            "Already claimed"
        );
require(
    distribution.totalClaimed + amount <= distribution.totalAmount,
    "Exceeds distribution budget"
);
        bytes32 leaf = keccak256(
            bytes.concat(
                keccak256(abi.encode(msg.sender, amount))
            )
        );

        require(
            MerkleProof.verify(
                merkleProof,
                distribution.merkleRoot,
                leaf
            ),
            "Invalid Merkle Proof"
        );

        hasClaimed[distributionId][msg.sender] = true;
distribution.totalClaimed += amount;

rewardToken.safeTransfer(msg.sender, amount);
        emit RewardClaimed(
            distributionId,
            msg.sender,
            amount
        );
    }

    function getDistribution(
    uint256 distributionId
) external view returns (
    bytes32 merkleRoot,
    uint256 totalAmount,
    uint256 totalClaimed,
    bool active
) {
    Distribution storage d = distributions[distributionId];

    return (
        d.merkleRoot,
        d.totalAmount,
        d.totalClaimed,
        d.active
    );
}
}
