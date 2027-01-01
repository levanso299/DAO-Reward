
import { network } from "hardhat";

const members = [
  {
    name: "Account 2",
    address: "0x3d98ee6aE0db37007887a8c83bD7A615581CCA32",
  },
  {
    name: "Account 3",
    address: "0xFDBb813E40D733C92C80887623B4715c8AF6aAb3",
  },
];

async function main() {
  const { ethers } = await network.create();

  const chain = await ethers.provider.getNetwork();

  if (chain.chainId !== 11155111n) {
    throw new Error("Khong phai mang Sepolia");
  }

  for (const member of members) {
    const balance = await ethers.provider.getBalance(
      member.address
    );

    console.log("--------------------------------");
    console.log(member.name);
    console.log("Dia chi:", member.address);
    console.log(
      "So du:",
      ethers.formatEther(balance),
      "SepoliaETH"
    );
  }
}

main().catch((error) => {
  console.error("LOI:", error);
  process.exitCode = 1;
});
