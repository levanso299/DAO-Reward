
import { network } from "hardhat";

const DAO_ADDRESS =
  "0x394BdeC05EFF9c63A8f9294b9Dec0D15a2146a26";

const TOKEN_ADDRESS =
  "0xb6b0DCC183C4103c8211AAA8A387AF27E564B752";

const EXPECTED_MEMBER2 =
  "0x3d98ee6aE0db37007887a8c83bD7A615581CCA32";

const EXPECTED_MEMBER3 =
  "0xFDBb813E40D733C92C80887623B4715c8AF6aAb3";

async function main() {
  const { ethers } = await network.create();

  const chain = await ethers.provider.getNetwork();

  if (chain.chainId !== 11155111n) {
    throw new Error("Sai mang Sepolia");
  }

  const signers = await ethers.getSigners();

  if (signers.length < 3) {
    throw new Error("Hardhat chua nhan du 3 tai khoan");
  }

  const adminAddress = await signers[0].getAddress();
  const member2Address = await signers[1].getAddress();
  const member3Address = await signers[2].getAddress();

  const dao = await ethers.getContractAt(
    "DAOReward",
    DAO_ADDRESS
  );

  const token = await ethers.getContractAt(
    "RewardToken",
    TOKEN_ADDRESS
  );

  const daoOwner = await dao.owner();
  const tokenOwner = await token.owner();

  console.log("===== KIEM TRA TAI KHOAN =====");

  console.log("Admin:", adminAddress);
  console.log("DAO Owner:", daoOwner);
  console.log("Token Owner:", tokenOwner);

  console.log(
    "Admin dung chu so huu:",
    adminAddress.toLowerCase() === daoOwner.toLowerCase() &&
    adminAddress.toLowerCase() === tokenOwner.toLowerCase()
  );

  console.log("--------------------------------");

  console.log("Account 2:", member2Address);
  console.log(
    "Account 2 dung dia chi:",
    member2Address.toLowerCase() === EXPECTED_MEMBER2.toLowerCase()
  );

  console.log("--------------------------------");

  console.log("Account 3:", member3Address);
  console.log(
    "Account 3 dung dia chi:",
    member3Address.toLowerCase() === EXPECTED_MEMBER3.toLowerCase()
  );
}

main().catch((error) => {
  console.error("LOI:", error);
  process.exitCode = 1;
});
