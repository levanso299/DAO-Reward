
import { expect } from "chai";
import { network } from "hardhat";
import { StandardMerkleTree } from "@openzeppelin/merkle-tree";

describe("DAOReward", function () {
  async function deployFixture() {
    const { ethers } = await network.connect();

    const [admin, memberA, memberB] =
      await ethers.getSigners();

    const Token = await ethers.getContractFactory("RewardToken");
    const token = await Token.deploy();

    const DAO = await ethers.getContractFactory("DAOReward");
    const dao = await DAO.deploy(await token.getAddress());

    const amountA = ethers.parseEther("100");
    const amountB = ethers.parseEther("200");

    const values = [
      [memberA.address, amountA],
      [memberB.address, amountB],
    ];

    const tree = StandardMerkleTree.of(
      values,
      ["address", "uint256"]
    );

    const totalAmount = amountA + amountB;

    await token.approve(await dao.getAddress(), totalAmount);

    await dao.createDistribution(
      tree.root,
      totalAmount
    );

    return {
      ethers,
      admin,
      memberA,
      memberB,
      token,
      dao,
      tree,
      amountA,
      amountB,
    };
  }

  it("Admin creates a reward distribution", async function () {
    const { ethers, dao, token } = await deployFixture();

    expect(await dao.nextDistributionId()).to.equal(1n);
    expect(await token.balanceOf(await dao.getAddress()))
      .to.equal(ethers.parseEther("300"));
  });

  it("Member can claim reward", async function () {
    const {
      ethers,
      memberA,
      token,
      dao,
      tree,
      amountA,
    } = await deployFixture();

    const proof = tree.getProof(0);

    await dao.connect(memberA).claimReward(
      0,
      amountA,
      proof
    );

    expect(await token.balanceOf(memberA.address))
      .to.equal(amountA);
  });

  it("Member cannot claim twice", async function () {
    const {
      memberA,
      dao,
      tree,
      amountA,
    } = await deployFixture();

    const proof = tree.getProof(0);

    await dao.connect(memberA).claimReward(
      0,
      amountA,
      proof
    );

    await expect(
      dao.connect(memberA).claimReward(
        0,
        amountA,
        proof
      )
    ).to.be.revertedWith("Already claimed");
  });

  it("Rejects invalid Merkle proof", async function () {
    const {
      memberA,
      dao,
      amountA,
    } = await deployFixture();

    await expect(
      dao.connect(memberA).claimReward(
        0,
        amountA,
        []
      )
    ).to.be.revertedWith("Invalid Merkle Proof");
  });
});
