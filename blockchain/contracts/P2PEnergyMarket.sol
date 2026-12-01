// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title P2PEnergyMarket
 * @notice Hợp đồng thông minh giao dịch năng lượng ngang hàng (P2P Energy Trading) tích hợp:
 *         1. Quản lý thành viên vi lưới điện (Prosumer / Consumer) & Công tơ điện thông minh (IoT Smart Meter)
 *         2. Ghi nhận sản lượng phát/tiêu thụ thời gian thực (Wh) từ Oracle công tơ điện thông minh
 *         3. Sổ lệnh phi tập trung (Order Book) kèm cơ chế Ký quỹ tự động (Token Escrow)
 *         4. Thuật toán khớp lệnh Đấu giá kép (Periodic Double Auction) & Khớp lệnh trực tiếp (Direct Match)
 *         5. Đối chiếu hiệu quả kinh tế so với biểu giá điện truyền thống (EVN FiT & EVN bậc thang bán lẻ)
 */
contract P2PEnergyMarket is ReentrancyGuard, Ownable {
    // 1 kWh = 1000 Wh; 1 VNDT = 1e18 wei => 1 Wh * 1 VNĐ/kWh = 1e15 wei (không sai số làm tròn)
    uint256 public constant WEI_PER_WH_VND = 1e15;

    enum Role {
        None,
        Consumer,
        Prosumer,
        SolarPlusBESS
    }

    enum OrderSide {
        Buy,
        Sell
    }

    enum OrderStatus {
        Open,
        PartiallyFilled,
        Filled,
        Cancelled
    }

    struct Participant {
        address wallet;
        string name;
        string meterId;
        Role role;
        uint256 capacityWp;          // Công suất lắp đặt (Watt-peak), VD: 10000 = 10 kWp
        uint256 totalProducedWh;     // Tổng điện năng sản xuất tích lũy (Wh)
        uint256 totalConsumedWh;     // Tổng điện năng tiêu thụ tích lũy (Wh)
        uint256 availableSurplusWh;  // Điện dư khả dụng có thể đăng bán (Wh)
        uint256 lockedSurplusWh;     // Điện dư đang treo trên lệnh bán mở (Wh)
        uint256 totalSoldWh;         // Tổng điện đã bán thành công trên P2P (Wh)
        uint256 totalBoughtWh;       // Tổng điện đã mua thành công trên P2P (Wh)
        uint256 batterySocPct;       // Dung lượng pin lưu trữ BESS (%)
        uint256 lastMeterUpdate;     // Thời điểm cập nhật công tơ gần nhất
        bool registered;
    }

    struct MeterReading {
        uint256 slotIndex;
        uint256 producedWh;
        uint256 consumedWh;
        uint256 batterySocPct;
        uint256 voltageDeciV;        // Điện áp * 10 (VD: 2205 = 220.5V)
        uint256 timestamp;
    }

    struct EnergyOrder {
        uint256 id;
        address trader;
        OrderSide side;
        uint256 initialWh;
        uint256 remainingWh;
        uint256 pricePerKwh;         // Đơn giá đặt (VNĐ/kWh)
        uint256 escrowWei;           // Số dư VNDT đang khóa ký quỹ (đối với lệnh Mua)
        OrderStatus status;
        uint256 createdAt;
    }

    struct TradeRecord {
        uint256 id;
        uint256 auctionRound;
        uint256 buyOrderId;
        uint256 sellOrderId;
        address buyer;
        address seller;
        uint256 energyWh;
        uint256 clearingPricePerKwh; // Giá khớp (VNĐ/kWh)
        uint256 totalPaymentWei;     // Tổng thanh toán (wei VNDT)
        uint256 buyerSavedVnd;       // Số tiền người mua tiết kiệm so với giá bán lẻ tham chiếu EVN
        uint256 sellerExtraVnd;      // Doanh thu tăng thêm của người bán so với giá mua dư tham chiếu
        uint256 timestamp;
    }

    IERC20 public immutable paymentToken;
    address public meterOracle;

    // Tham số biên độ giá thị trường vi lưới điện (VNĐ/kWh)
    uint256 public minPricePerKwh = 1500;       // Giá sàn thị trường (VNĐ/kWh)
    uint256 public maxPricePerKwh = 3400;       // Giá trần thị trường (VNĐ/kWh)
    uint256 public evnFitRefPrice = 1698;       // Giá tham chiếu bán điện mặt trời dư lên lưới (VNĐ/kWh)
    uint256 public evnRetailRefPrice = 2927;    // Giá bán lẻ điện sinh hoạt bậc cao / kinh doanh tham chiếu (VNĐ/kWh)

    // Thống kê toàn thị trường
    uint256 public nextOrderId = 1;
    uint256 public nextTradeId = 1;
    uint256 public currentAuctionRound = 0;
    uint256 public lastClearingPrice = 0;
    uint256 public totalEnergyTradedWh = 0;
    uint256 public totalVolumeWei = 0;
    uint256 public totalBuyerSavingsVnd = 0;
    uint256 public totalSellerGainVnd = 0;

    address[] public participantList;
    mapping(address => Participant) public participants;
    mapping(address => MeterReading[]) private meterHistory;

    mapping(uint256 => EnergyOrder) public orders;
    uint256[] public activeBuyOrderIds;
    uint256[] public activeSellOrderIds;

    TradeRecord[] public trades;

    event ParticipantRegistered(address indexed wallet, string name, string meterId, Role role, uint256 capacityWp);
    event MeterReadingRecorded(
        address indexed participant,
        uint256 slotIndex,
        uint256 producedWh,
        uint256 consumedWh,
        uint256 netSurplusAddedWh,
        uint256 batterySocPct
    );
    event OrderPlaced(
        uint256 indexed orderId,
        address indexed trader,
        OrderSide side,
        uint256 energyWh,
        uint256 pricePerKwh,
        uint256 escrowWei
    );
    event OrderCancelled(uint256 indexed orderId, address indexed trader, uint256 refundedWhOrWei);
    event TradeExecuted(
        uint256 indexed tradeId,
        uint256 indexed auctionRound,
        uint256 buyOrderId,
        uint256 sellOrderId,
        address indexed buyer,
        address seller,
        uint256 energyWh,
        uint256 clearingPricePerKwh,
        uint256 totalPaymentWei
    );
    event AuctionRoundCompleted(
        uint256 indexed roundId,
        uint256 matchedTradesCount,
        uint256 matchedEnergyWh,
        uint256 avgClearingPricePerKwh
    );

    modifier onlyOracleOrOwner() {
        require(msg.sender == meterOracle || msg.sender == owner(), "Caller is not authorized IoT Oracle");
        _;
    }

    modifier onlyRegistered() {
        require(participants[msg.sender].registered, "Participant not registered in microgrid");
        _;
    }

    constructor(address tokenAddress, address initialOracle) Ownable(msg.sender) {
        require(tokenAddress != address(0), "Invalid token address");
        paymentToken = IERC20(tokenAddress);
        meterOracle = initialOracle == address(0) ? msg.sender : initialOracle;
    }

    function setMeterOracle(address newOracle) external onlyOwner {
        require(newOracle != address(0), "Invalid oracle");
        meterOracle = newOracle;
    }

    function updateTariffBenchmarks(
        uint256 _minPrice,
        uint256 _maxPrice,
        uint256 _evnFitRef,
        uint256 _evnRetailRef
    ) external onlyOwner {
        require(_minPrice > 0 && _minPrice < _maxPrice, "Invalid price bounds");
        minPricePerKwh = _minPrice;
        maxPricePerKwh = _maxPrice;
        evnFitRefPrice = _evnFitRef;
        evnRetailRefPrice = _evnRetailRef;
    }

    /**
     * @notice Đăng ký hộ gia đình / doanh nghiệp vào vi lưới điện
     */
    function registerParticipant(
        address wallet,
        string calldata name,
        string calldata meterId,
        Role role,
        uint256 capacityWp
    ) public {
        address target = (msg.sender == owner() || msg.sender == meterOracle) ? wallet : msg.sender;
        require(target != address(0), "Invalid participant wallet");
        require(!participants[target].registered, "Already registered");
        require(role != Role.None, "Invalid role");

        participants[target] = Participant({
            wallet: target,
            name: name,
            meterId: meterId,
            role: role,
            capacityWp: capacityWp,
            totalProducedWh: 0,
            totalConsumedWh: 0,
            availableSurplusWh: 0,
            lockedSurplusWh: 0,
            totalSoldWh: 0,
            totalBoughtWh: 0,
            batterySocPct: role == Role.SolarPlusBESS ? 50 : 0,
            lastMeterUpdate: block.timestamp,
            registered: true
        });
        participantList.push(target);

        emit ParticipantRegistered(target, name, meterId, role, capacityWp);
    }

    /**
     * @notice Ghi nhận chỉ số công tơ điện thông minh (IoT Smart Meter) cho 1 thành viên
     */
    function recordMeterReading(
        address wallet,
        uint256 slotIndex,
        uint256 producedWh,
        uint256 consumedWh,
        uint256 batterySocPct,
        uint256 voltageDeciV
    ) public onlyOracleOrOwner {
        Participant storage p = participants[wallet];
        require(p.registered, "Participant not registered");

        p.totalProducedWh += producedWh;
        p.totalConsumedWh += consumedWh;
        p.batterySocPct = batterySocPct;
        p.lastMeterUpdate = block.timestamp;

        uint256 netSurplusWh = 0;
        if (producedWh > consumedWh) {
            netSurplusWh = producedWh - consumedWh;
            p.availableSurplusWh += netSurplusWh;
        }

        meterHistory[wallet].push(
            MeterReading({
                slotIndex: slotIndex,
                producedWh: producedWh,
                consumedWh: consumedWh,
                batterySocPct: batterySocPct,
                voltageDeciV: voltageDeciV,
                timestamp: block.timestamp
            })
        );

        emit MeterReadingRecorded(wallet, slotIndex, producedWh, consumedWh, netSurplusWh, batterySocPct);
    }

    /**
     * @notice Ghi nhận đồng loạt dữ liệu IoT Smart Meter của toàn bộ vi lưới điện trong 1 chu kỳ đo
     */
    function batchRecordMeterReadings(
        address[] calldata wallets,
        uint256 slotIndex,
        uint256[] calldata producedWhList,
        uint256[] calldata consumedWhList,
        uint256[] calldata socList,
        uint256[] calldata voltageList
    ) external onlyOracleOrOwner {
        uint256 len = wallets.length;
        require(
            len == producedWhList.length &&
            len == consumedWhList.length &&
            len == socList.length &&
            len == voltageList.length,
            "Array length mismatch"
        );
        for (uint256 i = 0; i < len; i++) {
            recordMeterReading(
                wallets[i],
                slotIndex,
                producedWhList[i],
                consumedWhList[i],
                socList[i],
                voltageList[i]
            );
        }
    }

    /**
     * @notice Đặt lệnh Bán điện dư (Sell Order) - khóa sản lượng điện dư khả dụng từ công tơ thông minh
     */
    function placeSellOrder(uint256 energyWh, uint256 pricePerKwh) external nonReentrant onlyRegistered returns (uint256) {
        require(energyWh >= 100, "Minimum order is 100 Wh (0.1 kWh)");
        require(pricePerKwh >= minPricePerKwh && pricePerKwh <= maxPricePerKwh, "Price outside market bounds");

        Participant storage p = participants[msg.sender];
        require(p.availableSurplusWh >= energyWh, "Insufficient smart-meter surplus energy");

        p.availableSurplusWh -= energyWh;
        p.lockedSurplusWh += energyWh;

        uint256 orderId = nextOrderId++;
        orders[orderId] = EnergyOrder({
            id: orderId,
            trader: msg.sender,
            side: OrderSide.Sell,
            initialWh: energyWh,
            remainingWh: energyWh,
            pricePerKwh: pricePerKwh,
            escrowWei: 0,
            status: OrderStatus.Open,
            createdAt: block.timestamp
        });
        activeSellOrderIds.push(orderId);

        emit OrderPlaced(orderId, msg.sender, OrderSide.Sell, energyWh, pricePerKwh, 0);
        return orderId;
    }

    /**
     * @notice Đặt lệnh Mua điện (Buy Order) - tự động khóa ký quỹ VNDT vào Smart Contract Escrow
     */
    function placeBuyOrder(uint256 energyWh, uint256 maxPriceBidPerKwh) external nonReentrant onlyRegistered returns (uint256) {
        require(energyWh >= 100, "Minimum order is 100 Wh (0.1 kWh)");
        require(
            maxPriceBidPerKwh >= minPricePerKwh && maxPriceBidPerKwh <= maxPricePerKwh,
            "Price outside market bounds"
        );

        uint256 requiredEscrowWei = energyWh * maxPriceBidPerKwh * WEI_PER_WH_VND;
        require(
            paymentToken.transferFrom(msg.sender, address(this), requiredEscrowWei),
            "Escrow token transfer failed"
        );

        uint256 orderId = nextOrderId++;
        orders[orderId] = EnergyOrder({
            id: orderId,
            trader: msg.sender,
            side: OrderSide.Buy,
            initialWh: energyWh,
            remainingWh: energyWh,
            pricePerKwh: maxPriceBidPerKwh,
            escrowWei: requiredEscrowWei,
            status: OrderStatus.Open,
            createdAt: block.timestamp
        });
        activeBuyOrderIds.push(orderId);

        emit OrderPlaced(orderId, msg.sender, OrderSide.Buy, energyWh, maxPriceBidPerKwh, requiredEscrowWei);
        return orderId;
    }

    /**
     * @notice Hủy lệnh đang mở và hoàn trả ngay sản lượng điện dư hoặc tiền ký quỹ VNDT
     */
    function cancelOrder(uint256 orderId) external nonReentrant {
        EnergyOrder storage order = orders[orderId];
        require(order.id != 0, "Order not found");
        require(order.trader == msg.sender || msg.sender == owner(), "Not order owner");
        require(
            order.status == OrderStatus.Open || order.status == OrderStatus.PartiallyFilled,
            "Order not active"
        );

        uint256 remWh = order.remainingWh;
        order.remainingWh = 0;
        order.status = OrderStatus.Cancelled;

        if (order.side == OrderSide.Sell) {
            Participant storage seller = participants[order.trader];
            seller.lockedSurplusWh -= remWh;
            seller.availableSurplusWh += remWh;
            _pruneInactiveOrders();
            emit OrderCancelled(orderId, order.trader, remWh);
        } else {
            uint256 refundWei = order.escrowWei;
            order.escrowWei = 0;
            _pruneInactiveOrders();
            require(paymentToken.transfer(order.trader, refundWei), "Escrow refund failed");
            emit OrderCancelled(orderId, order.trader, refundWei);
        }
    }

    /**
     * @notice Thực thi vòng khớp lệnh Đấu giá kép (Double Auction):
     *         - Sắp xếp Lệnh Mua giảm dần theo giá đặt mua (ưu tiên thời gian đến trước nếu bằng giá)
     *         - Sắp xếp Lệnh Bán tăng dần theo giá chào bán (ưu tiên thời gian đến trước nếu bằng giá)
     *         - Khớp các cặp khả thi (P_bid >= P_ask) tại mức giá cân bằng P_clear = (P_bid + P_ask) / 2
     *         - Thanh toán tức thì cho người bán và hoàn tiền chênh lệch giá (Price Improvement) cho người mua
     */
    function executeDoubleAuction() external nonReentrant returns (uint256 matchedCount, uint256 matchedWhTotal) {
        _pruneInactiveOrders();
        uint256 buyLen = activeBuyOrderIds.length;
        uint256 sellLen = activeSellOrderIds.length;

        currentAuctionRound++;
        if (buyLen == 0 || sellLen == 0) {
            emit AuctionRoundCompleted(currentAuctionRound, 0, 0, lastClearingPrice);
            return (0, 0);
        }

        // Sắp xếp activeBuyOrderIds theo giá giảm dần (Insertion Sort tối ưu cho sổ lệnh vi lưới điện)
        for (uint256 i = 1; i < buyLen; i++) {
            uint256 keyId = activeBuyOrderIds[i];
            uint256 keyPrice = orders[keyId].pricePerKwh;
            uint256 j = i;
            while (
                j > 0 &&
                (orders[activeBuyOrderIds[j - 1]].pricePerKwh < keyPrice ||
                    (orders[activeBuyOrderIds[j - 1]].pricePerKwh == keyPrice && activeBuyOrderIds[j - 1] > keyId))
            ) {
                activeBuyOrderIds[j] = activeBuyOrderIds[j - 1];
                j--;
            }
            activeBuyOrderIds[j] = keyId;
        }

        // Sắp xếp activeSellOrderIds theo giá tăng dần
        for (uint256 i = 1; i < sellLen; i++) {
            uint256 keyId = activeSellOrderIds[i];
            uint256 keyPrice = orders[keyId].pricePerKwh;
            uint256 j = i;
            while (
                j > 0 &&
                (orders[activeSellOrderIds[j - 1]].pricePerKwh > keyPrice ||
                    (orders[activeSellOrderIds[j - 1]].pricePerKwh == keyPrice && activeSellOrderIds[j - 1] > keyId))
            ) {
                activeSellOrderIds[j] = activeSellOrderIds[j - 1];
                j--;
            }
            activeSellOrderIds[j] = keyId;
        }

        uint256 bIdx = 0;
        uint256 sIdx = 0;
        uint256 weightedPriceNumerator = 0;

        while (bIdx < buyLen && sIdx < sellLen) {
            EnergyOrder storage buyOrd = orders[activeBuyOrderIds[bIdx]];
            EnergyOrder storage sellOrd = orders[activeSellOrderIds[sIdx]];

            // Điều kiện dừng của Đấu giá kép khi đường Cầu cắt đường Cung (P_bid < P_ask)
            if (buyOrd.pricePerKwh < sellOrd.pricePerKwh) {
                break;
            }

            // Tránh tự khớp lệnh của chính mình; nếu trùng ví thì thử tìm lệnh bán kế tiếp
            if (buyOrd.trader == sellOrd.trader) {
                sIdx++;
                continue;
            }

            uint256 tradeWh = buyOrd.remainingWh < sellOrd.remainingWh ? buyOrd.remainingWh : sellOrd.remainingWh;
            uint256 clearingPrice = (buyOrd.pricePerKwh + sellOrd.pricePerKwh) / 2;

            _settleTrade(buyOrd, sellOrd, tradeWh, clearingPrice, currentAuctionRound);

            matchedCount++;
            matchedWhTotal += tradeWh;
            weightedPriceNumerator += tradeWh * clearingPrice;

            if (buyOrd.remainingWh == 0) {
                bIdx++;
            }
            if (sellOrd.remainingWh == 0) {
                sIdx++;
            }
        }

        _pruneInactiveOrders();

        uint256 avgClearingPrice = matchedWhTotal > 0 ? (weightedPriceNumerator / matchedWhTotal) : lastClearingPrice;
        if (matchedWhTotal > 0) {
            lastClearingPrice = avgClearingPrice;
        }

        emit AuctionRoundCompleted(currentAuctionRound, matchedCount, matchedWhTotal, avgClearingPrice);
    }

    /**
     * @notice Khớp trực tiếp vào một lệnh Bán đang mở trên sổ lệnh (Instant Buy / Direct P2P Match)
     */
    function buyDirectlyFromOrder(uint256 sellOrderId, uint256 energyWh) external nonReentrant onlyRegistered returns (uint256) {
        EnergyOrder storage sellOrd = orders[sellOrderId];
        require(sellOrd.id != 0 && sellOrd.side == OrderSide.Sell, "Invalid sell order");
        require(
            sellOrd.status == OrderStatus.Open || sellOrd.status == OrderStatus.PartiallyFilled,
            "Sell order not active"
        );
        require(sellOrd.trader != msg.sender, "Cannot buy own order");
        require(energyWh >= 100 && energyWh <= sellOrd.remainingWh, "Invalid energy amount");

        uint256 price = sellOrd.pricePerKwh;
        uint256 paymentWei = energyWh * price * WEI_PER_WH_VND;
        require(paymentToken.transferFrom(msg.sender, address(this), paymentWei), "Token payment failed");

        // Tạo bản ghi lệnh mua đối ứng để truy vết đầy đủ trên sổ cái
        uint256 buyOrderId = nextOrderId++;
        orders[buyOrderId] = EnergyOrder({
            id: buyOrderId,
            trader: msg.sender,
            side: OrderSide.Buy,
            initialWh: energyWh,
            remainingWh: energyWh,
            pricePerKwh: price,
            escrowWei: paymentWei,
            status: OrderStatus.Open,
            createdAt: block.timestamp
        });

        uint256 tradeId = _settleTrade(orders[buyOrderId], sellOrd, energyWh, price, currentAuctionRound);
        _pruneInactiveOrders();
        lastClearingPrice = price;
        return tradeId;
    }

    function _settleTrade(
        EnergyOrder storage buyOrd,
        EnergyOrder storage sellOrd,
        uint256 tradeWh,
        uint256 clearingPrice,
        uint256 roundId
    ) internal returns (uint256) {
        uint256 paymentWei = tradeWh * clearingPrice * WEI_PER_WH_VND;
        uint256 lockedForSliceWei = tradeWh * buyOrd.pricePerKwh * WEI_PER_WH_VND;
        uint256 refundWei = lockedForSliceWei - paymentWei;

        // Cập nhật trạng thái lệnh Mua & Bán
        buyOrd.remainingWh -= tradeWh;
        buyOrd.escrowWei -= lockedForSliceWei;
        buyOrd.status = buyOrd.remainingWh == 0 ? OrderStatus.Filled : OrderStatus.PartiallyFilled;

        sellOrd.remainingWh -= tradeWh;
        sellOrd.status = sellOrd.remainingWh == 0 ? OrderStatus.Filled : OrderStatus.PartiallyFilled;

        // Cập nhật số liệu thành viên vi lưới điện
        Participant storage seller = participants[sellOrd.trader];
        Participant storage buyer = participants[buyOrd.trader];
        seller.lockedSurplusWh -= tradeWh;
        seller.totalSoldWh += tradeWh;
        buyer.totalBoughtWh += tradeWh;

        // Tính toán lợi ích kinh tế (VNĐ) so với mô hình truyền thống
        uint256 buyerSaved = clearingPrice < evnRetailRefPrice
            ? (tradeWh * (evnRetailRefPrice - clearingPrice)) / 1000
            : 0;
        uint256 sellerExtra = clearingPrice > evnFitRefPrice
            ? (tradeWh * (clearingPrice - evnFitRefPrice)) / 1000
            : 0;

        totalEnergyTradedWh += tradeWh;
        totalVolumeWei += paymentWei;
        totalBuyerSavingsVnd += buyerSaved;
        totalSellerGainVnd += sellerExtra;

        // Chuyển tiền thanh toán cho người bán và hoàn phần tiết kiệm ký quỹ cho người mua
        require(paymentToken.transfer(sellOrd.trader, paymentWei), "Seller payout failed");
        if (refundWei > 0) {
            require(paymentToken.transfer(buyOrd.trader, refundWei), "Buyer refund failed");
        }

        uint256 tradeId = nextTradeId++;
        trades.push(
            TradeRecord({
                id: tradeId,
                auctionRound: roundId,
                buyOrderId: buyOrd.id,
                sellOrderId: sellOrd.id,
                buyer: buyOrd.trader,
                seller: sellOrd.trader,
                energyWh: tradeWh,
                clearingPricePerKwh: clearingPrice,
                totalPaymentWei: paymentWei,
                buyerSavedVnd: buyerSaved,
                sellerExtraVnd: sellerExtra,
                timestamp: block.timestamp
            })
        );

        emit TradeExecuted(
            tradeId,
            roundId,
            buyOrd.id,
            sellOrd.id,
            buyOrd.trader,
            sellOrd.trader,
            tradeWh,
            clearingPrice,
            paymentWei
        );

        return tradeId;
    }

    function _pruneInactiveOrders() internal {
        uint256 bWrite = 0;
        for (uint256 i = 0; i < activeBuyOrderIds.length; i++) {
            uint256 id = activeBuyOrderIds[i];
            OrderStatus st = orders[id].status;
            if (st == OrderStatus.Open || st == OrderStatus.PartiallyFilled) {
                activeBuyOrderIds[bWrite++] = id;
            }
        }
        while (activeBuyOrderIds.length > bWrite) {
            activeBuyOrderIds.pop();
        }

        uint256 sWrite = 0;
        for (uint256 i = 0; i < activeSellOrderIds.length; i++) {
            uint256 id = activeSellOrderIds[i];
            OrderStatus st = orders[id].status;
            if (st == OrderStatus.Open || st == OrderStatus.PartiallyFilled) {
                activeSellOrderIds[sWrite++] = id;
            }
        }
        while (activeSellOrderIds.length > sWrite) {
            activeSellOrderIds.pop();
        }
    }

    // ======================== VIEW FUNCTIONS CHO WEB DAPP & ANALYTICS ========================

    function getParticipantsCount() external view returns (uint256) {
        return participantList.length;
    }

    function getAllParticipants() external view returns (Participant[] memory) {
        uint256 len = participantList.length;
        Participant[] memory list = new Participant[](len);
        for (uint256 i = 0; i < len; i++) {
            list[i] = participants[participantList[i]];
        }
        return list;
    }

    function getActiveOrders() external view returns (EnergyOrder[] memory buyOrders, EnergyOrder[] memory sellOrders) {
        uint256 bCount = 0;
        for (uint256 i = 0; i < activeBuyOrderIds.length; i++) {
            OrderStatus st = orders[activeBuyOrderIds[i]].status;
            if (st == OrderStatus.Open || st == OrderStatus.PartiallyFilled) bCount++;
        }
        buyOrders = new EnergyOrder[](bCount);
        uint256 bIdx = 0;
        for (uint256 i = 0; i < activeBuyOrderIds.length; i++) {
            EnergyOrder memory ord = orders[activeBuyOrderIds[i]];
            if (ord.status == OrderStatus.Open || ord.status == OrderStatus.PartiallyFilled) {
                buyOrders[bIdx++] = ord;
            }
        }

        uint256 sCount = 0;
        for (uint256 i = 0; i < activeSellOrderIds.length; i++) {
            OrderStatus st = orders[activeSellOrderIds[i]].status;
            if (st == OrderStatus.Open || st == OrderStatus.PartiallyFilled) sCount++;
        }
        sellOrders = new EnergyOrder[](sCount);
        uint256 sIdx = 0;
        for (uint256 i = 0; i < activeSellOrderIds.length; i++) {
            EnergyOrder memory ord = orders[activeSellOrderIds[i]];
            if (ord.status == OrderStatus.Open || ord.status == OrderStatus.PartiallyFilled) {
                sellOrders[sIdx++] = ord;
            }
        }
    }

    function getRecentTrades(uint256 limit) external view returns (TradeRecord[] memory) {
        uint256 total = trades.length;
        uint256 count = limit > total ? total : limit;
        TradeRecord[] memory result = new TradeRecord[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = trades[total - 1 - i];
        }
        return result;
    }

    function getMeterReadings(address wallet, uint256 limit) external view returns (MeterReading[] memory) {
        MeterReading[] storage hist = meterHistory[wallet];
        uint256 total = hist.length;
        uint256 count = limit > total ? total : limit;
        MeterReading[] memory result = new MeterReading[](count);
        for (uint256 i = 0; i < count; i++) {
            result[i] = hist[total - 1 - i];
        }
        return result;
    }

    function getMarketSummary()
        external
        view
        returns (
            uint256 participantCount,
            uint256 activeBuys,
            uint256 activeSells,
            uint256 totalTrades,
            uint256 auctionRounds,
            uint256 clearingPrice,
            uint256 tradedWh,
            uint256 volumeWei,
            uint256 buyerSavingsVnd,
            uint256 sellerGainVnd
        )
    {
        return (
            participantList.length,
            activeBuyOrderIds.length,
            activeSellOrderIds.length,
            trades.length,
            currentAuctionRound,
            lastClearingPrice,
            totalEnergyTradedWh,
            totalVolumeWei,
            totalBuyerSavingsVnd,
            totalSellerGainVnd
        );
    }
}
