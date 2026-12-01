const fs = require("fs");
const path = require("path");
const hre = require("hardhat");
const { ethers } = hre;

// Standard Hardhat deterministic test private keys (accounts #0 .. #8) - ONLY for local dev/demo
const HARDHAT_MNEMONIC = "test test test test test test test test test test test junk";

async function main() {
  const signers = await ethers.getSigners();
  const admin = signers[0];

  const datasetPath = path.resolve(__dirname, "../../data/microgrid_dataset_vn.json");
  const dataset = JSON.parse(fs.readFileSync(datasetPath, "utf-8"));

  console.log("1. Deploying VNDEnergyToken (VNDT)...");
  const Token = await ethers.getContractFactory("VNDEnergyToken");
  const token = await Token.deploy(500_000_000); // 500 triệu VNDT
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();

  console.log("2. Deploying P2PEnergyMarket...");
  const Market = await ethers.getContractFactory("P2PEnergyMarket");
  const market = await Market.deploy(tokenAddress, admin.address);
  await market.waitForDeployment();
  const marketAddress = await market.getAddress();

  console.log(`   VNDEnergyToken : ${tokenAddress}`);
  console.log(`   P2PEnergyMarket: ${marketAddress}`);

  const demoAccounts = [
    {
      index: 0,
      name: "Đơn vị Vận hành Vi lưới & IoT Oracle (EPU Microgrid Admin)",
      shortName: "Quản trị & IoT Oracle",
      meterId: "ORACLE-GATEWAY-00",
      role: 0,
      roleLabel: "Grid Operator / Smart Meter Oracle",
      address: admin.address,
      privateKey: ethers.HDNodeWallet.fromPhrase(HARDHAT_MNEMONIC, "", "m/44'/60'/0'/0/0").privateKey,
    },
  ];

  console.log("3. Registering 8 Microgrid Participants & Minting Initial VNDT...");
  for (const p of dataset.participants) {
    const signer = signers[p.index];
    const walletNode = ethers.HDNodeWallet.fromPhrase(HARDHAT_MNEMONIC, "", `m/44'/60'/0'/0/${p.index}`);

    // Cấp phát 15,000,000 VNDT cho mỗi hộ/doanh nghiệp và approve cho Smart Contract
    await (await token.mint(signer.address, ethers.parseEther("15000000"))).wait();
    await (await token.connect(signer).approve(marketAddress, ethers.MaxUint256)).wait();

    await (
      await market.registerParticipant(signer.address, p.name, p.meterId, p.role, p.capacityWp)
    ).wait();

    demoAccounts.push({
      index: p.index,
      name: p.name,
      shortName: p.shortName,
      meterId: p.meterId,
      role: p.role,
      roleLabel: p.roleLabel,
      capacityWp: p.capacityWp,
      address: signer.address,
      privateKey: walletNode.privateKey,
    });
  }

  console.log("4. Seeding Morning Solar & Load Slots (07:00 -> 11:00) with Double Auction Rounds...");
  for (const hour of [7, 8, 9, 10, 11]) {
    const slot = dataset.hourlySlots[hour];
    const wallets = [];
    const produced = [];
    const consumed = [];
    const socs = [];
    const voltages = [];

    for (const r of slot.readings) {
      wallets.push(signers[r.participantIndex].address);
      produced.push(r.producedWh);
      consumed.push(r.consumedWh);
      socs.push(r.batterySocPct);
      voltages.push(r.voltageDeciV);
    }

    await (await market.batchRecordMeterReadings(wallets, hour, produced, consumed, socs, voltages)).wait();

    // Tự động đặt lệnh Mua / Bán từ dữ liệu công tơ của khung giờ này
    for (const r of slot.readings) {
      const signer = signers[r.participantIndex];
      if (r.netWh >= 500) {
        const sellWh = Math.floor((r.netWh * 0.85) / 100) * 100;
        if (sellWh >= 200) {
          await (await market.connect(signer).placeSellOrder(sellWh, r.suggestedAskVnd)).wait();
        }
      } else if (r.netWh <= -500) {
        const buyWh = Math.floor((Math.abs(r.netWh) * 0.8) / 100) * 100;
        if (buyWh >= 200) {
          await (await market.connect(signer).placeBuyOrder(buyWh, r.suggestedBidVnd)).wait();
        }
      }
    }

    // Thực thi khớp lệnh Đấu giá kép cho các khung giờ 7h..10h; giữ lại lệnh mở ở khung 11h + nạp thêm 12h để người dùng Demo trực tiếp!
    if (hour <= 10) {
      await (await market.executeDoubleAuction()).wait();
    }
  }

  // Ghi nhận thêm dữ liệu công tơ khung giờ đỉnh nắng 12:00 và tạo các lệnh mở đẹp trên Order Book
  const noonSlot = dataset.hourlySlots[12];
  await (
    await market.batchRecordMeterReadings(
      noonSlot.readings.map((r) => signers[r.participantIndex].address),
      12,
      noonSlot.readings.map((r) => r.producedWh),
      noonSlot.readings.map((r) => r.consumedWh),
      noonSlot.readings.map((r) => r.batterySocPct),
      noonSlot.readings.map((r) => r.voltageDeciV)
    )
  ).wait();

  for (const r of noonSlot.readings) {
    const signer = signers[r.participantIndex];
    if (r.netWh >= 800) {
      const sellWh = Math.floor((r.netWh * 0.6) / 100) * 100;
      await (await market.connect(signer).placeSellOrder(sellWh, r.suggestedAskVnd)).wait();
    } else if (r.netWh <= -800) {
      const buyWh = Math.floor((Math.abs(r.netWh) * 0.7) / 100) * 100;
      await (await market.connect(signer).placeBuyOrder(buyWh, r.suggestedBidVnd)).wait();
    }
  }

  // Xuất ABI & địa chỉ triển khai sang Frontend và IoT Simulator
  const tokenArtifact = await hre.artifacts.readArtifact("VNDEnergyToken");
  const marketArtifact = await hre.artifacts.readArtifact("P2PEnergyMarket");

  const deploymentInfo = {
    network: hre.network.name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    rpcUrl: "http://127.0.0.1:8545",
    deployedAt: new Date().toISOString(),
    initialSimulatedHour: 12,
    contracts: {
      VNDEnergyToken: {
        address: tokenAddress,
        abi: tokenArtifact.abi,
      },
      P2PEnergyMarket: {
        address: marketAddress,
        abi: marketArtifact.abi,
      },
    },
    accounts: demoAccounts,
  };

  const frontendContractDir = path.resolve(__dirname, "../../frontend/src/contracts");
  fs.mkdirSync(frontendContractDir, { recursive: true });
  fs.writeFileSync(
    path.join(frontendContractDir, "deployment.json"),
    JSON.stringify(deploymentInfo, null, 2),
    "utf-8"
  );

  const summary = await market.getMarketSummary();
  console.log("5. Deployment & Seed Completed Successfully!");
  console.log(`   - Participants     : ${summary.participantCount}`);
  console.log(`   - Executed Trades  : ${summary.totalTrades}`);
  console.log(`   - Active Buys/Sells: ${summary.activeBuys} Buys / ${summary.activeSells} Sells`);
  console.log(`   - Traded Energy    : ${Number(summary.tradedWh) / 1000} kWh`);
  console.log(`   - Last Clearing    : ${summary.clearingPrice} VND/kWh`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
