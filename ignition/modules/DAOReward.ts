
import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("DAORewardModule", (m) => {
  // Triển khai token thưởng
  const token = m.contract("RewardToken");

  // Triển khai hợp đồng DAO, truyền địa chỉ token vào constructor
  const dao = m.contract("DAOReward", [token]);

  return { token, dao };
});
