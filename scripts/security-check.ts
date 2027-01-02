import { network } from "hardhat";
import { StandardMerkleTree } from "@openzeppelin/merkle-tree";

// Thử các trường hợp bất thường trên mạng mô phỏng cục bộ
const { ethers } = await network.create();
const [admin, a, b, outsider] = await ethers.getSigners();
const token = await ethers.deployContract("RewardToken");
const dao = await ethers.deployContract("DAOReward", [await token.getAddress()]);
const amtA = ethers.parseEther("100");
const amtB = ethers.parseEther("200");
const tree = StandardMerkleTree.of(
  [[a.address, amtA], [b.address, amtB]],
  ["address", "uint256"],
);
await token.approve(await dao.getAddress(), ethers.parseEther("1000"));
await dao.createDistribution(tree.root, amtA + amtB); // đợt 0
await dao.createDistribution(tree.root, amtA); // đợt 1: ngân sách thiếu

async function expectRevert(name: string, call: () => Promise<unknown>) {
  try {
    await call();
    console.log(name, "-> KHÔNG BỊ CHẶN");
  } catch (e: any) {
    const reason =
      e.message.match(/custom error '([A-Za-z0-9_]+)/)?.[1] ??
      e.message.match(/'([^']+)'/)?.[1];
    console.log(name, "->", reason);
  }
}

const pA = tree.getProof(0);
const pB = tree.getProof(1);
await expectRevert("B1 Người ngoài tạo đợt     ", () =>
  dao.connect(outsider).createDistribution(tree.root, amtA));
await expectRevert("B2 Người ngoài mint token  ", () =>
  token.connect(outsider).mint(outsider.address, amtA));
await expectRevert("B3 Khai sai số lượng       ", () =>
  dao.connect(a).claimReward(0, amtB, pA));
await expectRevert("B4 Dùng proof của người khác", () =>
  dao.connect(outsider).claimReward(0, amtA, pA));
await expectRevert("B5 Vượt ngân sách đợt      ", () =>
  dao.connect(b).claimReward(1, amtB, pB));
await expectRevert("B6 Đợt không tồn tại       ", () =>
  dao.connect(a).claimReward(9, amtA, pA));
await expectRevert("B7 Root bằng 0             ", () =>
  dao.createDistribution(ethers.ZeroHash, amtA));
