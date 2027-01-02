import { network } from "hardhat";
import { StandardMerkleTree } from "@openzeppelin/merkle-tree";
import fs from "node:fs";

// Mô phỏng cục bộ với dữ liệu scripts/merkle-data.json và đo gas
const { ethers, networkHelpers } = await network.create();
const data = JSON.parse(
  fs.readFileSync("scripts/merkle-data.json", "utf8"),
);
const [admin] = await ethers.getSigners();

async function as(address: string) {
  await networkHelpers.impersonateAccount(address);
  await networkHelpers.setBalance(address, ethers.parseEther("1"));
  return ethers.getSigner(address);
}
const gas = async (tx: any) => (await tx.wait()).gasUsed.toString();

const token = await ethers.deployContract("RewardToken");
const dao = await ethers.deployContract("DAOReward", [
  await token.getAddress(),
]);
console.log(
  "deploy RewardToken gas:",
  await gas(token.deploymentTransaction()),
);
console.log(
  "deploy DAOReward   gas:",
  await gas(dao.deploymentTransaction()),
);

const total = data.distributions.reduce(
  (s: bigint, d: any) => s + BigInt(d.amount),
  0n,
);
console.log(
  "approve            gas:",
  await gas(await token.approve(await dao.getAddress(), total)),
);
console.log(
  "createDistribution gas:",
  await gas(await dao.createDistribution(data.merkleRoot, total)),
);

for (const m of data.distributions) {
  const signer = await as(m.address);
  const g = await gas(
    await dao.connect(signer).claimReward(0, m.amount, m.proof),
  );
  console.log(
    `claim ${m.address.slice(0, 8)}... +${ethers.formatEther(await token.balanceOf(m.address))} DRT, gas: ${g}`,
  );
}

const first = data.distributions[0];
try {
  await dao
    .connect(await as(first.address))
    .claimReward(0, first.amount, first.proof);
} catch (e: any) {
  console.log(
    "claim lần 2  ->",
    e.message.match(/'([^']+)'/)?.[1] ?? e.message,
  );
}
const d = await dao.getDistribution(0);
console.log(
  `Ngân sách ${ethers.formatEther(d.totalAmount)} DRT, đã phát ${ethers.formatEther(d.totalClaimed)} DRT`,
);

console.log("--- gas claimReward theo số thành viên ---");
for (const n of [2, 16, 128, 1024]) {
  const amount = ethers.parseEther("1");
  const values = Array.from({ length: n }, (_, i) => [
    ethers.getAddress(
      "0x" + (i + n * 10000).toString(16).padStart(40, "0"),
    ),
    amount,
  ]);
  const tree = StandardMerkleTree.of(values, ["address", "uint256"]);
  await (await token.approve(await dao.getAddress(), amount)).wait();
  const id = await dao.nextDistributionId();
  await (await dao.createDistribution(tree.root, amount)).wait();
  const signer = await as(values[0][0] as string);
  const proof = tree.getProof(0);
  console.log(
    `n=${n} proof=${proof.length} gas=${await gas(await dao.connect(signer).claimReward(id, amount, proof))}`,
  );
}
