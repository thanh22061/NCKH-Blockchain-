const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Hệ thống Giao dịch Năng lượng P2P trên Blockchain (P2PEnergyMarket)", function () {
  let token, market;
  let owner, oracle, prosumerA, prosumerB, consumerC, consumerD;

  beforeEach(async function () {
    [owner, oracle, prosumerA, prosumerB, consumerC, consumerD] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("VNDEnergyToken");
    token = await Token.deploy(100_000_000); // 100 triệu VNDT
    await token.waitForDeployment();

    const Market = await ethers.getContractFactory("P2PEnergyMarket");
    market = await Market.deploy(await token.getAddress(), oracle.address);
    await market.waitForDeployment();

    // Cấp phát VNDT cho các hộ tiêu thụ để giao dịch
    const initialAllowance = ethers.parseEther("5000000"); // 5,000,000 VNDT
    for (const acc of [prosumerA, prosumerB, consumerC, consumerD]) {
      await token.mint(acc.address, initialAllowance);
      await token.connect(acc).approve(await market.getAddress(), ethers.MaxUint256);
    }

    // Đăng ký 4 thành viên trong vi lưới điện
    await market.registerParticipant(prosumerA.address, "Ho Solar Mai Nha A (12kWp)", "SM-HN-001", 2, 12000);
    await market.registerParticipant(prosumerB.address, "Ho Solar + BESS B (15kWp)", "SM-HN-002", 3, 15000);
    await market.registerParticipant(consumerC.address, "Xuong Co Khi Nho C", "SM-HN-003", 1, 0);
    await market.registerParticipant(consumerD.address, "Cua Hang Tien Loi D", "SM-HN-004", 1, 0);
  });

  it("1. Ghi nhận chính xác dữ liệu IoT Smart Meter và cộng dồn điện dư khả dụng", async function () {
    // Prosumer A phát 8500 Wh, tiêu thụ 2500 Wh => dư 6000 Wh (6.0 kWh)
    await market.connect(oracle).recordMeterReading(prosumerA.address, 11, 8500, 2500, 0, 2210);
    const pA = await market.participants(prosumerA.address);
    expect(pA.totalProducedWh).to.equal(8500n);
    expect(pA.totalConsumedWh).to.equal(2500n);
    expect(pA.availableSurplusWh).to.equal(6000n);
  });

  it("2. Khóa sản lượng khi đặt lệnh Bán & khóa ký quỹ VNDT chính xác khi đặt lệnh Mua", async function () {
    await market.connect(oracle).recordMeterReading(prosumerA.address, 11, 10000, 2000, 0, 2205); // dư 8000 Wh
    await market.connect(prosumerA).placeSellOrder(5000, 2100); // Bán 5 kWh giá 2100 VNĐ/kWh

    const pA = await market.participants(prosumerA.address);
    expect(pA.availableSurplusWh).to.equal(3000n);
    expect(pA.lockedSurplusWh).to.equal(5000n);

    const balBefore = await token.balanceOf(consumerC.address);
    await market.connect(consumerC).placeBuyOrder(4000, 2600); // Mua 4 kWh giá tối đa 2600 VNĐ/kWh => ký quỹ 10,400 VNDT
    const balAfter = await token.balanceOf(consumerC.address);
    expect(balBefore - balAfter).to.equal(ethers.parseEther("10400"));
  });

  it("3. Khớp lệnh Đấu giá kép (Double Auction) tối ưu phúc lợi xã hội và hoàn tiền chênh lệch giá", async function () {
    // Cập nhật chỉ số công tơ IoT
    await market.connect(oracle).batchRecordMeterReadings(
      [prosumerA.address, prosumerB.address],
      12,
      [9000, 12000],
      [2000, 3000],
      [0, 82],
      [2210, 2208]
    ); // A dư 7000 Wh, B dư 9000 Wh

    // Prosumer A chào bán 5 kWh giá 2000 VNĐ/kWh; Prosumer B chào bán 6 kWh giá 2200 VNĐ/kWh
    await market.connect(prosumerA).placeSellOrder(5000, 2000);
    await market.connect(prosumerB).placeSellOrder(6000, 2200);

    // Consumer C đặt mua 7 kWh giá trần 2700 VNĐ/kWh; Consumer D đặt mua 3 kWh giá trần 2500 VNĐ/kWh
    const balSellerABefore = await token.balanceOf(prosumerA.address);
    const balBuyerCBefore = await token.balanceOf(consumerC.address);

    await market.connect(consumerC).placeBuyOrder(7000, 2700); // Ký quỹ 7 * 2700 = 18,900 VNDT
    await market.connect(consumerD).placeBuyOrder(3000, 2500); // Ký quỹ 3 * 2500 = 7,500 VNDT

    // Chạy Đấu giá kép:
    // Cặp 1: C (7000 Wh @ 2700) khớp A (5000 Wh @ 2000) => 5000 Wh @ P_clear = (2700+2000)/2 = 2350 VNĐ/kWh (11,750 VNDT)
    // Cặp 2: C còn 2000 Wh @ 2700 khớp B (6000 Wh @ 2200) => 2000 Wh @ P_clear = (2700+2200)/2 = 2450 VNĐ/kWh (4,900 VNDT)
    // Cặp 3: D (3000 Wh @ 2500) khớp B còn 4000 Wh @ 2200 => 3000 Wh @ P_clear = (2500+2200)/2 = 2350 VNĐ/kWh (7,050 VNDT)
    // Tổng khớp = 10,000 Wh (10 kWh); B còn dư lệnh bán mở 1000 Wh!
    const tx = await market.executeDoubleAuction();
    await tx.wait();

    const summary = await market.getMarketSummary();
    expect(summary.totalTrades).to.equal(3n);
    expect(summary.tradedWh).to.equal(10000n);
    expect(summary.activeBuys).to.equal(0n);
    expect(summary.activeSells).to.equal(1n);

    // Kiểm tra quyết toán chính xác cho Seller A: nhận đúng 11,750 VNDT
    const balSellerAAfter = await token.balanceOf(prosumerA.address);
    expect(balSellerAAfter - balSellerABefore).to.equal(ethers.parseEther("11750"));

    // Kiểm tra chi phí thực tế của Buyer C: chỉ tốn 11,750 + 4,900 = 16,650 VNDT (được hoàn tự động 2,250 VNDT từ ký quỹ 18,900!)
    const balBuyerCAfter = await token.balanceOf(consumerC.address);
    expect(balBuyerCBefore - balBuyerCAfter).to.equal(ethers.parseEther("16650"));
  });

  it("4. Hỗ trợ hủy lệnh mở và hoàn trả 100% ký quỹ / sản lượng điện", async function () {
    await market.connect(oracle).recordMeterReading(prosumerA.address, 13, 6000, 1000, 0, 2200);
    const sellIdTx = await market.connect(prosumerA).placeSellOrder(4000, 2150);
    await sellIdTx.wait();

    const balBefore = await token.balanceOf(consumerD.address);
    await market.connect(consumerD).placeBuyOrder(2000, 2600);

    await market.connect(prosumerA).cancelOrder(1);
    await market.connect(consumerD).cancelOrder(2);

    const pA = await market.participants(prosumerA.address);
    expect(pA.availableSurplusWh).to.equal(5000n);
    expect(pA.lockedSurplusWh).to.equal(0n);

    const balAfter = await token.balanceOf(consumerD.address);
    expect(balAfter).to.equal(balBefore);
  });

  it("5. Hỗ trợ mua trực tiếp (Direct P2P Match) trên sổ lệnh", async function () {
    await market.connect(oracle).recordMeterReading(prosumerB.address, 14, 10000, 2000, 75, 2212);
    await market.connect(prosumerB).placeSellOrder(5000, 2100);

    const balSellerBefore = await token.balanceOf(prosumerB.address);
    await market.connect(consumerC).buyDirectlyFromOrder(1, 3000); // Mua ngay 3 kWh giá 2100 = 6,300 VNDT

    const balSellerAfter = await token.balanceOf(prosumerB.address);
    expect(balSellerAfter - balSellerBefore).to.equal(ethers.parseEther("6300"));

    const ord = await market.orders(1);
    expect(ord.remainingWh).to.equal(2000n);
  });
});
