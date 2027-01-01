
import { network } from "hardhat";
import fs from "node:fs";
import path from "node:path";

const TOKEN_ADDRESS =
  "0xb6b0DCC183C4103c8211AAA8A387AF27E564B752";

const DAO_ADDRESS =
  "0x394BdeC05EFF9c63A8f9294b9Dec0D15a2146a26";

type MerkleData = {
  merkleRoot: string;
  distributions: {
    address: string;
    amount: string;
    proof: string[];
  }[];
};

async function main() {
  // Kết nối mạng Sepolia được chọn bằng --network
  const { ethers } = await network.create();

  const [admin] = await ethers.getSigners();

  if (!admin) {
    throw new Error("Khong tim thay tai khoan Admin");
  }

  const adminAddress = await admin.getAddress();

  // Kiểm tra đúng mạng Sepolia
  const chain = await ethers.provider.getNetwork();

  if (chain.chainId !== 11155111n) {
    throw new Error("Sai mang! Hay chon Sepolia");
  }

  // Đọc dữ liệu Merkle
  const dataPath = path.join(
    process.cwd(),
    "scripts",
    "merkle-data.json"
  );

  const data = JSON.parse(
    fs.readFileSync(dataPath, "utf8")
  ) as MerkleData;

  if (!ethers.isHexString(data.merkleRoot, 32)) {
    throw new Error("Merkle Root khong hop le");
  }

  if (data.distributions.length !== 2) {
    throw new Error("Du lieu phai co dung 2 thanh vien");
  }

  // Kiểm tra hai địa chỉ thành viên
  const expectedAddresses = [
    "0x3d98ee6aE0db37007887a8c83bD7A615581CCA32",
    "0xFDBb813E40D733C92C80887623B4715c8AF6aAb3"
  ];

  for (const address of expectedAddresses) {
    if (
      !data.distributions.some(
        (item) =>
          item.address.toLowerCase() === address.toLowerCase()
      )
    ) {
      throw new Error("Thieu dia chi thanh vien trong Merkle data");
    }
  }

  // Tính tổng phần thưởng từ dữ liệu Merkle
  const totalAmount = data.distributions.reduce(
    (sum, item) => sum + BigInt(item.amount),
    0n
  );

  const expectedTotal = ethers.parseUnits("300", 18);

  if (totalAmount !== expectedTotal) {
    throw new Error("Tong phan thuong khong bang 300 DRT");
  }

  // Kết nối hai hợp đồng đã triển khai
  const token = await ethers.getContractAt(
    "RewardToken",
    TOKEN_ADDRESS,
    admin
  );

  const dao = await ethers.getContractAt(
    "DAOReward",
    DAO_ADDRESS,
    admin
  );

  // Kiểm tra quyền sở hữu
  const tokenOwner = await token.owner();
  const daoOwner = await dao.owner();

  if (
    tokenOwner.toLowerCase() !== adminAddress.toLowerCase() ||
    daoOwner.toLowerCase() !== adminAddress.toLowerCase()
  ) {
    throw new Error("Vi khong phai Owner cua hai hop dong");
  }

  // Chỉ tạo đợt đầu tiên nếu chưa có đợt nào
  const distributionId = await dao.nextDistributionId();

  if (distributionId !== 0n) {
    throw new Error(
      "Da ton tai distribution. Dung lai va kiem tra truoc khi chay lai"
    );
  }

  // Kiểm tra số dư token của Admin
  const balance = await token.balanceOf(adminAddress);

  if (balance < totalAmount) {
    throw new Error("Admin khong du 300 DRT");
  }

  console.log("Admin:", adminAddress);
  console.log("Merkle Root:", data.merkleRoot);
  console.log("Tong phan thuong: 300 DRT");

  // Cấp quyền DAOReward sử dụng 300 DRT
  const allowance = await token.allowance(
    adminAddress,
    DAO_ADDRESS
  );

  if (allowance < totalAmount) {
    console.log("Dang cap quyen approve 300 DRT...");

    const approveTx = await token.approve(
      DAO_ADDRESS,
      totalAmount
    );

    console.log("Approve transaction:", approveTx.hash);

    const approveReceipt = await approveTx.wait();

    if (!approveReceipt || approveReceipt.status !== 1) {
      throw new Error("Approve that bai");
    }

    console.log("Approve thanh cong!");
  }

  // Tạo đợt phân phối đầu tiên
  console.log("Dang tao distribution...");

  const createTx = await dao.createDistribution(
    data.merkleRoot,
    totalAmount
  );

  console.log("Create transaction:", createTx.hash);

  const receipt = await createTx.wait();

  if (!receipt || receipt.status !== 1) {
    throw new Error("Tao distribution that bai");
  }

  // Đọc lại dữ liệu trên Blockchain
  const result = await dao.getDistribution(distributionId);

  console.log("=================================");
  console.log("TAO DISTRIBUTION THANH CONG!");
  console.log("Distribution ID:", distributionId.toString());
  console.log("Merkle Root:", result.merkleRoot);
  console.log(
    "Tong ngan sach:",
    ethers.formatUnits(result.totalAmount, 18),
    "DRT"
  );
  console.log(
    "Da phat:",
    ethers.formatUnits(result.totalClaimed, 18),
    "DRT"
  );
  console.log("Trang thai:", result.active);
  console.log("=================================");
}

main().catch((error) => {
  console.error("LOI:", error);
  process.exitCode = 1;
});
