# BÁO CÁO RÀ SOÁT KỸ THUẬT DỰ ÁN: CÔNG NGHỆ ĐÃ DÙNG, KẾT QUẢ ĐẠT ĐƯỢC & LỘ TRÌNH CẢI THIỆN

**Dự án:** Hệ thống Giao dịch Năng lượng Ngang hàng (P2P Energy Trading) trên Nền tảng Blockchain (`EPU SmartGrid P2P`)  
**Đơn vị:** Khoa Công nghệ thông tin – Trường Đại học Điện lực (EPU)  
**Ngày lập báo cáo:** 26/11/2026

---

## 1. DỰ ÁN ĐÃ DÙNG NHỮNG GÌ? (TỔNG HỢP CÔNG NGHỆ, KIẾN TRÚC & CÔNG CỤ)

Hệ thống được xây dựng theo kiến trúc **Monorepo đa không gian làm việc (`npm workspaces`)** kết hợp Python phục vụ mô phỏng dữ liệu và xuất bản báo cáo khoa học. Chi tiết từng tầng công nghệ như sau:

### 1.1. Tầng Chuỗi khối & Hợp đồng thông minh (`blockchain/`)
| Thành phần | Công nghệ / Thư viện sử dụng | Vai trò cụ thể trong dự án |
| :--- | :--- | :--- |
| **Ngôn ngữ Smart Contract** | **Solidity `0.8.24`** (`viaIR: true`, `optimizer: 200 runs`) | Lập trình toàn bộ logic token thanh toán, quản lý công tơ, sổ lệnh ký quỹ và thuật toán đấu giá kép trên máy ảo EVM. |
| **Môi trường phát triển & Chuỗi khối** | **Hardhat `2.22.18`** + trình biên dịch `solc` nội bộ | Khởi chạy mạng Ethereum cục bộ (`Chain ID: 31337`, cổng `8545`), biên dịch 100% offline không phụ thuộc mạng ngoài. |
| **Thư viện bảo mật chuẩn** | **OpenZeppelin Contracts `5.1.0`** | Kế thừa chuẩn `ERC20` (token năng lượng), `Ownable` (phân quyền quản trị/Oracle) và `ReentrancyGuard` (chống tấn công tái nhập khi rút/hoàn tiền ký quỹ). |
| **Thư viện giao tiếp chuỗi khối** | **Ethers.js `v6.13.4`** | Ký số giao dịch ECDSA, triển khai hợp đồng, đọc trạng thái gộp và lắng nghe sự kiện trên chuỗi. |
| **Kiểm thử tự động** | **Mocha `10.8` + Chai `4.5`** | Kiểm thử đơn vị (*Unit Testing*) các kịch bản biên về số dư công tơ, khóa ký quỹ, khớp lệnh một phần và hoàn tiền. |
| **Thiết kế số học chính xác** | Quy chuẩn nguyên tử `1 Wh × 1 VNĐ/kWh = 10^15 wei` | Loại bỏ hoàn toàn phép chia có dư trên EVM, đảm bảo quyết toán và hoàn ký quỹ chính xác tuyệt đối tới từng `wei`. |

### 1.2. Tầng Mô phỏng Hạ tầng Công tơ Điện thông minh IoT (`iot-simulator/` & `data/`)
| Thành phần | Công nghệ / Phương pháp | Vai trò cụ thể trong dự án |
| :--- | :--- | :--- |
| **Cổng IoT Smart Meter Gateway** | **Node.js `v24` + Express `4.21` + CORS** | Vận hành tại cổng `3001`, đóng vai trò trạm thu thập dữ liệu đo đếm và *Blockchain Oracle* ký số đẩy chỉ số công tơ của 8 hộ lên hợp đồng thông minh. |
| **Tối ưu gom lô dữ liệu (Batching)** | Hàm `batchRecordMeterReadings()` | Gom toàn bộ chỉ số sản xuất, tiêu thụ, điện áp và % pin BESS của 8 công tơ vào 1 giao dịch duy nhất theo từng chu kỳ giờ. |
| **Bộ sinh dữ liệu Vi lưới điện** | **Python `3.14`** (`generate_dataset.py`) | Mô phỏng bức xạ mặt trời theo hàm sin mũ kết hợp nhiễu mây tự nhiên, đặc tính sạc/xả pin BESS chiều tối và đường cong phụ tải Việt Nam (sinh ra 192 bản ghi JSON & CSV). |

### 1.3. Tầng Giao diện Người dùng Web DApp (`frontend/` & `.agents/skills/taste-skill/`)
| Thành phần | Công nghệ / Hệ thống thiết kế | Vai trò cụ thể trong dự án |
| :--- | :--- | :--- |
| **Framework Frontend** | **React `18.3` + Vite `6.0`** | Ứng dụng trang đơn tốc độ cao (đóng gói chỉ `175` modules trong `~2 giây`), tự động đồng bộ trạng thái chuỗi khối mỗi 4 giây. |
| **Cơ chế Đa chế độ Ví (Dual-Wallet)** | **Local HD Wallet Signer** + **MetaMask (`EIP-1193`)** | Cho phép chuyển đổi tức thì giữa 9 ví thành viên mô phỏng bằng 1 cú nhấp chuột (phục vụ bảo vệ đề tài không gián đoạn) hoặc kết nối ví MetaMask thực tế. |
| **Hệ thống Thiết kế Giao diện** | **`tasteskill.dev` (`design-taste-frontend` v2.5.1)** | Áp dụng bảng màu `white-mint-tiles` (`#ffffff` / `#f4f4f2` / `#232323` / điểm nhấn `#a1ffcb`), cặp font **Manrope + JetBrains Mono (`tabular-nums`)**, lưới 12 cột căn lề tuyệt đối, sơ đồ luồng công suất chuyển động chu kỳ `3.2s` và chế độ chuyển đổi Sáng / Carbon Evening. |

### 1.4. Tầng Thực nghiệm Hiệu năng & Xuất bản Học thuật (`scripts/` & `docs/`)
- **Kịch bản đo kiểm EVM (`benchmark.js`):** Tự động chạy mô phỏng 24 giờ và kiểm tra khả năng mở rộng từ 4 đến 40 lệnh đồng thời bằng `perf_hooks` độ phân giải cao.
- **Trực quan hóa & Chế bản tự động (`matplotlib` + `python-docx`):** Xuất 5 sơ đồ/biểu đồ PNG chuẩn in ấn `300 DPI` và biên dịch tự động sang các tệp Microsoft Word (`.docx`) chuẩn thể thức báo cáo NCKH.

---

## 2. DỰ ÁN ĐÃ LÀM ĐƯỢC NHỮNG GÌ? (KẾT QUẢ ĐẠT ĐƯỢC)

### 2.1. Về mặt Sản phẩm Phần mềm & Nghiệp vụ Kỹ thuật
1. **Xây dựng hoàn chỉnh 2 Hợp đồng thông minh hoạt động thực tế:**
   - `VNDEnergyToken.sol`: Phát hành token thanh toán năng lượng `VNDT` neo tỷ giá 1:1 với VNĐ, hỗ trợ cấp vốn ban đầu và hàm `claimFaucet()` an toàn.
   - `P2PEnergyMarket.sol`: Xử lý trọn vẹn vòng đời giao dịch điện P2P:
     - Đăng ký định danh thành viên, mã công tơ và công suất lắp đặt (`Solar PV`, `Solar + BESS`, `Consumer`).
     - Nhận chỉ số đo đếm từ IoT Oracle và **khóa cứng sản lượng điện dư thật** khi đặt lệnh Bán (ngăn chặn hoàn toàn hành vi bán khống điện năng).
     - Tự động **khóa ký quỹ `VNDT` (*Escrow*)** khi đặt lệnh Mua và hoàn trả 100% khi hủy lệnh.
     - Vận hành song song **2 cơ chế khớp lệnh**: **Đấu giá kép định kỳ (`executeDoubleAuction`)** tại giá cân bằng $P_{clear} = (P_{bid} + P_{ask})/2$ kèm hoàn trả tự động phần tiền tiết kiệm giá (*Price Improvement*) ngay trong cùng giao dịch, và **Khớp lệnh mua trực tiếp (`buyDirectlyFromOrder`)**.
2. **Xây dựng Giao diện Web DApp chuẩn sản phẩm thực tế:**
   - Gồm 4 phân hệ đầy đủ: *Trạm điều độ & Biểu đồ 24h*, *Bàn giao dịch & Sổ lệnh chiều sâu (Depth Order Book)*, *Sổ cái giao dịch EVM*, và *Đối sánh thực nghiệm EVN*.
   - Có kịch bản khởi động tự động 1-click (`start-demo.bat`) và chế độ tự động dự phòng (*Fallback*): ngay cả khi chưa bật chuỗi khối, giao diện vẫn hiển thị đầy đủ dữ liệu thực nghiệm 24 giờ để thuyết trình an toàn.
3. **Kiểm thử chất lượng đạt 100%:** Vượt qua toàn bộ `5/5` bài kiểm thử đơn vị (*Unit Tests*) và kiểm chứng chạy thông suốt toàn luồng (`Hardhat Node :8545` ↔ `IoT Gateway :3001` ↔ `Web DApp :5173`).

### 2.2. Về mặt Kết quả Thực nghiệm Khoa học Định lượng
- **Tối ưu hóa kinh tế vượt trội so với mô hình truyền thống (chu kỳ 24 giờ cho vi lưới 8 thành viên):**
  - Khớp nội khu thành công **156,50 kWh/ngày** (đạt tỷ lệ cân bằng tại chỗ **55,92%** tính cả ban đêm và đáp ứng tới **98,8%** nhu cầu thiếu hụt vào khung giờ nắng đỉnh `11:00 – 14:00`).
  - **Người mua điện (Consumer):** Giảm **8,51%** tổng hóa đơn tiền điện cả ngày đêm (`-77.378 VNĐ/ngày`) và giảm tới **20,29%** chi phí mua điện vào khung giờ trưa so với biểu giá bậc cao tham chiếu (`2.927 VNĐ/kWh`).
  - **Chủ hộ điện mặt trời (Prosumer):** Tăng **+24,19%** tổng doanh thu bán điện dư (`+114.961 VNĐ/ngày`) so với bán dư theo giá FiT tham chiếu (`1.698 VNĐ/kWh`), đặc biệt khuyến khích các hộ có pin BESS xả điện hỗ trợ giờ cao điểm chiều tối (`17:00 – 20:00`) ở mức giá `2.634 – 2.661 VNĐ/kWh`.
- **Hiệu năng kỹ thuật cao & Chi phí thực thi khả thi:**
  - Kỹ thuật gom lô IoT giảm **13,05% Gas** trên mỗi công tơ (`136.603 gas` so với `157.098 gas` đơn lẻ).
  - Độ trễ khớp lệnh vòng Đấu giá kép cho sổ lệnh 40 lệnh chỉ mất **12,43 ms**, đạt thông lượng **545 – 720 TPS** trên mạng cục bộ/liên minh.
  - Chi phí đặt lệnh khi triển khai lên mạng Polygon PoS / Arbitrum L2 chỉ tương đương **~45 – 185 VNĐ/lệnh** (nhỏ hơn 0,2% giá trị giao dịch).

### 2.3. Về mặt Hồ sơ Học thuật NCKH
- Đã phát hiện và **sửa triệt để lỗi lệch nội dung ở Mục 6** (bản gốc bị nhầm sang đề tài *LLM/RAG/NLP*) và lỗi trùng kết quả ở Mục 7 của thuyết minh đề cương.
- Đã xuất bản đầy đủ bộ tài liệu Word (`.docx`) và Markdown (`.md`) gồm Báo cáo tổng kết NCKH 4 chương kèm 5 hình minh họa `300 DPI` và Thuyết minh đề cương chuẩn hóa.

---

## 3. DỰ ÁN CẦN CẢI THIỆN NHỮNG GÌ? (PHÂN TÍCH HẠN CHẾ & LỘ TRÌNH NÂNG CẤP)

Để nâng tầm đề tài từ mức **nguyên mẫu nghiên cứu khoa học sinh viên xuất sắc** lên mức **bài báo khoa học quốc tế (ISI/Scopus) hoặc sản phẩm triển khai thí điểm ngoài đời thực**, hệ thống cần cải thiện các điểm sau theo thứ tự ưu tiên:

### 3.1. Cải thiện Ngắn hạn (Triển khai & Đồng bộ Thời gian thực)
1. **Triển khai lên mạng thử nghiệm công khai (Public Testnet):**
   - Hiện hệ thống đang vận hành trên mạng cục bộ Hardhat (`127.0.0.1:8545`) để đảm bảo tốc độ phản hồi tức thì. Có thể triển khai song song lên **Polygon Amoy Testnet** hoặc **Arbitrum Sepolia** để xác thực công khai trên trình khám phá khối (*Block Explorer*).
2. **Đồng bộ sự kiện thời gian thực qua WebSocket:**
   - Hiện Web DApp đang cập nhật dữ liệu theo chu kỳ 4 giây (*HTTP/RPC Polling*). Có thể nâng cấp sang lắng nghe trực tiếp sự kiện `TradeExecuted` và `AuctionRoundCompleted` qua WebSocket để giao diện cập nhật ngay lập tức khi khối mới được xác nhận.

### 3.2. Cải thiện về Thuật toán Blockchain & Ràng buộc Kỹ thuật Lưới điện (Trung hạn)
1. **Tối ưu cấu trúc dữ liệu Sổ lệnh từ $O(N^2)$ xuống $O(\log N)$:**
   - *Hiện trạng:* Hàm `executeDoubleAuction()` đang dùng thuật toán *Insertion Sort* trực tiếp trên mảng lệnh mở. Cách này rất gọn và tiết kiệm bộ nhớ cho vi lưới điện nhỏ ($N \le 80$ cặp lệnh/khối), nhưng nếu mở rộng lên quy mô hàng nghìn hộ dân cấp phường/quận sẽ tốn nhiều Gas và chạm ngưỡng `Block Gas Limit`.
   - *Hướng cải thiện:* Chuyển sang cấu trúc **Red-Black Tree / Linked Price Tick** (tương tự cơ chế quản lý thanh khoản theo mức giá của Uniswap v3) để chèn lệnh mới với chi phí $O(\log K)$ cố định, hoặc thực hiện gom khớp lệnh ngoài chuỗi (*Off-chain Matching*) kèm xác minh bằng chứng hợp lệ trên chuỗi (*On-chain Settlement Verification*).
2. **Tích hợp Ràng buộc Vật lý Lưới điện & Phí Truyền tải Nội khu (*Grid Wheeling Charge*):**
   - *Hiện trạng:* Hợp đồng hiện đang giả định lưới hạ áp nội khu lý tưởng (phí sàn `0%`, chưa xét tổn thất công suất tác dụng $\Delta P = I^2 R$ và giới hạn sụt áp nút).
   - *Hướng cải thiện:* Bổ sung tham số phí sử dụng lưới phân phối (`wheelingFeeBps`, ví dụ 3% – 5% chuyển tự động về ví đơn vị quản lý lưới EVN) và kết hợp thuật toán **Đấu giá kép có xét khoảng cách điện học / hệ số tổn thất nút (*Network-Constrained P2P Trading*)** — ưu tiên khớp hai hộ ở cùng nhánh pha hoặc gần nhau nhất trên đường dây hạ áp.
3. **Tối ưu lưu trữ lịch sử dài hạn bằng IPFS & Subgraph Indexer:**
   - *Hiện trạng:* Mảng `trades` và `meterHistory` lưu toàn bộ trên biến trạng thái EVM (`storage`).
   - *Hướng cải thiện:* Chỉ lưu mã băm gốc (*Merkle Root*) của tập chỉ số công tơ hàng ngày trên Smart Contract, còn dữ liệu chuỗi thời gian chi tiết đẩy lên **IPFS / TimescaleDB** và truy vấn qua **The Graph** để giảm chi phí lưu trữ lâu dài.

### 3.3. Cải thiện về Phần cứng IoT, Bảo mật Quyền riêng tư & Trí tuệ Nhân tạo (Dài hạn)
1. **Kết nối Công tơ Phần cứng Thực tế & Đa nút Oracle (*Decentralized Hardware Oracle*):**
   - *Hiện trạng:* Dữ liệu công tơ đang được phát từ máy chủ mô phỏng Node.js dùng 1 khóa Oracle duy nhất (tồn tại rủi ro điểm lỗi đơn nếu máy chủ Gateway bị chiếm quyền).
   - *Hướng cải thiện:* Xây dựng mô hình phần cứng thực nghiệm gồm cảm biến đo điện năng **PZEM-004T + Vi điều khiển ESP32 + Chip bảo mật phần cứng ATECC608A** (ký chữ ký số ECDSA ngay trong phần cứng công tơ từ lúc đo) và xác thực qua mạng lưới đa nút Oracle đồng thuận ngưỡng (*Threshold Signature*).
2. **Bảo vệ Quyền riêng tư Phụ tải bằng Zero-Knowledge Proofs (ZKP):**
   - *Hiện trạng:* Chỉ số tiêu thụ điện từng giờ của các hộ đang minh bạch hoàn toàn trên chuỗi khối (có thể làm lộ thói quen sinh hoạt, giờ có người ở nhà của hộ dân).
   - *Hướng cải thiện:* Ứng dụng sơ đồ cam kết mật mã **Pedersen Commitment** kết hợp **zk-SNARKs (Circom / Noir)** để công tơ chứng minh toán học rằng *"Hộ A thực sự có lượng điện dư $\ge 5\text{ kWh}$"* mà không cần tiết lộ con số sản xuất và tiêu thụ chi tiết lên sổ cái công khai.
3. **Tích hợp AI Dự báo Phụ tải – Bức xạ & Tác tử Đặt giá Tự động (*AI Auto-Bidding & Account Abstraction*):**
   - Bổ sung mô hình Học sâu (**LSTM / Temporal Fusion Transformer**) dự báo sản lượng điện mặt trời trước 24 giờ và tác tử Học tăng cường (**Multi-Agent Reinforcement Learning**) tự động điều độ pin BESS & đặt giá mua/bán tối ưu thay cho chủ nhà.
   - Áp dụng chuẩn **Account Abstraction (`ERC-4337` Paymaster)** để người dân đăng nhập bằng sinh trắc học/email và trả phí mạng bằng chính token `VNDT` mà không cần biết tới khái niệm ví khóa riêng hay phí Gas ETH.

---

## 4. BẢNG TÓM TẮT ĐỐI CHIẾU NHANH (DÙNG KHI TRẢ LỜI PHẢN BIỆN HỘI ĐỒNG)

| Khía cạnh | Đã hoàn thành trong bản hiện tại | Hướng nâng cấp khi Hội đồng hỏi mở rộng |
| :--- | :--- | :--- |
| **Smart Contract & Thanh toán** | Solidity 0.8.24, ERC-20 `VNDT`, Escrow chính xác tuyệt đối 0 sai số làm tròn, Đấu giá kép + Khớp trực tiếp. | Tối ưu sổ lệnh $O(\log N)$ theo Price Tick; bổ sung phí truyền tải lưới phân phối (`Wheeling Fee`) cho EVN. |
| **Hạ tầng đo đếm IoT** | Mô phỏng 8 công tơ × 24h sát thực tế Việt Nam, gom lô Batch Oracle giảm 13,05% Gas. | Ghép nối mạch đo thật `ESP32 + PZEM-004T` kèm chip ký số phần cứng `ATECC608A` và đa nút Oracle. |
| **Bảo mật & Quyền riêng tư** | Chống tấn công tái nhập (`ReentrancyGuard`), chống bán khống điện năng, chống tự khớp lệnh (`Wash Trading`). | Tích hợp `zk-SNARKs` che giấu đường cong tiêu thụ riêng tư của hộ gia đình trên chuỗi công khai. |
| **Giao diện & Trải nghiệm DApp** | Chuẩn `tasteskill 2.5` sắc nét, 9 Ví mô phỏng 1-click + hỗ trợ MetaMask, chế độ Sáng/Tối, biểu đồ & sơ đồ động. | Áp dụng `ERC-4337 Account Abstraction` (miễn thao tác Gas ETH) và tác tử AI đặt giá tự động cho chủ hộ. |
