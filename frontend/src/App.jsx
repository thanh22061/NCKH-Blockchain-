import React, { useEffect, useMemo, useState, useCallback } from "react";
import { ethers } from "ethers";
import deploymentData from "./contracts/deployment.json";

const ROLE_LABELS = {
  0: "Cổng Oracle",
  1: "Phụ tải tiêu thụ",
  2: "Điện mặt trời mái nhà",
  3: "Solar + Lưu trữ BESS",
};

const fmtVnd = (n) => Math.round(Number(n || 0)).toLocaleString("vi-VN");
const fmtKwh = (wh) =>
  (Number(wh || 0) / 1000).toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const shortAddr = (a) => (a ? `${a.slice(0, 6)}…${a.slice(-4)}` : "");

function DrawnArrow() {
  return (
    <svg className="m-arrow" viewBox="0 0 14 14" aria-hidden="true">
      <line className="m-arrow__stem" x1="1" y1="7" x2="11" y2="7" />
      <polyline className="m-arrow__head" points="7 2.5 11.5 7 7 11.5" />
    </svg>
  );
}

function GridBrandMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="2.5" y="2.5" width="7.5" height="7.5" rx="1" stroke="currentColor" strokeWidth="2" />
      <rect x="14" y="2.5" width="7.5" height="7.5" rx="1" stroke="currentColor" strokeWidth="2" />
      <rect x="2.5" y="14" width="7.5" height="7.5" rx="1" stroke="currentColor" strokeWidth="2" />
      <rect
        x="14"
        y="14"
        width="7.5"
        height="7.5"
        rx="1"
        fill="#a1ffcb"
        stroke="currentColor"
        strokeWidth="2"
      />
    </svg>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("dispatch"); // dispatch | market | ledger | benchmark
  const [grade, setGrade] = useState("light"); // light | evening
  const [diagramPaused, setDiagramPaused] = useState(false);

  const [walletMode, setWalletMode] = useState("simulated");
  const [selectedAccountIdx, setSelectedAccountIdx] = useState(1);
  const [metamaskAddress, setMetamaskAddress] = useState("");

  const [chainOnline, setChainOnline] = useState(false);
  const [blockNumber, setBlockNumber] = useState(0);
  const [simulatedHour, setSimulatedHour] = useState(deploymentData.initialSimulatedHour || 12);
  const [inspectedHour, setInspectedHour] = useState(12);

  const [dataset, setDataset] = useState(null);
  const [benchmark, setBenchmark] = useState(null);

  const [summary, setSummary] = useState({
    participantCount: 8,
    activeBuys: 0,
    activeSells: 0,
    totalTrades: 0,
    auctionRounds: 0,
    clearingPrice: 2521,
    tradedWh: 41100,
    volumeWei: "0",
    buyerSavingsVnd: 0,
    sellerGainVnd: 0,
  });
  const [participants, setParticipants] = useState([]);
  const [tokenBalances, setTokenBalances] = useState({});
  const [buyOrders, setBuyOrders] = useState([]);
  const [sellOrders, setSellOrders] = useState([]);
  const [trades, setTrades] = useState([]);

  const [orderSide, setOrderSide] = useState("buy");
  const [orderKwh, setOrderKwh] = useState("3.0");
  const [orderPrice, setOrderPrice] = useState("2550");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    document.documentElement.setAttribute("data-grade", grade);
  }, [grade]);

  const showNotice = (msg, isError = false) => {
    setNotice({ msg, isError });
    setTimeout(() => setNotice(null), 6500);
  };

  const accountMap = useMemo(() => {
    const m = {};
    for (const acc of deploymentData.accounts || []) {
      m[acc.address.toLowerCase()] = acc;
    }
    return m;
  }, []);

  const currentAccount = useMemo(() => {
    if (walletMode === "metamask" && metamaskAddress) {
      return (
        accountMap[metamaskAddress.toLowerCase()] || {
          index: -1,
          name: "Ví MetaMask ngoài",
          shortName: "Ví MetaMask",
          address: metamaskAddress,
          role: 1,
        }
      );
    }
    return deploymentData.accounts[selectedAccountIdx] || deploymentData.accounts[1];
  }, [walletMode, metamaskAddress, selectedAccountIdx, accountMap]);

  useEffect(() => {
    Promise.all([
      fetch("/data/microgrid_dataset_vn.json").then((r) => r.json()).catch(() => null),
      fetch("/data/benchmark_results.json").then((r) => r.json()).catch(() => null),
    ]).then(([ds, bm]) => {
      if (ds) setDataset(ds);
      if (bm) setBenchmark(bm);
    });
  }, []);

  const getReadProvider = useCallback(() => {
    return new ethers.JsonRpcProvider(deploymentData.rpcUrl || "http://127.0.0.1:8545");
  }, []);

  const getActiveSigner = useCallback(async () => {
    if (walletMode === "metamask") {
      if (!window.ethereum) {
        throw new Error("Trình duyệt chưa cài ví MetaMask.");
      }
      const browserProvider = new ethers.BrowserProvider(window.ethereum);
      return await browserProvider.getSigner();
    }
    const provider = getReadProvider();
    const acc = deploymentData.accounts[selectedAccountIdx] || deploymentData.accounts[1];
    return new ethers.Wallet(acc.privateKey, provider);
  }, [walletMode, selectedAccountIdx, getReadProvider]);

  const refreshChainData = useCallback(async () => {
    try {
      const provider = getReadProvider();
      const blk = await provider.getBlockNumber();
      setBlockNumber(blk);

      const marketAddr = deploymentData.contracts.P2PEnergyMarket.address;
      const tokenAddr = deploymentData.contracts.VNDEnergyToken.address;
      const code = await provider.getCode(marketAddr);
      if (!code || code === "0x") {
        setChainOnline(false);
        return;
      }

      const market = new ethers.Contract(
        marketAddr,
        deploymentData.contracts.P2PEnergyMarket.abi,
        provider
      );
      const token = new ethers.Contract(
        tokenAddr,
        deploymentData.contracts.VNDEnergyToken.abi,
        provider
      );

      const [sum, pList, activeOrds, recentTr] = await Promise.all([
        market.getMarketSummary(),
        market.getAllParticipants(),
        market.getActiveOrders(),
        market.getRecentTrades(40),
      ]);

      setSummary({
        participantCount: Number(sum.participantCount),
        activeBuys: Number(sum.activeBuys),
        activeSells: Number(sum.activeSells),
        totalTrades: Number(sum.totalTrades),
        auctionRounds: Number(sum.auctionRounds),
        clearingPrice: Number(sum.clearingPrice) || 2521,
        tradedWh: Number(sum.tradedWh),
        volumeWei: sum.volumeWei.toString(),
        buyerSavingsVnd: Number(sum.buyerSavingsVnd),
        sellerGainVnd: Number(sum.sellerGainVnd),
      });

      const formattedParticipants = pList.map((p) => ({
        wallet: p.wallet,
        name: p.name,
        meterId: p.meterId,
        role: Number(p.role),
        capacityWp: Number(p.capacityWp),
        totalProducedWh: Number(p.totalProducedWh),
        totalConsumedWh: Number(p.totalConsumedWh),
        availableSurplusWh: Number(p.availableSurplusWh),
        lockedSurplusWh: Number(p.lockedSurplusWh),
        totalSoldWh: Number(p.totalSoldWh),
        totalBoughtWh: Number(p.totalBoughtWh),
        batterySocPct: Number(p.batterySocPct),
      }));
      setParticipants(formattedParticipants);

      const balEntries = await Promise.all(
        formattedParticipants.map(async (p) => {
          const b = await token.balanceOf(p.wallet);
          return [p.wallet.toLowerCase(), Number(ethers.formatEther(b))];
        })
      );
      setTokenBalances(Object.fromEntries(balEntries));

      setBuyOrders(
        activeOrds[0]
          .map((o) => ({
            id: Number(o.id),
            trader: o.trader,
            initialWh: Number(o.initialWh),
            remainingWh: Number(o.remainingWh),
            pricePerKwh: Number(o.pricePerKwh),
            escrowVnd: Number(ethers.formatEther(o.escrowWei)),
          }))
          .sort((a, b) => b.pricePerKwh - a.pricePerKwh || a.id - b.id)
      );

      setSellOrders(
        activeOrds[1]
          .map((o) => ({
            id: Number(o.id),
            trader: o.trader,
            initialWh: Number(o.initialWh),
            remainingWh: Number(o.remainingWh),
            pricePerKwh: Number(o.pricePerKwh),
          }))
          .sort((a, b) => a.pricePerKwh - b.pricePerKwh || a.id - b.id)
      );

      setTrades(
        recentTr.map((t) => ({
          id: Number(t.id),
          auctionRound: Number(t.auctionRound),
          buyOrderId: Number(t.buyOrderId),
          sellOrderId: Number(t.sellOrderId),
          buyer: t.buyer,
          seller: t.seller,
          energyWh: Number(t.energyWh),
          clearingPricePerKwh: Number(t.clearingPricePerKwh),
          totalPaymentVnd: Number(ethers.formatEther(t.totalPaymentWei)),
          buyerSavedVnd: Number(t.buyerSavedVnd),
          sellerExtraVnd: Number(t.sellerExtraVnd),
          timestamp: Number(t.timestamp),
        }))
      );

      setChainOnline(true);
    } catch {
      setChainOnline(false);
    }
  }, [getReadProvider]);

  useEffect(() => {
    refreshChainData();
    const timer = setInterval(refreshChainData, 4000);
    return () => clearInterval(timer);
  }, [refreshChainData]);

  const connectMetaMask = async () => {
    try {
      if (!window.ethereum) {
        showNotice("Trình duyệt chưa cài đặt MetaMask. Đang giữ chế độ Ví mô phỏng Hardhat.", true);
        return;
      }
      const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
      if (accounts && accounts[0]) {
        setMetamaskAddress(accounts[0]);
        setWalletMode("metamask");
        showNotice(`Đã kết nối ví MetaMask ${shortAddr(accounts[0])}.`);
      }
    } catch (err) {
      showNotice(`Không thể kết nối MetaMask: ${err.message}`, true);
    }
  };

  const handleClaimFaucet = async () => {
    try {
      setBusy(true);
      const signer = await getActiveSigner();
      const token = new ethers.Contract(
        deploymentData.contracts.VNDEnergyToken.address,
        deploymentData.contracts.VNDEnergyToken.abi,
        signer
      );
      const tx = await token.claimFaucet(500000);
      await tx.wait();
      await refreshChainData();
      showNotice(`Đã cấp thêm 500.000 VNDT vào ví ${currentAccount.shortName}.`);
    } catch (err) {
      showNotice(`Lỗi nhận Faucet: ${err.shortMessage || err.message}`, true);
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateNextHour = async () => {
    try {
      setBusy(true);
      try {
        const res = await fetch("http://127.0.0.1:3001/api/simulate-hour", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ autoPlaceOrders: true }),
        });
        if (res.ok) {
          const data = await res.json();
          setSimulatedHour(data.simulation.hour);
          setInspectedHour(data.simulation.hour);
          await refreshChainData();
          showNotice(
            `Cổng IoT đã ghi nhận 8 công tơ khung ${data.simulation.slotLabel} và mở ${data.simulation.createdOrders} lệnh mới.`
          );
          return;
        }
      } catch {
        // Direct RPC fallback if port 3001 gateway is not started separately
      }

      if (!dataset) throw new Error("Chưa tải xong dữ liệu công tơ 24 giờ.");
      const nextH = (simulatedHour + 1) % 24;
      const slot = dataset.hourlySlots[nextH];
      const provider = getReadProvider();
      const adminWallet = new ethers.Wallet(deploymentData.accounts[0].privateKey, provider);
      const market = new ethers.Contract(
        deploymentData.contracts.P2PEnergyMarket.address,
        deploymentData.contracts.P2PEnergyMarket.abi,
        adminWallet
      );

      const wallets = slot.readings.map((r) => deploymentData.accounts[r.participantIndex].address);
      await (
        await market.batchRecordMeterReadings(
          wallets,
          nextH,
          slot.readings.map((r) => r.producedWh),
          slot.readings.map((r) => r.consumedWh),
          slot.readings.map((r) => r.batterySocPct),
          slot.readings.map((r) => r.voltageDeciV)
        )
      ).wait();

      let autoCreated = 0;
      for (const r of slot.readings) {
        const w = new ethers.Wallet(deploymentData.accounts[r.participantIndex].privateKey, provider);
        const mUser = market.connect(w);
        if (r.netWh >= 400) {
          const sellWh = Math.floor((r.netWh * 0.8) / 100) * 100;
          if (sellWh >= 200) {
            await (await mUser.placeSellOrder(sellWh, r.suggestedAskVnd)).wait();
            autoCreated++;
          }
        } else if (r.netWh <= -400) {
          const buyWh = Math.floor((Math.abs(r.netWh) * 0.75) / 100) * 100;
          if (buyWh >= 200) {
            await (await mUser.placeBuyOrder(buyWh, r.suggestedBidVnd)).wait();
            autoCreated++;
          }
        }
      }

      setSimulatedHour(nextH);
      setInspectedHour(nextH);
      await refreshChainData();
      showNotice(`Đã đồng bộ 8 công tơ khung ${slot.timeLabel} và khởi tạo ${autoCreated} lệnh giao dịch.`);
    } catch (err) {
      showNotice(`Lỗi mô phỏng chu kỳ IoT: ${err.shortMessage || err.message}`, true);
    } finally {
      setBusy(false);
    }
  };

  const handleExecuteAuction = async () => {
    try {
      setBusy(true);
      const signer = await getActiveSigner();
      const market = new ethers.Contract(
        deploymentData.contracts.P2PEnergyMarket.address,
        deploymentData.contracts.P2PEnergyMarket.abi,
        signer
      );
      const beforeTrades = summary.totalTrades;
      const tx = await market.executeDoubleAuction();
      const rc = await tx.wait();
      await refreshChainData();

      const afterMarket = new ethers.Contract(
        deploymentData.contracts.P2PEnergyMarket.address,
        deploymentData.contracts.P2PEnergyMarket.abi,
        getReadProvider()
      );
      const newSum = await afterMarket.getMarketSummary();
      const matchedNow = Number(newSum.totalTrades) - beforeTrades;

      showNotice(
        matchedNow > 0
          ? `Vòng đấu giá #${Number(newSum.auctionRounds)} khớp ${matchedNow} cặp lệnh tại giá cân bằng ${fmtVnd(
              Number(newSum.clearingPrice)
            )} đ/kWh (${Number(rc.gasUsed).toLocaleString("vi-VN")} gas).`
          : `Vòng đấu giá #${Number(newSum.auctionRounds)} hoàn tất: hiện chưa có cặp lệnh thỏa mãn P_mua ≥ P_bán.`
      );
    } catch (err) {
      showNotice(`Lỗi thực thi đấu giá kép: ${err.shortMessage || err.message}`, true);
    } finally {
      setBusy(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    try {
      setBusy(true);
      const wh = Math.round(parseFloat(orderKwh) * 1000);
      const price = Math.round(parseFloat(orderPrice));
      if (isNaN(wh) || wh < 100) throw new Error("Sản lượng tối thiểu là 0,10 kWh.");
      if (isNaN(price) || price < 1500 || price > 3400) {
        throw new Error("Đơn giá phải nằm trong dải 1.500 – 3.400 VNĐ/kWh.");
      }

      const signer = await getActiveSigner();
      const signerAddr = await signer.getAddress();
      const marketAddr = deploymentData.contracts.P2PEnergyMarket.address;
      const market = new ethers.Contract(
        marketAddr,
        deploymentData.contracts.P2PEnergyMarket.abi,
        signer
      );

      if (orderSide === "buy") {
        const token = new ethers.Contract(
          deploymentData.contracts.VNDEnergyToken.address,
          deploymentData.contracts.VNDEnergyToken.abi,
          signer
        );
        const requiredWei = BigInt(wh) * BigInt(price) * 1000000000000000n;
        const allowance = await token.allowance(signerAddr, marketAddr);
        if (allowance < requiredWei) {
          await (await token.approve(marketAddr, ethers.MaxUint256)).wait();
        }
        await (await market.placeBuyOrder(wh, price)).wait();
        showNotice(`Đã ký lệnh mua ${(wh / 1000).toFixed(2)} kWh ở mức trần ${fmtVnd(price)} đ/kWh.`);
      } else {
        await (await market.placeSellOrder(wh, price)).wait();
        showNotice(`Đã ký lệnh chào bán ${(wh / 1000).toFixed(2)} kWh ở mức giá ${fmtVnd(price)} đ/kWh.`);
      }
      await refreshChainData();
    } catch (err) {
      showNotice(`Không thể gửi lệnh: ${err.shortMessage || err.message}`, true);
    } finally {
      setBusy(false);
    }
  };

  const handleDirectBuy = async (sellOrd) => {
    try {
      setBusy(true);
      const signer = await getActiveSigner();
      const market = new ethers.Contract(
        deploymentData.contracts.P2PEnergyMarket.address,
        deploymentData.contracts.P2PEnergyMarket.abi,
        signer
      );
      await (await market.buyDirectlyFromOrder(sellOrd.id, sellOrd.remainingWh)).wait();
      await refreshChainData();
      showNotice(
        `Đã khớp trực tiếp ${fmtKwh(sellOrd.remainingWh)} kWh từ lệnh #${sellOrd.id} @ ${fmtVnd(
          sellOrd.pricePerKwh
        )} đ/kWh.`
      );
    } catch (err) {
      showNotice(`Lỗi khớp lệnh trực tiếp: ${err.shortMessage || err.message}`, true);
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      setBusy(true);
      const signer = await getActiveSigner();
      const market = new ethers.Contract(
        deploymentData.contracts.P2PEnergyMarket.address,
        deploymentData.contracts.P2PEnergyMarket.abi,
        signer
      );
      await (await market.cancelOrder(orderId)).wait();
      await refreshChainData();
      showNotice(`Đã hủy lệnh #${orderId} và hoàn trả toàn bộ tài sản khóa.`);
    } catch (err) {
      showNotice(`Không thể hủy lệnh: ${err.shortMessage || err.message}`, true);
    } finally {
      setBusy(false);
    }
  };

  const activeParticipant = useMemo(() => {
    return participants.find(
      (p) => p.wallet.toLowerCase() === currentAccount.address?.toLowerCase()
    );
  }, [participants, currentAccount]);

  const activeBalanceVndt = tokenBalances[currentAccount.address?.toLowerCase()] ?? 0;

  const totalVolumeVndt = useMemo(() => {
    try {
      return Number(ethers.formatEther(summary.volumeWei || "0"));
    } catch {
      return benchmark
        ? benchmark.economicComparison24h.doubleAuctionP2P.sellerRevenueVnd
        : 0;
    }
  }, [summary.volumeWei, benchmark]);

  const resolveName = (addr) => {
    if (!addr) return "";
    const acc = accountMap[addr.toLowerCase()];
    return acc ? acc.shortName : shortAddr(addr);
  };

  const hourlySeries = benchmark?.hourlyResults || dataset?.hourlySlots || [];
  const inspectedSlot = hourlySeries[inspectedHour] || hourlySeries[12] || null;

  const displayClearingPrice = chainOnline ? summary.clearingPrice : 2521;
  const displayTradedWh = chainOnline
    ? summary.tradedWh
    : (benchmark?.economicComparison24h.totalP2PTradedKwh || 156.5) * 1000;
  const displayWelfare = chainOnline
    ? summary.buyerSavingsVnd + summary.sellerGainVnd
    : (benchmark?.economicComparison24h.doubleAuctionP2P.buyerSavedVnd || 77378) +
      (benchmark?.economicComparison24h.doubleAuctionP2P.sellerExtraVnd || 114961);

  const maxOrderWh = useMemo(() => {
    const all = [...buyOrders, ...sellOrders].map((o) => o.remainingWh);
    return Math.max(2000, ...all);
  }, [buyOrders, sellOrders]);

  const bestBid = buyOrders[0]?.pricePerKwh || null;
  const bestAsk = sellOrders[0]?.pricePerKwh || null;

  return (
    <>
      {/* FIXED OPAQUE TOPBAR (system.md Nav) */}
      <header className="nav">
        <div className="wrap nav__inner">
          <a className="skip-link" href="#top">
            Chuyển tới nội dung chính
          </a>

          <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
            <a
              href="#top"
              className="brand-mark"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab("dispatch");
              }}
            >
              <GridBrandMark />
              <span>EPU SmartGrid</span>
            </a>

            <nav className="nav__links" aria-label="Điều hướng phân hệ">
              {[
                { id: "dispatch", label: "Trạm điều độ" },
                { id: "market", label: `Sổ lệnh (${buyOrders.length + sellOrders.length})` },
                { id: "ledger", label: "Sổ cái EVM" },
                { id: "benchmark", label: "Đối sánh EVN" },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="nav__tab"
                  aria-current={activeTab === t.id ? "page" : undefined}
                  onClick={() => setActiveTab(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="nav__controls">
            <label htmlFor="wallet-switcher" style={{ position: "absolute", left: "-9999px" }}>
              Chọn ví thành viên vi lưới điện
            </label>
            <select
              id="wallet-switcher"
              className="control-select"
              value={walletMode === "metamask" ? "metamask" : String(selectedAccountIdx)}
              onChange={(e) => {
                if (e.target.value === "metamask") {
                  connectMetaMask();
                } else {
                  setWalletMode("simulated");
                  setSelectedAccountIdx(Number(e.target.value));
                }
              }}
            >
              {(deploymentData.accounts || []).map((acc) => (
                <option key={acc.index} value={String(acc.index)}>
                  Ví #{acc.index} · {acc.shortName}
                </option>
              ))}
              <option value="metamask">Kết nối ví MetaMask…</option>
            </select>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={handleClaimFaucet}
              disabled={!chainOnline || busy}
            >
              Nhận 500k VNDT
            </button>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              aria-label="Chuyển đổi giao diện sáng hoặc tối"
              onClick={() => setGrade((g) => (g === "light" ? "evening" : "light"))}
            >
              {grade === "light" ? "Nền tối" : "Nền sáng"}
            </button>
          </div>
        </div>
      </header>

      {/* MOBILE / TABLET SUBNAV */}
      <div className="mobile-subnav">
        <div className="wrap">
          {[
            { id: "dispatch", label: "Trạm điều độ" },
            { id: "market", label: `Sổ lệnh (${buyOrders.length + sellOrders.length})` },
            { id: "ledger", label: "Sổ cái EVM" },
            { id: "benchmark", label: "Đối sánh EVN" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`btn btn--sm ${activeTab === t.id ? "btn--primary" : "btn--secondary"}`}
              onClick={() => setActiveTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <main id="top">
        {/* OFFLINE OR LIVE TOAST NOTICE */}
        {!chainOnline && (
          <div className="status-banner">
            <div className="wrap" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
              <span>
                Đang hiển thị dữ liệu thực nghiệm 24 giờ (chưa bật nút chuỗi khối cục bộ <code>127.0.0.1:8545</code>). Chạy <code>start-demo.bat</code> để ký giao dịch trực tiếp.
              </span>
              <button type="button" className="btn btn--secondary btn--sm" onClick={refreshChainData}>
                Kiểm tra lại kết nối
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className={`status-banner ${notice.isError ? "status-banner--error" : ""}`} role="status">
            <div className="wrap" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16 }}>
              <span>{notice.msg}</span>
              <button type="button" className="btn btn--secondary btn--sm" onClick={() => setNotice(null)}>
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* ======================== EDITORIAL SPLIT HERO + PULSING HUB DIAGRAM ======================== */}
        <section className="hero-band">
          <div className="wrap grid-12" style={{ alignItems: "stretch" }}>
            <div className="span-6" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <p className="notice-line num">
                  <span className={`live-dot ${chainOnline ? "" : "offline"}`} />
                  {chainOnline
                    ? `Mạng EVM #31337 · Khối #${blockNumber} · Chu kỳ ${String(simulatedHour).padStart(2, "0")}:00`
                    : `Vi lưới điện 8 công tơ · Dữ liệu chuẩn hóa 24 khung giờ`}
                </p>

                <h1 className="hero-h1">
                  Mua bán điện mặt trời trực tiếp trong vi lưới điện.{" "}
                  <span className="muted-runon">
                    Đấu giá kép định kỳ và quyết toán ký quỹ tự động trên EVM.
                  </span>
                </h1>

                <p className="hero-lead">
                  Kết nối dữ liệu đo đếm từ 8 công tơ điện thông minh với hợp đồng{" "}
                  <span className="mono">P2PEnergyMarket.sol</span>, tự động khớp nguồn điện dư tại chỗ
                  trong dải giá 1.698&nbsp;–&nbsp;2.927&nbsp;VNĐ/kWh mà không qua đơn vị trung gian.
                </p>
              </div>

              <div className="btn-row">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleExecuteAuction}
                  disabled={!chainOnline || busy}
                >
                  <span>Thực thi đấu giá kép</span>
                  <DrawnArrow />
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={handleSimulateNextHour}
                  disabled={!chainOnline || busy}
                >
                  <span>Mô phỏng chu kỳ +1 giờ</span>
                </button>
              </div>
            </div>

            {/* LIVE PULSING MICROGRID HUB & LANES DIAGRAM (taste-skill diagrams.md) */}
            <div className="span-6">
              <div className={`diagram-panel ${diagramPaused ? "dg-paused" : ""}`} data-visual="microgrid-lanes">
                <div className="diagram-panel__head">
                  <span className="num">
                    Luồng công suất &amp; thanh toán nguyên tử · Khung {String(simulatedHour).padStart(2, "0")}:00
                  </span>
                  <button
                    type="button"
                    className="loop-pause"
                    aria-label={diagramPaused ? "Tiếp tục chuyển động sơ đồ" : "Tạm dừng chuyển động sơ đồ"}
                    onClick={() => setDiagramPaused((p) => !p)}
                  >
                    {diagramPaused ? "▶" : "❚❚"}
                  </button>
                </div>

                <svg
                  viewBox="0 0 560 256"
                  role="img"
                  aria-label="Sơ đồ kết nối 4 nguồn điện mặt trời và pin lưu trữ qua hợp đồng thông minh tới 4 phụ tải tiêu thụ"
                  style={{ width: "100%", height: "auto", display: "block" }}
                >
                  {/* Left -> Core Orthogonal Wires */}
                  {[
                    "M 152 38 H 196 Q 206 38 206 48 V 116 Q 206 126 216 126 H 222",
                    "M 152 96 H 190 Q 200 96 200 106 V 120 Q 200 128 208 128 H 222",
                    "M 152 156 H 190 Q 200 156 200 146 V 136 Q 200 130 208 130 H 222",
                    "M 152 216 H 196 Q 206 216 206 206 V 138 Q 206 132 216 132 H 222",
                  ].map((d, idx) => (
                    <g key={`in-${idx}`}>
                      <path d={d} fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" />
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--pos-ink)"
                        strokeWidth="1.8"
                        className="dg-pulse"
                        style={{ animationDelay: `${idx * 0.35}s` }}
                      />
                    </g>
                  ))}

                  {/* Core -> Right Orthogonal Wires */}
                  {[
                    "M 338 126 H 346 Q 356 126 356 116 V 48 Q 356 38 366 38 H 408",
                    "M 338 128 H 352 Q 362 128 362 106 Q 362 96 372 96 H 408",
                    "M 338 130 H 352 Q 362 130 362 146 Q 362 156 372 156 H 408",
                    "M 338 132 H 346 Q 356 132 356 142 V 206 Q 356 216 366 216 H 408",
                  ].map((d, idx) => (
                    <g key={`out-${idx}`}>
                      <path d={d} fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.2" />
                      <path
                        d={d}
                        fill="none"
                        stroke="var(--pos-ink)"
                        strokeWidth="1.8"
                        className="dg-pulse"
                        style={{ animationDelay: `${0.8 + idx * 0.35}s` }}
                      />
                    </g>
                  ))}

                  {/* 4 Prosumer Source Nodes */}
                  {[
                    { y: 20, label: "Hộ Solar A", meta: "12 kWp" },
                    { y: 78, label: "Solar + BESS B", meta: "15 kWp · Pin" },
                    { y: 138, label: "Trường học C", meta: "20 kWp" },
                    { y: 198, label: "Solar + BESS D", meta: "8 kWp · Pin" },
                  ].map((n, i) => (
                    <g key={i} transform={`translate(8, ${n.y})`}>
                      <rect
                        width="144"
                        height="36"
                        rx="4"
                        fill="var(--bg)"
                        stroke="currentColor"
                        strokeOpacity="0.18"
                      />
                      <text x="11" y="15" fill="currentColor" fontSize="11" fontWeight="600">
                        {n.label}
                      </text>
                      <text x="11" y="29" fill="currentColor" opacity="0.62" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        {n.meta}
                      </text>
                    </g>
                  ))}

                  {/* Central Smart Contract Core Node */}
                  <g transform="translate(222, 88)">
                    <rect width="116" height="80" rx="6" fill="var(--inv-bg)" />
                    <rect x="10" y="10" width="96" height="20" rx="3" fill="#a1ffcb" />
                    <text
                      x="58"
                      y="24"
                      textAnchor="middle"
                      fill="#18231d"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      DOUBLE AUCTION
                    </text>
                    <text x="58" y="47" textAnchor="middle" fill="#f6f6f4" fontSize="11" fontWeight="600">
                      P_clear cân bằng
                    </text>
                    <text
                      x="58"
                      y="66"
                      textAnchor="middle"
                      fill="#a1ffcb"
                      fontSize="12.5"
                      fontWeight="600"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {fmtVnd(displayClearingPrice)} đ
                    </text>
                  </g>

                  {/* 4 Consumer Load Lanes */}
                  {[
                    { y: 20, label: "Xưởng cơ khí E", meta: "Phụ tải máy" },
                    { y: 78, label: "Cửa hàng 24/7 F", meta: "Thương mại" },
                    { y: 138, label: "Văn phòng IT G", meta: "Giờ hành chính" },
                    { y: 198, label: "Hộ dân + Sạc EV", meta: "Lưu trữ & EV" },
                  ].map((n, i) => (
                    <g key={i} transform={`translate(408, ${n.y})`}>
                      <rect
                        width="144"
                        height="36"
                        rx="4"
                        fill="var(--bg)"
                        stroke="currentColor"
                        strokeOpacity="0.18"
                      />
                      <text x="11" y="15" fill="currentColor" fontSize="11" fontWeight="600">
                        {n.label}
                      </text>
                      <text x="11" y="29" fill="currentColor" opacity="0.62" fontSize="10" fontFamily="JetBrains Mono, monospace">
                        {n.meta}
                      </text>
                    </g>
                  ))}
                </svg>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.8rem",
                    color: "var(--muted)",
                    paddingTop: 6,
                    borderTop: "1px solid var(--line)",
                  }}
                >
                  <span>Ký quỹ nguyên tử ERC-20 (sai số 0 wei)</span>
                  <span className="mono">
                    {buyOrders.length} lệnh mua · {sellOrders.length} lệnh bán mở
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ======================== 4-UP FLAT METRIC TILES (white-mint-tiles) ======================== */}
        <section className="tiles-section" aria-label="Chỉ số vận hành cốt lõi">
          <div className="wrap grid-12">
            {/* Tile 1: The ONE mint-flooded tile */}
            <div className="span-3 stat-tile stat-tile--mint">
              <div className="stat-tile__label">Giá thanh toán cân bằng (P_clear)</div>
              <div className="stat-tile__figure num">
                {fmtVnd(displayClearingPrice)} <span className="stat-tile__unit">đ/kWh</span>
              </div>
              <div className="stat-tile__foot num">
                Sàn FiT 1.698&nbsp;đ · Trần bán lẻ 2.927&nbsp;đ
              </div>
            </div>

            {/* Tile 2: Neutral surface */}
            <div className="span-3 stat-tile">
              <div className="stat-tile__label">Điện năng khớp nội khu</div>
              <div className="stat-tile__figure num">
                {fmtKwh(displayTradedWh)} <span className="stat-tile__unit">kWh</span>
              </div>
              <div className="stat-tile__foot num">
                {chainOnline
                  ? `${summary.totalTrades} giao dịch qua ${summary.auctionRounds} vòng đấu giá`
                  : "55,92% tổng cung–cầu 24 giờ (98,8% giờ trưa)"}
              </div>
            </div>

            {/* Tile 3: Neutral surface (Active Wallet) */}
            <div className="span-3 stat-tile">
              <div className="stat-tile__label">Ví đang chọn · {currentAccount.shortName}</div>
              <div className="stat-tile__figure num">
                {chainOnline ? fmtVnd(activeBalanceVndt) : "15.000.000"}{" "}
                <span className="stat-tile__unit">VNDT</span>
              </div>
              <div className="stat-tile__foot num">
                Điện dư công tơ: {fmtKwh(activeParticipant?.availableSurplusWh || 0)}&nbsp;kWh
              </div>
            </div>

            {/* Tile 4: Inverted Carbon Tile */}
            <div className="span-3 stat-tile stat-tile--carbon">
              <div className="stat-tile__label">Thặng dư phúc lợi cộng đồng</div>
              <div className="stat-tile__figure num">
                +{fmtVnd(displayWelfare)} <span className="stat-tile__unit">VNĐ</span>
              </div>
              <div className="stat-tile__foot num">
                Tổng thanh toán: {fmtVnd(totalVolumeVndt)}&nbsp;VNDT · Phí sàn 0%
              </div>
            </div>
          </div>
        </section>

        {/* ======================== TAB 1: TRẠM ĐIỀU ĐỘ & CÔNG TƠ IOT ======================== */}
        {activeTab === "dispatch" && (
          <section className="workspace-section">
            <div className="wrap">
              <div className="section-head">
                <div>
                  <h2 className="section-h2">
                    Biểu đồ phụ tải và công suất phát 24 khung giờ.{" "}
                    <span className="muted-runon">Chạm vào từng cột giờ để tra cứu chi tiết.</span>
                  </h2>
                </div>
                <div style={{ display: "flex", gap: 18, fontSize: "0.85rem", color: "var(--muted)" }}>
                  <span>■ Phát Solar + BESS</span>
                  <span style={{ opacity: 0.55 }}>■ Phụ tải tiêu thụ</span>
                  <span style={{ color: "var(--pos-ink)", fontWeight: 600 }}>■ Khớp P2P nội khu</span>
                </div>
              </div>

              {/* ARCHITECTURAL 24H BAR CANVAS */}
              <div className="app-frame" style={{ marginBottom: 40 }}>
                <div className="app-frame__bar num">
                  <span>
                    Khung giờ đang xem:{" "}
                    <strong>
                      {String(inspectedHour).padStart(2, "0")}:00 –{" "}
                      {String((inspectedHour + 1) % 24).padStart(2, "0")}:00
                    </strong>
                  </span>
                  {inspectedSlot && (
                    <span>
                      Phát: <strong>{inspectedSlot.totalProducedKwh} kWh</strong> · Tiêu thụ:{" "}
                      <strong>{inspectedSlot.totalConsumedKwh} kWh</strong>
                      {inspectedSlot.p2pTradedKwh !== undefined && (
                        <>
                          {" "}
                          · Khớp P2P: <strong>{inspectedSlot.p2pTradedKwh} kWh</strong>
                          {inspectedSlot.clearingPriceVnd > 0 &&
                            ` @ ${fmtVnd(inspectedSlot.clearingPriceVnd)} đ/kWh`}
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div style={{ padding: "24px 24px 16px" }}>
                  <svg
                    viewBox="0 0 980 228"
                    role="img"
                    aria-label="Biểu đồ 24 giờ thể hiện sản lượng điện mặt trời, phụ tải tiêu thụ và khối lượng giao dịch P2P"
                    style={{ width: "100%", height: "auto", display: "block" }}
                  >
                    {[0, 15, 30, 45].map((v) => {
                      const y = 192 - (v / 50) * 164;
                      return (
                        <g key={v}>
                          <line x1="46" y1={y} x2="968" y2={y} stroke="currentColor" strokeOpacity="0.09" />
                          <text
                            x="4"
                            y={y + 4}
                            fill="currentColor"
                            opacity="0.52"
                            fontSize="10.5"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {v}kWh
                          </text>
                        </g>
                      );
                    })}

                    {hourlySeries.map((h, idx) => {
                      const x = 60 + idx * 38;
                      const prod = h.totalProducedKwh || 0;
                      const cons = h.totalConsumedKwh || 0;
                      const p2p = h.p2pTradedKwh || 0;
                      const hp = Math.min(168, (prod / 50) * 164);
                      const hc = Math.min(168, (cons / 50) * 164);
                      const hm = Math.min(168, (p2p / 50) * 164);
                      const isSel = idx === inspectedHour;
                      return (
                        <g
                          key={idx}
                          style={{ cursor: "pointer" }}
                          onClick={() => setInspectedHour(idx)}
                        >
                          <rect
                            x={x - 9}
                            y="16"
                            width="32"
                            height="180"
                            rx="3"
                            fill="currentColor"
                            fillOpacity={isSel ? "0.06" : "0"}
                          />
                          <rect x={x - 6} y={192 - hp} width="7" height={hp} fill="currentColor" rx="1" />
                          <rect
                            x={x + 2}
                            y={192 - hc}
                            width="7"
                            height={hc}
                            fill="currentColor"
                            fillOpacity="0.32"
                            rx="1"
                          />
                          {hm > 0 && (
                            <rect
                              x={x + 10}
                              y={192 - hm}
                              width="7"
                              height={hm}
                              fill="var(--pos-ink)"
                              rx="1"
                            />
                          )}
                          <text
                            x={x + 6}
                            y="214"
                            textAnchor="middle"
                            fill="currentColor"
                            opacity={isSel ? "1" : "0.52"}
                            fontWeight={isSel ? "700" : "400"}
                            fontSize="10.5"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {String(idx).padStart(2, "0")}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* 8 IOT SMART METERS RULED LIST */}
              <div className="section-head">
                <h2 className="section-h2">
                  Danh sách 8 công tơ điện thông minh.{" "}
                  <span className="muted-runon">Nhấp vào một dòng để chuyển sang ví của hộ đó.</span>
                </h2>
              </div>

              <div className="app-frame">
                <div className="table-scroll">
                  <table className="ruled-table">
                    <thead>
                      <tr>
                        <th>Mã công tơ</th>
                        <th>Thành viên vi lưới điện</th>
                        <th>Cấu hình nguồn</th>
                        <th className="num-col">Tổng phát</th>
                        <th className="num-col">Tổng tiêu thụ</th>
                        <th className="num-col">Pin BESS</th>
                        <th className="num-col">Điện dư khả dụng</th>
                        <th className="num-col">Đã bán / Đã mua</th>
                        <th className="num-col">Số dư VNDT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(participants.length > 0
                        ? participants
                        : (dataset?.participants || []).map((dp) => ({
                            wallet: deploymentData.accounts[dp.index]?.address || "",
                            name: dp.name,
                            meterId: dp.meterId,
                            role: dp.role,
                            capacityWp: dp.capacityWp,
                            totalProducedWh: 0,
                            totalConsumedWh: 0,
                            availableSurplusWh: 0,
                            lockedSurplusWh: 0,
                            totalSoldWh: 0,
                            totalBoughtWh: 0,
                            batterySocPct: dp.bessCapacityWh > 0 ? 55 : 0,
                          }))
                      ).map((p) => {
                        const acc = accountMap[p.wallet.toLowerCase()];
                        const isSelected =
                          p.wallet.toLowerCase() === currentAccount.address?.toLowerCase();
                        const bal = tokenBalances[p.wallet.toLowerCase()] ?? 15000000;
                        return (
                          <tr
                            key={p.meterId}
                            className={`is-selectable ${isSelected ? "is-selected" : ""}`}
                            onClick={() => {
                              if (acc) {
                                setWalletMode("simulated");
                                setSelectedAccountIdx(acc.index);
                              }
                            }}
                          >
                            <td className="mono">{p.meterId}</td>
                            <td>
                              <div style={{ fontWeight: 600 }}>{p.name}</div>
                              <div className="mono" style={{ color: "var(--muted)", fontSize: "0.78rem" }}>
                                {shortAddr(p.wallet)} {isSelected ? "· Đang chọn" : ""}
                              </div>
                            </td>
                            <td style={{ color: "var(--muted)" }}>
                              {ROLE_LABELS[p.role]}
                              {p.capacityWp > 0 ? ` (${p.capacityWp / 1000}\u00A0kWp)` : ""}
                            </td>
                            <td className="num-col num">{fmtKwh(p.totalProducedWh)}&nbsp;kWh</td>
                            <td className="num-col num">{fmtKwh(p.totalConsumedWh)}&nbsp;kWh</td>
                            <td className="num-col num">
                              {p.role === 3 ? `${p.batterySocPct}%` : "—"}
                            </td>
                            <td className="num-col num" style={{ fontWeight: 600, color: "var(--pos-ink)" }}>
                              {fmtKwh(p.availableSurplusWh)}&nbsp;kWh
                              {p.lockedSurplusWh > 0 && (
                                <span style={{ fontWeight: 400, color: "var(--muted)", fontSize: "0.8rem" }}>
                                  {" "}
                                  (+{fmtKwh(p.lockedSurplusWh)} khóa)
                                </span>
                              )}
                            </td>
                            <td className="num-col num">
                              {fmtKwh(p.totalSoldWh)} / {fmtKwh(p.totalBoughtWh)}&nbsp;kWh
                            </td>
                            <td className="num-col mono">{fmtVnd(bal)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ======================== TAB 2: SỔ LỆNH P2P & ĐẤU GIÁ KÉP ======================== */}
        {activeTab === "market" && (
          <section className="workspace-section">
            <div className="wrap">
              <div className="section-head">
                <h2 className="section-h2">
                  Bàn giao dịch và sổ lệnh đấu giá kép.{" "}
                  <span className="muted-runon">
                    Khớp lệnh tự động tại mức giá trung bình cộng P_clear = (P_mua + P_bán) / 2.
                  </span>
                </h2>
              </div>

              <div className="app-frame grid-12" style={{ gap: 0 }}>
                {/* LEFT COLUMN: ORDER ENTRY TICKET */}
                <div
                  className="span-5 panel-pad"
                  style={{ borderRight: "1px solid var(--line)" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      paddingBottom: 16,
                      marginBottom: 20,
                      borderBottom: "1px solid var(--line)",
                      fontSize: "0.875rem",
                    }}
                  >
                    <div>
                      <div style={{ color: "var(--muted)" }}>Tài khoản ký lệnh</div>
                      <strong style={{ fontSize: "0.98rem" }}>{currentAccount.shortName}</strong>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ color: "var(--muted)" }}>Khả dụng</div>
                      <span className="mono">
                        {fmtVnd(activeBalanceVndt)} VNDT · {fmtKwh(activeParticipant?.availableSurplusWh || 0)} kWh
                      </span>
                    </div>
                  </div>

                  <div className="side-toggle" role="tablist" aria-label="Loại lệnh giao dịch">
                    <button
                      type="button"
                      className={orderSide === "buy" ? "is-active" : ""}
                      onClick={() => {
                        setOrderSide("buy");
                        setOrderPrice("2620");
                      }}
                    >
                      Đặt mua điện (Escrow)
                    </button>
                    <button
                      type="button"
                      className={orderSide === "sell" ? "is-active" : ""}
                      onClick={() => {
                        setOrderSide("sell");
                        setOrderPrice("2080");
                      }}
                    >
                      Chào bán điện dư
                    </button>
                  </div>

                  <form onSubmit={handlePlaceOrder}>
                    <div className="field">
                      <label htmlFor="input-kwh">Sản lượng điện giao dịch (kWh)</label>
                      <input
                        id="input-kwh"
                        type="number"
                        step="0.1"
                        min="0.1"
                        inputMode="decimal"
                        value={orderKwh}
                        onChange={(e) => setOrderKwh(e.target.value)}
                        required
                      />
                    </div>

                    <div className="field">
                      <label htmlFor="input-price">
                        {orderSide === "buy"
                          ? "Đơn giá đặt mua tối đa (VNĐ/kWh)"
                          : "Đơn giá chào bán tối thiểu (VNĐ/kWh)"}
                      </label>
                      <input
                        id="input-price"
                        type="number"
                        step="10"
                        min="1500"
                        max="3400"
                        inputMode="numeric"
                        value={orderPrice}
                        onChange={(e) => setOrderPrice(e.target.value)}
                        required
                      />
                    </div>

                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 20 }}>
                      {[1950, 2150, 2350, 2580, 2800].map((p) => (
                        <button
                          key={p}
                          type="button"
                          className="btn btn--secondary btn--sm num"
                          onClick={() => setOrderPrice(String(p))}
                        >
                          {fmtVnd(p)} đ
                        </button>
                      ))}
                    </div>

                    <div
                      style={{
                        padding: "14px 16px",
                        background: "var(--surface)",
                        borderRadius: "var(--r-sm)",
                        marginBottom: 20,
                        fontSize: "0.875rem",
                      }}
                    >
                      {orderSide === "buy" ? (
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Ký quỹ khóa vào hợp đồng:</span>
                          <strong className="mono">
                            {fmtVnd((parseFloat(orderKwh) || 0) * (parseFloat(orderPrice) || 0))} VNDT
                          </strong>
                        </div>
                      ) : (
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>Thu nhập tăng thêm so với FiT:</span>
                          <strong className="mono" style={{ color: "var(--pos-ink)" }}>
                            +
                            {fmtVnd(
                              Math.max(0, (parseFloat(orderPrice) || 0) - 1698) *
                                (parseFloat(orderKwh) || 0)
                            )}{" "}
                            VNĐ
                          </strong>
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="btn btn--primary"
                      style={{ width: "100%" }}
                      disabled={!chainOnline || busy || currentAccount.index === 0}
                    >
                      <span>
                        {currentAccount.index === 0
                          ? "Chọn ví thành viên #1–#8 để gửi lệnh"
                          : orderSide === "buy"
                          ? "Ký giao dịch đặt mua điện"
                          : "Ký giao dịch chào bán điện"}
                      </span>
                      <DrawnArrow />
                    </button>
                  </form>
                </div>

                {/* RIGHT COLUMN: DEPTH ORDER BOOK */}
                <div className="span-7" style={{ display: "flex", flexDirection: "column" }}>
                  <div
                    style={{
                      padding: "14px 18px",
                      borderBottom: "1px solid var(--line)",
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.8125rem",
                      color: "var(--muted)",
                    }}
                  >
                    <span>Sổ lệnh chào bán (Asks · Ưu tiên giá thấp)</span>
                    <span className="num">{sellOrders.length} lệnh mở</span>
                  </div>

                  <div>
                    {sellOrders.length === 0 ? (
                      <div style={{ padding: 24, color: "var(--muted)", fontSize: "0.9rem" }}>
                        Chưa có lệnh chào bán đang mở trên sổ lệnh.
                      </div>
                    ) : (
                      sellOrders.map((o) => {
                        const isMine =
                          o.trader.toLowerCase() === currentAccount.address?.toLowerCase();
                        const pct = Math.min(100, Math.round((o.remainingWh / maxOrderWh) * 100));
                        return (
                          <div className="ob-row" key={o.id}>
                            <div
                              className="ob-row__depth"
                              style={{ width: `${pct}%`, background: "var(--ask-wash)" }}
                            />
                            <span className="mono" style={{ color: "var(--muted)" }}>
                              #{o.id}
                            </span>
                            <span>{resolveName(o.trader)}</span>
                            <span className="num" style={{ textAlign: "right" }}>
                              {fmtKwh(o.remainingWh)}&nbsp;kWh
                            </span>
                            <span
                              className="mono"
                              style={{ textAlign: "right", fontWeight: 600, color: "var(--ask-ink)" }}
                            >
                              {fmtVnd(o.pricePerKwh)}&nbsp;đ
                            </span>
                            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                              {!isMine && currentAccount.index !== 0 && (
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => handleDirectBuy(o)}
                                  disabled={busy}
                                >
                                  Khớp ngay
                                </button>
                              )}
                              {(isMine || currentAccount.index === 0) && (
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => handleCancelOrder(o.id)}
                                  disabled={busy}
                                >
                                  Hủy
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* SPREAD & AUCTION TRIGGER BAR */}
                  <div className="spread-bar">
                    <div className="num">
                      {bestBid && bestAsk ? (
                        <>
                          Mua cao nhất <strong>{fmtVnd(bestBid)}&nbsp;đ</strong> · Bán thấp nhất{" "}
                          <strong>{fmtVnd(bestAsk)}&nbsp;đ</strong>{" "}
                          {bestBid >= bestAsk ? "→ Đủ điều kiện khớp đấu giá!" : "→ Chờ giao nhau"}
                        </>
                      ) : (
                        <span>Giá thanh toán gần nhất: {fmtVnd(displayClearingPrice)} đ/kWh</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={handleExecuteAuction}
                      disabled={!chainOnline || busy}
                    >
                      Chạy vòng đấu giá kép
                    </button>
                  </div>

                  <div
                    style={{
                      padding: "14px 18px",
                      borderBottom: "1px solid var(--line)",
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "0.8125rem",
                      color: "var(--muted)",
                    }}
                  >
                    <span>Sổ lệnh đặt mua (Bids · Ưu tiên giá cao)</span>
                    <span className="num">{buyOrders.length} lệnh mở</span>
                  </div>

                  <div>
                    {buyOrders.length === 0 ? (
                      <div style={{ padding: 24, color: "var(--muted)", fontSize: "0.9rem" }}>
                        Chưa có lệnh đặt mua đang mở trên sổ lệnh.
                      </div>
                    ) : (
                      buyOrders.map((o) => {
                        const canCancel =
                          o.trader.toLowerCase() === currentAccount.address?.toLowerCase() ||
                          currentAccount.index === 0;
                        const pct = Math.min(100, Math.round((o.remainingWh / maxOrderWh) * 100));
                        return (
                          <div className="ob-row" key={o.id}>
                            <div
                              className="ob-row__depth"
                              style={{ width: `${pct}%`, background: "var(--pos-wash)" }}
                            />
                            <span className="mono" style={{ color: "var(--muted)" }}>
                              #{o.id}
                            </span>
                            <span>{resolveName(o.trader)}</span>
                            <span className="num" style={{ textAlign: "right" }}>
                              {fmtKwh(o.remainingWh)}&nbsp;kWh
                            </span>
                            <span
                              className="mono"
                              style={{ textAlign: "right", fontWeight: 600, color: "var(--pos-ink)" }}
                            >
                              {fmtVnd(o.pricePerKwh)}&nbsp;đ
                            </span>
                            <div style={{ display: "flex", justifyContent: "flex-end" }}>
                              {canCancel && (
                                <button
                                  type="button"
                                  className="btn btn--secondary btn--sm"
                                  onClick={() => handleCancelOrder(o.id)}
                                  disabled={busy}
                                >
                                  Hủy
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ======================== TAB 3: SỔ CÁI BLOCKCHAIN EVM ======================== */}
        {activeTab === "ledger" && (
          <section className="workspace-section">
            <div className="wrap">
              <div className="section-head">
                <h2 className="section-h2">
                  Sổ cái giao dịch bất biến và định danh hợp đồng.{" "}
                  <span className="muted-runon">
                    Mọi khoản thanh toán và hoàn tiền chênh lệch giá được quyết toán nguyên tử.
                  </span>
                </h2>
              </div>

              <div className="grid-12" style={{ marginBottom: 32 }}>
                {[
                  {
                    label: "Hợp đồng thị trường P2PEnergyMarket.sol",
                    addr: deploymentData.contracts.P2PEnergyMarket.address,
                  },
                  {
                    label: "Hợp đồng Token thanh toán VNDEnergyToken (ERC-20)",
                    addr: deploymentData.contracts.VNDEnergyToken.address,
                  },
                  {
                    label: "Địa chỉ xác thực Cổng IoT Smart Meter Oracle",
                    addr: deploymentData.accounts[0]?.address,
                  },
                ].map((item, i) => (
                  <div key={i} className="span-4 stat-tile" style={{ minHeight: 112 }}>
                    <div className="stat-tile__label">{item.label}</div>
                    <div className="mono" style={{ marginTop: 12, wordBreak: "break-all" }}>
                      {item.addr}
                    </div>
                  </div>
                ))}
              </div>

              <div className="app-frame">
                <div className="table-scroll">
                  <table className="ruled-table">
                    <thead>
                      <tr>
                        <th>Mã giao dịch</th>
                        <th>Phiên khớp</th>
                        <th>Bên mua điện</th>
                        <th>Bên bán điện dư</th>
                        <th className="num-col">Sản lượng</th>
                        <th className="num-col">Giá cân bằng</th>
                        <th className="num-col">Thanh toán</th>
                        <th className="num-col">Mua tiết kiệm</th>
                        <th className="num-col">Bán tăng thu</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trades.length === 0 ? (
                        <tr>
                          <td colSpan={9} style={{ padding: 28, color: "var(--muted)" }}>
                            Khởi chạy chuỗi khối cục bộ để truy xuất danh sách giao dịch trực tiếp.
                          </td>
                        </tr>
                      ) : (
                        trades.map((t) => (
                          <tr key={t.id}>
                            <td className="mono">TX-{String(t.id).padStart(4, "0")}</td>
                            <td style={{ color: "var(--muted)" }}>
                              {t.auctionRound > 0 ? `Vòng đấu giá #${t.auctionRound}` : "Khớp trực tiếp"}
                            </td>
                            <td>{resolveName(t.buyer)}</td>
                            <td>{resolveName(t.seller)}</td>
                            <td className="num-col num" style={{ fontWeight: 600 }}>
                              {fmtKwh(t.energyWh)}&nbsp;kWh
                            </td>
                            <td className="num-col mono">{fmtVnd(t.clearingPricePerKwh)}&nbsp;đ</td>
                            <td className="num-col mono">{fmtVnd(t.totalPaymentVnd)}&nbsp;VNDT</td>
                            <td className="num-col num" style={{ color: "var(--pos-ink)" }}>
                              +{fmtVnd(t.buyerSavedVnd)}&nbsp;đ
                            </td>
                            <td className="num-col num" style={{ color: "var(--pos-ink)" }}>
                              +{fmtVnd(t.sellerExtraVnd)}&nbsp;đ
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ======================== TAB 4: ĐỐI SÁNH THỰC NGHIỆM EVN ======================== */}
        {activeTab === "benchmark" && benchmark && (
          <section className="workspace-section">
            <div className="wrap">
              <div className="section-head">
                <h2 className="section-h2">
                  Kết quả thực nghiệm 24 giờ và khả năng mở rộng.{" "}
                  <span className="muted-runon">
                    Đối sánh trực tiếp với biểu giá tham chiếu truyền thống trên EVM.
                  </span>
                </h2>
              </div>

              <div className="grid-12" style={{ marginBottom: 32 }}>
                <div className="span-6 app-frame">
                  <div className="app-frame__bar">
                    <strong>Hiệu quả kinh tế toàn vi lưới (Chu kỳ 24 giờ)</strong>
                  </div>
                  <div className="table-scroll">
                    <table className="ruled-table">
                      <thead>
                        <tr>
                          <th>Mô hình vận hành</th>
                          <th className="num-col">Chi phí người mua</th>
                          <th className="num-col">Doanh thu Solar dư</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>Mô hình tập trung truyền thống (EVN tham chiếu)</td>
                          <td className="num-col mono">
                            {fmtVnd(benchmark.economicComparison24h.traditional.buyerCostVnd)}&nbsp;đ
                          </td>
                          <td className="num-col mono">
                            {fmtVnd(benchmark.economicComparison24h.traditional.sellerRevenueVnd)}&nbsp;đ
                          </td>
                        </tr>
                        <tr>
                          <td>Giao dịch P2P đặt giá cố định (2.310 đ/kWh)</td>
                          <td className="num-col mono">
                            {fmtVnd(benchmark.economicComparison24h.fixedPriceP2P.buyerCostVnd)}&nbsp;đ
                          </td>
                          <td className="num-col mono">
                            {fmtVnd(benchmark.economicComparison24h.fixedPriceP2P.sellerRevenueVnd)}&nbsp;đ
                          </td>
                        </tr>
                        <tr className="is-selected">
                          <td>
                            <strong>P2P Blockchain Đấu giá kép (Đề xuất)</strong>
                          </td>
                          <td className="num-col mono" style={{ color: "var(--pos-ink)", fontWeight: 600 }}>
                            {fmtVnd(benchmark.economicComparison24h.doubleAuctionP2P.buyerCostVnd)}&nbsp;đ (-
                            {benchmark.economicComparison24h.doubleAuctionP2P.buyerSavingPct}%)
                          </td>
                          <td className="num-col mono" style={{ color: "var(--pos-ink)", fontWeight: 600 }}>
                            {fmtVnd(benchmark.economicComparison24h.doubleAuctionP2P.sellerRevenueVnd)}&nbsp;đ (+
                            {benchmark.economicComparison24h.doubleAuctionP2P.sellerUpliftPct}%)
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="span-6 app-frame">
                  <div className="app-frame__bar">
                    <strong>Chi phí Gas thực tế và quy đổi phí mạng Layer-2</strong>
                  </div>
                  <div className="table-scroll">
                    <table className="ruled-table">
                      <thead>
                        <tr>
                          <th>Hàm hợp đồng thông minh</th>
                          <th className="num-col">Gas tiêu thụ</th>
                          <th className="num-col">Polygon PoS / L2</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="mono">batchRecordMeterReadings (1 công tơ)</td>
                          <td className="num-col mono">{fmtVnd(benchmark.gasMetrics.batchPerMeterAvg)}</td>
                          <td className="num-col num">~ 25 – 102&nbsp;VNĐ</td>
                        </tr>
                        <tr>
                          <td className="mono">placeSellOrder()</td>
                          <td className="num-col mono">{fmtVnd(benchmark.gasMetrics.placeSellOrderAvg)}</td>
                          <td className="num-col num">~ 43 – 177&nbsp;VNĐ</td>
                        </tr>
                        <tr>
                          <td className="mono">placeBuyOrder() (Escrow ERC-20)</td>
                          <td className="num-col mono">{fmtVnd(benchmark.gasMetrics.placeBuyOrderAvg)}</td>
                          <td className="num-col num">~ 45 – 185&nbsp;VNĐ</td>
                        </tr>
                        <tr>
                          <td className="mono">cancelOrder()</td>
                          <td className="num-col mono">{fmtVnd(benchmark.gasMetrics.cancelOrder)}</td>
                          <td className="num-col num">~ 10 – 40&nbsp;VNĐ</td>
                        </tr>
                        <tr>
                          <td className="mono">executeDoubleAuction() (cả vòng)</td>
                          <td className="num-col mono">{fmtVnd(benchmark.gasMetrics.executeDoubleAuctionAvg)}</td>
                          <td className="num-col num">~ 115 – 460&nbsp;VNĐ</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="app-frame">
                <div className="app-frame__bar">
                  <strong>Thực nghiệm khả năng mở rộng quy mô sổ lệnh (N = 4 → 40 lệnh đồng thời)</strong>
                </div>
                <div className="table-scroll">
                  <table className="ruled-table">
                    <thead>
                      <tr>
                        <th>Quy mô sổ lệnh (N)</th>
                        <th className="num-col">Số cặp khớp</th>
                        <th className="num-col">Tổng Gas vòng đấu giá</th>
                        <th className="num-col">Gas / cặp khớp</th>
                        <th className="num-col">Độ trễ khớp lệnh</th>
                        <th className="num-col">Thông lượng hiệu dụng</th>
                      </tr>
                    </thead>
                    <tbody>
                      {benchmark.scalabilityResults.map((s, idx) => (
                        <tr key={idx}>
                          <td>{s.totalOrders} lệnh mở</td>
                          <td className="num-col num">{s.matchedPairs} cặp</td>
                          <td className="num-col mono">{fmtVnd(s.auctionGasUsed)}</td>
                          <td className="num-col mono">{fmtVnd(s.gasPerMatchedPair)}</td>
                          <td className="num-col mono">{s.matchLatencyMs}&nbsp;ms</td>
                          <td className="num-col mono" style={{ color: "var(--pos-ink)", fontWeight: 600 }}>
                            {s.effectiveTps}&nbsp;tx/s
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ARCHITECTURAL DARK CLOSING FOOTER (system.md footer--dark) */}
      <footer className="closing">
        <div className="wrap">
          <div className="grid-12">
            <div className="span-6">
              <div className="footer-wordmark">EPU SmartGrid P2P</div>
              <p style={{ color: "var(--inv-muted)", maxWidth: "46ch", fontSize: "0.95rem" }}>
                Hệ thống giao dịch năng lượng ngang hàng phi tập trung trên nền tảng chuỗi khối tích
                hợp công tơ điện thông minh IoT.
              </p>
            </div>
            <div className="span-3 footer-col">
              <h3>Hợp đồng thông minh</h3>
              <ul>
                <li className="mono">P2PEnergyMarket.sol</li>
                <li className="mono">VNDEnergyToken.sol (ERC-20)</li>
                <li>Solidity 0.8.24 · Hardhat EVM</li>
              </ul>
            </div>
            <div className="span-3 footer-col">
              <h3>Đơn vị nghiên cứu</h3>
              <ul>
                <li>Khoa Công nghệ thông tin</li>
                <li>Trường Đại học Điện lực</li>
                <li>Hoàng Quốc Việt, Cầu Giấy, Hà Nội</li>
              </ul>
            </div>
          </div>

          <div className="footer-legal">
            <span>© 2026 Nhóm Nghiên cứu Khoa học Sinh viên · Khoa CNTT – EPU</span>
            <span>Thiết kế giao diện chuẩn hóa theo hệ thống design-taste-frontend (tasteskill 2.5)</span>
          </div>
        </div>
      </footer>
    </>
  );
}
