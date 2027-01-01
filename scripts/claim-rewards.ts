
import { network } from "hardhat";
import fs from "node:fs";
import path from "node:path";

const DAO_ADDRESS =
  "0x394BdeC05EFF9c63A8f9294b9Dec0D15a2146a26";

const TOKEN_ADDRESS =
  "0xb6b0DCC183C4103c8211AAA8A387AF27E564B752";

const DISTRIBUTION_ID = 0n;

type MerkleData = {
  merkleRoot: string;
  distributions: {
    address: string;
    amount: string;
    proof: string[];
  }[];
};

async function main() {
  const { ethers } = await network.create();

  // Kiểm tra mạng Sepolia
  const chain = await ethers.provider.getNetwork();

  if (chain.chainId !== 11155111n) {
    throw new Error("Sai mang! Hay chon Sepolia");
  }

  // Lấy 3 tài khoản đã cấu hình trong Hardhat
  const signers = await ethers.getSigners();

  if (signers.length < 3) {
    throw new Error("Hardhat chua nhan du 3 tai khoan");
  }

  const admin = signers[0];
  const member2 = signers[1];
  const member3 = signers[2];

  // Đọc dữ liệu Merkle
  const dataPath = path.join(
    process.cwd(),
    "scripts",
    "merkle-data.json"
  );

  const data = JSON.parse(
    fs.readFileSync(dataPath, "utf8")
  ) as MerkleData;

  // Kết nối hợp đồng
  const dao = await ethers.getContractAt(
    "DAOReward",
    DAO_ADDRESS,
    admin
  );

  const token = await ethers.getContractAt(
    "RewardToken",
    TOKEN_ADDRESS,
    admin
  );

  // Kiểm tra đợt phân phối
  const distribution = await dao.getDistribution(
    DISTRIBUTION_ID
  );

  if (!distribution.active) {
    throw new Error("Distribution khong hoat dong");
  }

  if (
    distribution.merkleRoot.toLowerCase() !==
    data.merkleRoot.toLowerCase()
  ) {
    throw new Error("Merkle Root khong khop");
  }

  console.log("===== BAT DAU NHAN THUONG =====");
  console.log("Distribution ID:", DISTRIBUTION_ID.toString());
  console.log("Merkle Root:", data.merkleRoot);

  // Xử lý lần lượt hai thành viên
  const members = [
    {
      name: "Account 2",
      signer: member2,
    },
    {
      name: "Account 3",
      signer: member3,
    },
  ];

  for (const member of members) {
    const address = await member.signer.getAddress();

    const item = data.distributions.find(
      (entry) =>
        entry.address.toLowerCase() === address.toLowerCase()
    );

    if (!item) {
      throw new Error(
        `Khong tim thay Merkle Proof cua ${member.name}`
      );
    }

    const amount = BigInt(item.amount);

    // Kiểm tra thành viên đã nhận thưởng chưa
    const alreadyClaimed = await dao.hasClaimed(
      DISTRIBUTION_ID,
      address
    );

    if (alreadyClaimed) {
      console.log(`${member.name} da nhan thuong, bo qua.`);
      continue;
    }

    const balanceBefore = await token.balanceOf(address);

    console.log("--------------------------------");
    console.log("Thanh vien:", member.name);
    console.log("Dia chi:", address);
    console.log(
      "Phan thuong:",
      ethers.formatUnits(amount, 18),
      "DRT"
    );

    // Thành viên tự ký giao dịch nhận thưởng
    const memberDao = await ethers.getContractAt(
      "DAOReward",
      DAO_ADDRESS,
      member.signer
    );

    const tx = await memberDao.claimReward(
      DISTRIBUTION_ID,
      amount,
      item.proof
    );

    console.log("Transaction:", tx.hash);

    const receipt = await tx.wait();

    if (!receipt || receipt.status !== 1) {
      throw new Error(
        `Giao dich claim cua ${member.name} that bai`
      );
    }

    const balanceAfter = await token.balanceOf(address);

    console.log("CLAIM THANH CONG!");
    console.log(
      "So du truoc:",
      ethers.formatUnits(balanceBefore, 18),
      "DRT"
    );
    console.log(
      "So du sau:",
      ethers.formatUnits(balanceAfter, 18),
      "DRT"
    );
    console.log(
      "Token nhan duoc:",
      ethers.formatUnits(balanceAfter - balanceBefore, 18),
      "DRT"
    );
  }

  // Kiểm tra tổng kết sau khi nhận thưởng
  const finalDistribution = await dao.getDistribution(
    DISTRIBUTION_ID
  );

  console.log("================================");
  console.log("KET QUA CUOI CUNG");
  console.log(
    "Tong ngan sach:",
    ethers.formatUnits(finalDistribution.totalAmount, 18),
    "DRT"
  );
  console.log(
    "Tong da phat:",
    ethers.formatUnits(finalDistribution.totalClaimed, 18),
    "DRT"
  );
  console.log(
    "Con lai:",
    ethers.formatUnits(
      finalDistribution.totalAmount -
      finalDistribution.totalClaimed,
      18
    ),
    "DRT"
  );
  console.log("================================");
}

main().catch((error) => {
  console.error("LOI:", error);
  process.exitCode = 1;
});
