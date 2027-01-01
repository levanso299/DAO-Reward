
import { StandardMerkleTree } from "@openzeppelin/merkle-tree";
import fs from "fs";
import path from "path";

// Danh sách thành viên và phần thưởng
const members = [
  {
    address: "0x3d98ee6aE0db37007887a8c83bD7A615581CCA32",
    amount: "100000000000000000000"
  },
  {
    address: "0xFDBb813E40D733C92C80887623B4715c8AF6aAb3",
    amount: "200000000000000000000"
  },
];

// Tạo Merkle Tree
const tree = StandardMerkleTree.of(
  members.map((member) => [member.address, member.amount]),
  ["address", "uint256"]
);

// Xuất Merkle Root và Proof
const distributions = members.map((member, index) => {
  const entry = [member.address, member.amount];

  const proof = tree.getProof(index);

  return {
    address: member.address,
    amount: member.amount,
    proof,
  };
});

// Lưu dữ liệu JSON
const output = {
  merkleRoot: tree.root,
  distributions,
};

const outputPath = path.join(process.cwd(), "scripts", "merkle-data.json");

fs.writeFileSync(outputPath, JSON.stringify(output, null, 2));

console.log("Merkle Root:", tree.root);
console.log("Đã tạo Merkle Proof cho", members.length, "thành viên");
console.log("Đã lưu dữ liệu tại:", outputPath);
