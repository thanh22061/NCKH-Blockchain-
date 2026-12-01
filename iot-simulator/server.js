const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { ethers } = require("ethers");

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.IOT_PORT || 3001;
const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";

const datasetPath = path.resolve(__dirname, "../data/microgrid_dataset_vn.json");
const deploymentPath = path.resolve(__dirname, "../frontend/src/contracts/deployment.json");
const benchmarkPath = path.resolve(__dirname, "../data/benchmark_results.json");

let currentHour = 12;
let iotLogs = [];

function getDataset() {
  return JSON.parse(fs.readFileSync(datasetPath, "utf-8"));
}

function getDeployment() {
  if (!fs.existsSync(deploymentPath)) {
    throw new Error("Chưa tìm thấy file deployment.json. Hãy chạy deploy_and_seed.js trước.");
  }
  return JSON.parse(fs.readFileSync(deploymentPath, "utf-8"));
}

function getContracts() {
  const dep = getDeployment();
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const adminAccount = dep.accounts[0];
  const oracleWallet = new ethers.Wallet(adminAccount.privateKey, provider);
  const market = new ethers.Contract(
    dep.contracts.P2PEnergyMarket.address,
    dep.contracts.P2PEnergyMarket.abi,
    oracleWallet
  );
  const token = new ethers.Contract(
    dep.contracts.VNDEnergyToken.address,
    dep.contracts.VNDEnergyToken.abi,
    oracleWallet
  );
  return { dep, provider, oracleWallet, market, token };
}

app.get("/api/health", async (_req, res) => {
  try {
    const { dep, provider } = getContracts();
    const blockNumber = await provider.getBlockNumber();
    const dataset = getDataset();
    res.json({
      ok: true,
      currentHour,
      currentSlotLabel: dataset.hourlySlots[currentHour].timeLabel,
      irradianceFactor: dataset.hourlySlots[currentHour].irradianceFactor,
      blockNumber,
      contracts: {
        token: dep.contracts.VNDEnergyToken.address,
        market: dep.contracts.P2PEnergyMarket.address,
      },
      recentLogs: iotLogs.slice(0, 15),
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/dataset", (_req, res) => {
  try {
    const dataset = getDataset();
    const benchmark = fs.existsSync(benchmarkPath)
      ? JSON.parse(fs.readFileSync(benchmarkPath, "utf-8"))
      : null;
    res.json({ ok: true, currentHour, dataset, benchmark });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

/**
 * Mô phỏng bước nhảy 1 khung giờ của hệ thống Công tơ điện thông minh (IoT Smart Meter Gateway)
 * và tùy chọn tự động đẩy lệnh Mua / Bán của các hộ lên Smart Contract
 */
app.post("/api/simulate-hour", async (req, res) => {
  try {
    const autoPlaceOrders = req.body?.autoPlaceOrders !== false;
    const dataset = getDataset();
    const { dep, provider, market } = getContracts();

    currentHour = (currentHour + 1) % 24;
    const slot = dataset.hourlySlots[currentHour];

    const wallets = [];
    const produced = [];
    const consumed = [];
    const socs = [];
    const voltages = [];

    for (const r of slot.readings) {
      const acc = dep.accounts.find((a) => a.index === r.participantIndex);
      wallets.push(acc.address);
      produced.push(r.producedWh);
      consumed.push(r.consumedWh);
      socs.push(r.batterySocPct);
      voltages.push(r.voltageDeciV);
    }

    // Sử dụng NonceManager / tuần tự để không xung đột nonce trên Hardhat node
    const batchTx = await market.batchRecordMeterReadings(
      wallets,
      currentHour,
      produced,
      consumed,
      socs,
      voltages
    );
    const batchReceipt = await batchTx.wait();

    let createdOrders = 0;
    if (autoPlaceOrders) {
      for (const r of slot.readings) {
        const acc = dep.accounts.find((a) => a.index === r.participantIndex);
        const participantWallet = new ethers.Wallet(acc.privateKey, provider);
        const userMarket = market.connect(participantWallet);

        if (r.netWh >= 400) {
          const sellWh = Math.floor((r.netWh * 0.8) / 100) * 100;
          if (sellWh >= 200) {
            await (await userMarket.placeSellOrder(sellWh, r.suggestedAskVnd)).wait();
            createdOrders++;
          }
        } else if (r.netWh <= -400) {
          const buyWh = Math.floor((Math.abs(r.netWh) * 0.75) / 100) * 100;
          if (buyWh >= 200) {
            await (await userMarket.placeBuyOrder(buyWh, r.suggestedBidVnd)).wait();
            createdOrders++;
          }
        }
      }
    }

    const logEntry = {
      timestamp: new Date().toISOString(),
      hour: currentHour,
      slotLabel: slot.timeLabel,
      txHash: batchReceipt.hash,
      gasUsed: Number(batchReceipt.gasUsed),
      totalProducedKwh: slot.totalProducedKwh,
      totalConsumedKwh: slot.totalConsumedKwh,
      createdOrders,
    };
    iotLogs.unshift(logEntry);

    res.json({ ok: true, simulation: logEntry, readings: slot.readings });
  } catch (err) {
    console.error("Simulate hour error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/run-auction", async (_req, res) => {
  try {
    const { market } = getContracts();
    const tx = await market.executeDoubleAuction();
    const receipt = await tx.wait();
    const summary = await market.getMarketSummary();

    const logEntry = {
      timestamp: new Date().toISOString(),
      hour: currentHour,
      slotLabel: `Đấu giá kép Vòng #${summary.auctionRounds}`,
      txHash: receipt.hash,
      gasUsed: Number(receipt.gasUsed),
      clearingPrice: Number(summary.clearingPrice),
      createdOrders: 0,
    };
    iotLogs.unshift(logEntry);

    res.json({
      ok: true,
      txHash: receipt.hash,
      gasUsed: Number(receipt.gasUsed),
      auctionRound: Number(summary.auctionRounds),
      clearingPrice: Number(summary.clearingPrice),
      totalTrades: Number(summary.totalTrades),
    });
  } catch (err) {
    console.error("Run auction error:", err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.listen(PORT, "127.0.0.1", () => {
  console.log(`[IoT Smart Meter Gateway] Listening at http://127.0.0.1:${PORT}`);
});
