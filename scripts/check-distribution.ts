
import { network } from "hardhat";

const DAO_ADDRESS =
  "0x394BdeC05EFF9c63A8f9294b9Dec0D15a2146a26";

const EXPECTED_ROOT =
  "0x214e86ceaf209fb2045a2b28a51694c494a98e84b509d324d63d9288fe9346b2";

async function main() {
  const { ethers } = await network.create();
  const [admin] = await ethers.getSigners();

  const dao = await ethers.getContractAt(
    "DAOReward",
    DAO_ADDRESS,
    admin
  );

  const nextId = await dao.nextDistributionId();

  console.log("So luong distribution da tao:", nextId.toString());

  if (nextId === 0n) {
    console.log("Chua co distribution nao.");
    return;
  }

  for (let id = 0n; id < nextId; id++) {
    const d = await dao.getDistribution(id);

    console.log("\n-----------------------------");
    console.log("Distribution ID:", id.toString());
    console.log("Merkle Root:", d.merkleRoot);
    console.log(
      "Tong ngan sach:",
      ethers.formatUnits(d.totalAmount, 18),
      "DRT"
    );
    console.log(
      "Da phat:",
      ethers.formatUnits(d.totalClaimed, 18),
      "DRT"
    );
    console.log("Dang hoat dong:", d.active);

    console.log(
      "Root co khop Merkle moi:",
      d.merkleRoot.toLowerCase() === EXPECTED_ROOT.toLowerCase()
    );
  }
}

main().catch((error) => {
  console.error("LOI:", error);
  process.exitCode = 1;
});
