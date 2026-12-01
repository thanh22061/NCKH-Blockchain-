# Hệ thống Giao dịch Năng lượng Ngang hàng (P2P Energy Trading) trên Nền tảng Blockchain

Đề tài Nghiên cứu Khoa học Sinh viên — **Trường Đại học Điện lực (EPU)**

Hệ thống thực nghiệm hoàn chỉnh cho phép các hộ gia đình có điện mặt trời mái nhà / hệ thống lưu trữ BESS (**Prosumer**) và các hộ tiêu dùng / doanh nghiệp nhỏ (**Consumer**) trong một vi lưới điện cộng đồng mua bán điện trực tiếp, tự động khớp lệnh qua **Hợp đồng thông minh Đấu giá kép (Double Auction)** và thanh toán tức thì bằng token năng lượng **ERC-20 (`VNDT`)** tích hợp dữ liệu thời gian thực từ **Công tơ điện thông minh IoT (Smart Meter Oracle)**.

---

## 1. Cấu trúc Dự án (`f:\NCKH`)

```text
f:\NCKH\
├── blockchain/                     # Tầng Blockchain & Smart Contracts (Hardhat + Solidity 0.8.24)
│   ├── contracts/
│   │   ├── VNDEnergyToken.sol      # Token thanh toán năng lượng ERC-20 (VNDT, neo 1:1 VNĐ + Faucet)
│   │   └── P2PEnergyMarket.sol     # Sàn P2P: Quản lý thành viên, IoT Oracle, Escrow, Double Auction
│   ├── scripts/
│   │   ├── deploy_and_seed.js      # Triển khai Smart Contracts & nạp dữ liệu mẫu 8 công tơ IoT
│   │   └── benchmark.js            # Kịch bản thực nghiệm 24h, đo Gas, độ trễ, TPS & so sánh EVN
│   └── test/
│       └── P2PEnergyMarket.test.js # Bộ kiểm thử đơn vị (Unit Tests) cho toàn bộ nghiệp vụ Smart Contract
├── iot-simulator/                  # Tầng Thu thập & Truyền thông IoT Smart Meter Gateway (Port 3001)
│   └── server.js                   # Mô phỏng 8 công tơ điện thông minh theo chu kỳ 24 khung giờ
├── frontend/                       # Giao diện Người dùng Web DApp (React 18 + Vite + Ethers.js v6)
│   └── src/App.jsx                 # Hỗ trợ sẵn 9 Ví Mô phỏng chạy ngay & Kết nối Ví MetaMask thật
├── data/                           # Bộ dữ liệu vi lưới điện Việt Nam & Kết quả thực nghiệm
│   ├── microgrid_dataset_vn.json   # Dữ liệu 8 thành viên x 24 khung giờ (192 bản ghi công tơ)
│   ├── microgrid_dataset_vn.csv    # Bản xuất CSV phục vụ kiểm tra & thống kê
│   └── benchmark_results.json      # Số liệu đo thực nghiệm Gas, TPS, Chi phí & Lợi ích kinh tế
├── docs/                           # Báo cáo NCKH đầy đủ & Đề cương chuẩn hóa (.docx & .md)
│   ├── Bao_Cao_Tong_Ket_NCKH_P2P_Energy_Blockchain.docx
│   ├── Bao_Cao_Tong_Ket_NCKH_P2P_Energy_Blockchain.md
│   ├── De_Cuong_Thuyet_Minh_NCKH_Chuan_Hoa.docx
│   ├── De_Cuong_Thuyet_Minh_NCKH_Chuan_Hoa.md
│   └── figures/                    # 5 sơ đồ kiến trúc & biểu đồ thực nghiệm 300 DPI
└── start-demo.bat                  # File khởi chạy tự động 1-click toàn bộ hệ thống trên Windows
```

---

## 2. Hướng dẫn Chạy Demo Bảo vệ Đề tài (Nhanh nhất — 1 Click)

### Cách 1: Khởi chạy tự động bằng `start-demo.bat`
Nhấp đúp vào file **`start-demo.bat`** tại thư mục `f:\NCKH`. Kịch bản sẽ tự động:
1. Bật mạng **Ethereum Local Node (Hardhat)** tại `http://127.0.0.1:8545` (`Chain ID: 31337`).
2. Biên dịch, triển khai `VNDEnergyToken` + `P2PEnergyMarket` và nạp dữ liệu 8 công tơ thông minh.
3. Bật cổng **IoT Smart Meter Gateway** tại `http://127.0.0.1:3001`.
4. Bật giao diện **Web DApp** và tự động mở trình duyệt tại `http://127.0.0.1:5173`.

### Cách 2: Chạy thủ công từng cửa sổ Terminal
```bash
# Terminal 1: Khởi động chuỗi khối cục bộ
npm run chain

# Terminal 2: Triển khai Smart Contracts & dữ liệu mẫu
npm run deploy

# Terminal 3: Khởi động cổng mô phỏng IoT Smart Meter
npm run iot

# Terminal 4: Khởi động giao diện Web DApp
npm run web
```

---

## 3. Kịch bản Trình diễn Demo trước Hội đồng NCKH (3–5 phút)

1. **Tab 1 — Giám sát Vi lưới điện & IoT Smart Meter:**
   - Quan sát trạng thái thời gian thực của 8 thành viên (4 Prosumer có Solar/BESS và 4 Consumer hộ dân/xưởng cơ khí/văn phòng).
   - Nhấn nút **"Mô phỏng Chu kỳ IoT kế tiếp (+1 giờ)"**: Hệ thống IoT Oracle ký giao dịch `batchRecordMeterReadings` ghi sản lượng phát/tiêu thụ mới lên chuỗi khối và tự động tạo lệnh chào mua/bán.
2. **Tab 2 — Đặt lệnh Mua/Bán & Chạy Đấu giá kép (Double Auction):**
   - Chọn tài khoản bất kỳ ở góc trên bên phải (ví dụ *Ví #1: Hộ Solar A* để đặt lệnh **Bán điện dư**, hoặc *Ví #5: Xưởng Cơ khí E* để đặt lệnh **Mua điện** kèm khóa ký quỹ `VNDT`).
   - Nhấn **"Thực thi Khớp lệnh Đấu giá kép ngay (`executeDoubleAuction`)"**: Smart Contract tự động ghép các cặp lệnh thỏa mãn `P_mua >= P_bán` tại mức giá cân bằng `P_clear = (P_mua + P_bán)/2`, chuyển tiền tức thì cho người bán và **hoàn trả phần tiền ký quỹ tiết kiệm được** về ví người mua!
   - Hoặc nhấn **"Mua khớp ngay"** trên một lệnh bán cụ thể để kiểm chứng khớp lệnh trực tiếp P2P.
3. **Tab 3 — Sổ cái Blockchain:**
   - Đối chiếu địa chỉ Smart Contract và danh sách các giao dịch bất biến kèm số tiền tiết kiệm được của từng giao dịch so với biểu giá truyền thống.
4. **Tab 4 — Kết quả Thực nghiệm & So sánh EVN:**
   - Trình bày số liệu thực nghiệm 24 giờ, bảng chi phí Gas trên Ethereum L1 / BSC / Arbitrum L2 / Polygon PoS và khả năng mở rộng thông lượng (TPS).

---

## 4. Chạy Kiểm thử Đơn vị (Unit Tests) & Thực nghiệm Lại

```bash
npm run compile     # Biên dịch hợp đồng thông minh Solidity 0.8.24
npm run test        # Chạy 5 kịch bản Unit Test kiểm chứng Smart Contract
npm run benchmark   # Chạy lại thực nghiệm 24h & đo khả năng mở rộng (N = 4 -> 40 lệnh)
```
