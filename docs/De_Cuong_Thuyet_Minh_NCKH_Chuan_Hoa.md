# THUYẾT MINH ĐỀ TÀI NGHIÊN CỨU KHOA HỌC SINH VIÊN (BẢN CHUẨN HÓA)

**TÊN ĐỀ TÀI:** **Nghiên cứu và xây dựng hệ thống giao dịch năng lượng ngang hàng (P2P Energy Trading) phi tập trung trên nền tảng Blockchain tích hợp công tơ điện thông minh IoT**

**ĐƠN VỊ THỰC HIỆN:** Khoa Công nghệ thông tin – Trường Đại học Điện lực (EPU)

---

## 4. TỔNG QUAN TÌNH HÌNH NGHIÊN CỨU TRONG, NGOÀI NƯỚC

### 4.1. Lĩnh vực nghiên cứu
- Blockchain và công nghệ sổ cái phân tán (*Distributed Ledger Technology – DLT*)
- Hợp đồng thông minh (*Smart Contract*) và tiêu chuẩn tài sản số (*ERC-20 Tokenization*)
- Giao dịch năng lượng ngang hàng (*Peer-to-Peer Energy Trading*)
- Lưới điện thông minh (*Smart Grid*) và vi lưới điện (*Microgrid*)
- Năng lượng tái tạo và hệ thống năng lượng phân tán (*Distributed Energy Resources – DERs*)
- Hệ thống giao dịch phi tập trung (*Decentralized Trading Systems*) và thiết kế cơ chế đấu giá (*Auction Mechanism Design*)
- Internet of Things (*IoT*) và hạ tầng đo đếm tiên tiến (*Advanced Metering Infrastructure – Smart Meter*)

### 4.2. Tính cấp thiết của đề tài

**Tính cấp thiết của đề tài:**
- Sự gia tăng mạnh mẽ của các nguồn năng lượng phân tán (điện mặt trời mái nhà, điện gió quy mô nhỏ, hệ thống lưu trữ năng lượng BESS) đang làm thay đổi căn bản cấu trúc vận hành một chiều của hệ thống điện truyền thống sang cấu trúc phân tán đa chiều.
- Mô hình giao dịch năng lượng tập trung hiện tại với các đơn vị trung gian hạn chế sự tham gia chủ động của người dùng nhỏ lẻ, chi phí đối soát cao, thiếu tính minh bạch theo thời gian thực và chưa tối ưu hóa được lượng điện mặt trời dư thừa tại chỗ vào khung giờ cao điểm bức xạ.
- Người tiêu dùng điện truyền thống đang dịch chuyển mạnh mẽ sang vai trò “người sản xuất – tiêu thụ” (*prosumer*), đặt ra nhu cầu cấp thiết về một nền tảng kỹ thuật cho phép các hộ gia đình, cơ sở kinh doanh và tổ chức mua bán điện trực tiếp với nhau trong phạm vi một cộng đồng năng lượng hoặc vi lưới điện.
- Công nghệ Blockchain với các đặc tính phi tập trung, bất biến, minh bạch, chống gian lận số liệu đo đếm và khả năng tự động hóa thực thi thông qua hợp đồng thông minh được xem là nền tảng lý tưởng để xây dựng thị trường năng lượng ngang hàng an toàn, tin cậy mà không cần bên trung gian thanh toán.

**Ý tưởng của đề tài:**
- Nghiên cứu các nền tảng Blockchain tương thích EVM và các cơ chế đồng thuận phù hợp cho bài toán giao dịch năng lượng vi mô tần suất cao.
- Xây dựng hệ thống hợp đồng thông minh (*Smart Contracts*) để quản lý thành viên vi lưới điện, khóa ký quỹ tự động (*Escrow*) và tự động hóa quy trình khớp lệnh mua/bán, thanh toán bằng token năng lượng.
- Tích hợp tầng thu thập dữ liệu từ các thiết bị IoT (mô phỏng công tơ điện thông minh qua cơ chế Oracle) để ghi nhận sản lượng sản xuất và tiêu thụ điện theo thời gian thực.
- Phát triển ứng dụng phi tập trung nền Web (*Web DApp*) cho phép người dùng tham gia thị trường, đặt lệnh, chạy đấu giá và giám sát giao dịch trực quan.

**Tính mới của đề tài:**
- Kết hợp công nghệ Blockchain với hợp đồng thông minh và token thanh toán chuẩn ERC-20 để xây dựng thị trường năng lượng P2P phi tập trung hoàn chỉnh, tự động hóa từ khâu khóa sản lượng công tơ thông minh đến khâu thanh toán và hoàn trả chênh lệch giá ký quỹ.
- Ứng dụng cơ chế **Đấu giá kép định kỳ (*Periodic Double Auction*)** trực tiếp trên hợp đồng thông minh để xác lập mức giá cân bằng công bằng giữa người mua và người bán, nâng cao phúc lợi kinh tế cộng đồng so với cơ chế biểu giá cố định.
- Xây dựng bộ dữ liệu phụ tải – bức xạ mặt trời 24 khung giờ và hệ thống thử nghiệm bám sát bối cảnh biểu giá điện và vận hành vi lưới điện tại Việt Nam.

**Tính thời sự:**
- Giao dịch năng lượng P2P dựa trên Blockchain đang là một trong những hướng nghiên cứu trọng điểm trong lĩnh vực chuyển đổi số ngành năng lượng, được các tổ chức quốc tế như IEEE, IEA, IRENA và nhiều dự án điển hình trên thế giới (Brooklyn Microgrid – Mỹ, Power Ledger – Úc, Quartierstrom – Thụy Sĩ) triển khai. Tại Việt Nam, định hướng phát triển điện mặt trời mái nhà tự sản tự tiêu, cơ chế mua bán điện trực tiếp (DPPA) và lộ trình lưới điện thông minh của Tập đoàn Điện lực Việt Nam (EVN) càng khẳng định tính thời sự cao của đề tài.

**Ý nghĩa khoa học:**
- Góp phần làm rõ cơ sở lý thuyết và đánh giá định lượng hiệu quả kỹ thuật – kinh tế của việc ứng dụng Blockchain và hợp đồng thông minh trong phi tập trung hóa thị trường năng lượng.
- Cung cấp mô hình toán học và giải thuật thực nghiệm cho bài toán khớp lệnh đấu giá kép và thanh toán nguyên tử (*Atomic Settlement*) trong lưới điện thông minh.
- Đề xuất kiến trúc hệ thống 4 lớp và giải pháp tối ưu chi phí thực thi (*Gas optimization*) cho giao dịch năng lượng P2P trong điều kiện Việt Nam.

**Ý nghĩa thực tiễn:**
- Xây dựng nền tảng phần mềm mẫu hỗ trợ cộng đồng dân cư, khu đô thị mới và doanh nghiệp vừa và nhỏ trao đổi năng lượng tại chỗ hiệu quả, giảm hóa đơn tiền điện cho người mua và tăng thu nhập từ điện mặt trời mái nhà cho chủ đầu tư.
- Giảm áp lực truyền tải và tổn thất điện năng trên lưới phân phối vào giờ cao điểm trưa, góp phần thúc đẩy năng lượng tái tạo và mục tiêu phát thải ròng bằng không (*Net Zero 2050*) của Việt Nam.
- Phục vụ trực tiếp công tác giảng dạy, thực hành và nghiên cứu liên ngành Công nghệ thông tin – Hệ thống điện tại Trường Đại học Điện lực.

### 4.3. Tình hình nghiên cứu trong và ngoài nước

**Trong nước:**
- Một số công trình nghiên cứu gần đây đã bước đầu khảo sát và đánh giá tiềm năng ứng dụng công nghệ chuỗi khối trong ngành điện Việt Nam. Tiêu biểu, nghiên cứu của Truong và cộng sự (2024) đã phân tích mô hình giao dịch điện ngang hàng (P2P) như một giải pháp kinh doanh dựa trên Blockchain nhằm thúc đẩy phát triển năng lượng tái tạo tại Việt Nam.
- Một số nhóm nghiên cứu tập trung vào ứng dụng Blockchain trong quản lý chứng chỉ năng lượng tái tạo (*REC*), truy xuất nguồn gốc năng lượng xanh và sàn giao dịch tín chỉ carbon.
- Các nghiên cứu về lưới điện thông minh (*Smart Grid*) và quản lý phụ tải (*DSM*) tại các trường đại học kỹ thuật trong nước đã đề cập tới vai trò của IoT và sổ cái phân tán.
- Tuy nhiên, việc xây dựng một hệ thống thực nghiệm hoàn chỉnh kết hợp đồng bộ giữa **IoT Smart Meter – Hợp đồng thông minh Đấu giá kép – Token thanh toán ký quỹ – Giao diện Web DApp** và đánh giá thực nghiệm chi phí Gas, độ trễ, lợi ích kinh tế đối chiếu với khung giá điện tại Việt Nam vẫn còn rất hạn chế.

**Ngoài nước:**
- Trên thế giới, nghiên cứu về Blockchain trong giao dịch năng lượng P2P đã đạt được nhiều kết quả quan trọng trên các tạp chí uy tín (IEEE Transactions on Smart Grid, Applied Energy, Renewable and Sustainable Energy Reviews), phân tích sâu từ kiến trúc hệ thống, thiết kế cơ chế thị trường đến bảo mật và quyền riêng tư.
- Các nghiên cứu hiện đại tập trung kết hợp hợp đồng thông minh với cơ chế đấu giá kép (*Double Auction*), tối ưu hóa đa tác tử (*Multi-Agent Systems*), học liên kết (*Federated Learning*) bảo vệ quyền riêng tư phụ tải và tích hợp hệ thống lưu trữ pin (*BESS*).
- Nhiều mô hình thực nghiệm trên vi lưới điện thực tế cho thấy việc tích hợp Blockchain với BESS và cơ chế khớp lệnh tự động giúp giảm độ trễ đối soát thanh toán tới 35,2% và nâng cao hiệu quả chi phí năng lượng cộng đồng từ 15% – 60% so với giao dịch qua trung gian truyền thống.
- Các thách thức kỹ thuật trọng tâm được chỉ ra bao gồm: chi phí thực thi hợp đồng thông minh (*Gas fee*), thông lượng giao dịch (*TPS*), độ tin cậy của luồng dữ liệu công tơ IoT (*Oracle problem*) và sự tương thích với khung pháp lý ngành điện sở tại.

---

## 5. MỤC TIÊU NGHIÊN CỨU CỦA ĐỀ TÀI

### Mục tiêu chính
Xây dựng và triển khai thành công hệ thống thử nghiệm giao dịch năng lượng ngang hàng (P2P Energy Trading) phi tập trung trên nền tảng Blockchain, cho phép các bên tham gia (hộ gia đình có điện mặt trời mái nhà, hộ có lưu trữ BESS, doanh nghiệp nhỏ và hộ tiêu dùng) trong một vi lưới điện có thể mua bán điện trực tiếp với nhau một cách minh bạch, tự động và an toàn thông qua hợp đồng thông minh mà không cần đơn vị trung gian đối soát.

### Mục tiêu cụ thể
- Nghiên cứu tổng quan các nền tảng Blockchain (Ethereum, Layer-2 Rollups, Polygon/BSC, Hyperledger Fabric), các cơ chế đồng thuận (*PoS, PoA, PBFT*) và tiêu chuẩn hợp đồng thông minh (*ERC-20*) phù hợp cho giao dịch năng lượng.
- Phân tích ưu điểm và hạn chế của mô hình giao dịch năng lượng tập trung truyền thống so với mô hình giao dịch ngang hàng phi tập trung trên Blockchain.
- Thiết kế kiến trúc tổng thể hệ thống giao dịch năng lượng P2P gồm 4 lớp: (1) Lớp Vật lý & Thu thập dữ liệu IoT Smart Meter, (2) Lớp Blockchain & Hợp đồng thông minh, (3) Lớp Cơ chế Thị trường & Khớp lệnh, và (4) Lớp Giao diện Người dùng Web DApp.
- Xây dựng bộ hợp đồng thông minh bằng ngôn ngữ Solidity cho phép đăng ký thành viên & nguồn DER, ghi nhận chỉ số công tơ thông minh, đặt lệnh mua/bán kèm khóa ký quỹ tự động (*Escrow*), khớp lệnh theo thuật toán **Đấu giá kép (*Double Auction*)** hoặc khớp trực tiếp, và quyết toán tự động bằng token năng lượng (`VNDT`).
- Xây dựng module mô phỏng trạm thu thập dữ liệu IoT (*Smart Meter Gateway*) cho vi lưới điện 8 thành viên trong chu kỳ 24 khung giờ vận hành.
- Phát triển ứng dụng Web DApp trực quan cho phép người dùng quản lý ví năng lượng, theo dõi biểu đồ phát – tiêu thụ điện, đặt lệnh mua/bán, kích hoạt vòng đấu giá và kiểm tra lịch sử giao dịch trên sổ cái.
- Thực nghiệm và đánh giá định lượng hệ thống theo các tiêu chí: chi phí Gas, độ trễ khớp lệnh, thông lượng giao dịch (*TPS*), độ chính xác quyết toán ký quỹ và hiệu quả kinh tế (tỷ lệ giảm chi phí cho người mua, tỷ lệ tăng doanh thu cho Prosumer) so với biểu giá tham chiếu truyền thống.

---

## 6. PHƯƠNG PHÁP NGHIÊN CỨU VÀ CƠ SỞ LÝ THUYẾT *(Đã hiệu chỉnh chuẩn theo đề tài Blockchain & P2P Energy)*

### 6.1. Cách tiếp cận đề tài
- **Tiếp cận kết hợp lý thuyết và thực nghiệm kỹ thuật:** Nghiên cứu lý thuyết về công nghệ sổ cái phân tán, thiết kế cơ chế thị trường vi lưới điện kết hợp trực tiếp với việc lập trình hợp đồng thông minh và xây dựng phần mềm thực nghiệm hoàn chỉnh.
- **Tiếp cận liên ngành Công nghệ thông tin – Hệ thống điện:** Kết hợp kiến trúc phần mềm phi tập trung (*Web3 / DApp / Smart Contract / IoT Oracle*) với đặc tính vật lý – kinh tế của nguồn năng lượng phân tán (*Solar PV, BESS, đường cong phụ tải 24 giờ và biểu giá điện Việt Nam*).
- **Tiếp cận theo quy trình kỹ nghệ phần mềm hướng chuỗi khối:** Phân tích yêu cầu nghiệp vụ vi lưới điện → Thiết kế kiến trúc 4 lớp & mô hình dữ liệu on-chain/off-chain → Cài đặt & kiểm thử đơn vị (*Unit Test*) hợp đồng thông minh → Tích hợp IoT Gateway & Web DApp → Thực nghiệm đo kiểm và đối sánh hiệu năng.

### 6.2. Các phương pháp nghiên cứu chi tiết
- **Phương pháp nghiên cứu tài liệu (*Literature Review*):**
  Tổng hợp, phân tích và hệ thống hóa các công trình công bố trong và ngoài nước (IEEE, Elsevier, MDPI và các nghiên cứu tại Việt Nam) về giao dịch năng lượng P2P, nền tảng Ethereum/EVM, giải pháp mở rộng Layer-2/Sidechain và cơ chế đấu giá năng lượng trong vi lưới điện.
- **Phương pháp mô hình hóa toán học và thiết kế cơ chế (*Mathematical Modeling & Mechanism Design*):**
  Mô hình hóa cân bằng công suất phát – tiêu thụ của từng thành viên theo khung giờ $t \in \{0..23\}$; xây dựng mô hình **Đấu giá kép định kỳ (*Periodic Double Auction*)** tối đa hóa thặng dư xã hội (*Social Welfare*), đảm bảo tính hợp lý cá nhân (*Individual Rationality*: giá khớp $P_{clear}$ luôn nằm giữa giá chào bán $P_{ask}$ và giá đặt mua $P_{bid}$) và tính cân bằng ngân sách (*Budget Balance*).
- **Phương pháp phân tích và thiết kế hệ thống (*System Analysis & Design*):**
  Thiết kế sơ đồ kiến trúc phân tầng 4 lớp, sơ đồ tuần tự (*Sequence Diagram*) cho quy trình ký quỹ – khớp lệnh – quyết toán nguyên tử, tối ưu hóa cấu trúc lưu trữ `struct`/`mapping` trên máy ảo EVM nhằm giảm thiểu chi phí Gas.
- **Phương pháp mô phỏng và thực nghiệm (*Simulation & Experimental Method*):**
  Xây dựng bộ dữ liệu mô phỏng hoạt động 24 giờ của vi lưới điện cộng đồng gồm 8 thành viên (hộ điện mặt trời mái nhà, hộ kết hợp lưu trữ BESS, xưởng sản xuất nhỏ, cửa hàng thương mại, văn phòng, hộ sạc xe điện); triển khai hệ thống trên mạng chuỗi khối cục bộ Hardhat EVM tích hợp IoT Gateway và tiến hành chạy thực nghiệm đa kịch bản.
- **Phương pháp đánh giá và so sánh đối chứng (*Comparative Evaluation Method*):**
  Đo lường chính xác các chỉ số kỹ thuật (*Gas used*, độ trễ khớp lệnh tính bằng ms, thông lượng *TPS* khi mở rộng quy mô sổ lệnh từ 4 đến 40 lệnh) và đối sánh hiệu quả kinh tế giữa **3 mô hình**:
  1. Mô hình giao dịch tập trung truyền thống (bán dư theo giá tham chiếu FiT và mua điện theo biểu giá bán lẻ bậc cao EVN);
  2. Mô hình giao dịch P2P theo mức giá cố định trung gian (*Fixed Mid-Tariff P2P*);
  3. Mô hình đề xuất: **P2P trên nền tảng Blockchain sử dụng Hợp đồng thông minh Đấu giá kép**.

### 6.3. Cơ sở lý thuyết đề tài
- **Lý thuyết về Blockchain và Máy ảo Ethereum (EVM):** Cấu trúc khối, hàm băm mật mã (*Keccak-256*), cây trạng thái Merkle Patricia Trie, chữ ký số đường cong Elliptic (*ECDSA*), cơ chế tính phí thực thi (*Gas*) và các cơ chế đồng thuận (*Proof of Stake – PoS, Proof of Authority – PoA, PBFT*).
- **Lý thuyết về Hợp đồng thông minh và Token hóa tài sản số:** Ngôn ngữ lập trình Solidity, tiêu chuẩn token thanh toán *ERC-20*, mẫu thiết kế chống tấn công tái nhập (*ReentrancyGuard*) và cơ chế khóa ký quỹ tự động (*Smart Contract Escrow*).
- **Lý thuyết Đấu giá kép (*Double Auction Theory*) trong kinh tế học năng lượng:** Quy tắc sắp xếp đường cung – đường cầu bậc thang, điều kiện khớp lệnh khả thi $P_{bid, i} \ge P_{ask, j}$ và quy tắc xác lập giá thanh toán cân bằng chia sẻ lợi ích.
- **Lý thuyết Lưới điện thông minh (*Smart Grid*), Vi lưới điện (*Microgrid*) và Hạ tầng đo đếm IoT (*AMI*):** Mô hình nguồn năng lượng phân tán (*DERs*), vai trò điều tiết phụ tải của pin lưu trữ *BESS*, và cơ chế *Blockchain Oracle* kết nối dữ liệu công tơ điện thông minh vật lý vào chuỗi khối.

---

## 7. DỰ KIẾN NỘI DUNG, KẾ HOẠCH NGHIÊN CỨU *(Đã chuẩn hóa kết quả đầu ra từng giai đoạn)*

| TT | Nội dung công việc | Người thực hiện | Thời gian (từ → đến) | Kết quả đạt được |
| :-: | :--- | :---: | :---: | :--- |
| **1** | - Thu thập tài liệu, nghiên cứu tổng quan về Blockchain, giao dịch năng lượng P2P và lưới điện thông minh.<br>- Xác định bài toán, phạm vi và mục tiêu nghiên cứu.<br>- Khảo sát, đối sánh các nền tảng Blockchain phù hợp (Ethereum, L2, Polygon/BSC, Hyperledger Fabric). | Nhóm nghiên cứu | 04/2026 – 05/2026 | - Báo cáo chuyên đề tổng quan về Blockchain trong giao dịch năng lượng P2P.<br>- Lựa chọn nền tảng công nghệ (Solidity / Hardhat EVM) và hướng tiếp cận.<br>- Đề cương chi tiết của đề tài. |
| **2** | - Phân tích yêu cầu hệ thống (chức năng, phi chức năng).<br>- Thiết kế kiến trúc tổng thể hệ thống 4 lớp.<br>- Thiết kế chi tiết hợp đồng thông minh (cấu trúc dữ liệu, trạng thái lệnh, hàm xử lý).<br>- Thiết kế cơ chế thị trường (đấu giá kép, khóa ký quỹ, thanh toán tự động).<br>- Thiết kế giao diện người dùng (Web DApp). | Nhóm nghiên cứu | 05/2026 – 06/2026 | - Tài liệu đặc tả yêu cầu phần mềm.<br>- Sơ đồ kiến trúc hệ thống và sơ đồ luồng giao dịch.<br>- Bản thiết kế hợp đồng thông minh & thuật toán khớp lệnh Đấu giá kép.<br>- Bản thiết kế giao diện người dùng (UI/UX). |
| **3** | - Xây dựng hợp đồng thông minh (`VNDEnergyToken.sol` & `P2PEnergyMarket.sol`) cho các chức năng: đăng ký thành viên/nguồn DER, đặt lệnh mua/bán, khớp lệnh Đấu giá kép, thanh toán tự động bằng token.<br>- Xây dựng bộ dữ liệu vi lưới điện 24h và module mô phỏng công tơ điện thông minh IoT.<br>- Viết kịch bản kiểm thử đơn vị (*Unit Test*) cho hợp đồng thông minh. | Nhóm nghiên cứu | 06/2026 – 07/2026 | - Mã nguồn hợp đồng thông minh hoàn chỉnh vượt qua bộ kiểm thử đơn vị.<br>- Bộ dữ liệu mô phỏng vi lưới điện Việt Nam (8 thành viên × 24 khung giờ).<br>- Module thu thập và đồng bộ dữ liệu công tơ IoT lên Blockchain. |
| **4** | - Tích hợp hợp đồng thông minh với dịch vụ IoT Smart Meter Gateway và giao diện Web DApp qua thư viện `ethers.js`.<br>- Xây dựng luồng giao dịch khép kín (Cập nhật công tơ IoT → Đặt lệnh & Ký quỹ → Khớp lệnh Đấu giá kép → Quyết toán & Hoàn tiền dư).<br>- Hỗ trợ đa chế độ ví (Ví mô phỏng tích hợp sẵn & Ví MetaMask).<br>- Kiểm thử tích hợp toàn hệ thống và hiệu chỉnh lỗi. | Nhóm nghiên cứu | 07/2026 – 08/2026 | - Bản tích hợp hoàn chỉnh giữa Blockchain – IoT Simulator – Web DApp.<br>- Pipeline giao dịch khép kín hoạt động ổn định theo thời gian thực.<br>- Biên bản kiểm thử tích hợp và nhật ký xử lý lỗi. |
| **5** | - Hoàn thiện giao diện trực quan hóa dữ liệu trên Web DApp.<br>- Tối ưu hóa hiệu năng và chi phí Gas của hợp đồng thông minh.<br>- Thực nghiệm hệ thống trên kịch bản vận hành 24 giờ và kịch bản mở rộng quy mô sổ lệnh.<br>- Đối sánh hiệu quả kinh tế – kỹ thuật với mô hình giao dịch truyền thống.<br>- Viết và hoàn thiện Báo cáo tổng kết NCKH sinh viên. | Nhóm nghiên cứu | 08/2026 – 10/2026 | - Phần mềm hoàn chỉnh (Web DApp + Smart Contracts + IoT Simulator).<br>- Bộ số liệu, biểu đồ thực nghiệm và đánh giá hệ thống.<br>- Báo cáo tổng kết nghiên cứu khoa học sinh viên hoàn chỉnh.<br>- Bản thảo bài báo khoa học (nếu có). |

---

## 8. DỰ KIẾN KẾT QUẢ ĐỀ TÀI

### Dự kiến kết quả nghiên cứu
- Xây dựng thành công mô hình và bộ hợp đồng thông minh giao dịch năng lượng ngang hàng (P2P) phi tập trung trên nền tảng Blockchain (`VNDEnergyToken` chuẩn ERC-20 và `P2PEnergyMarket` tích hợp cơ chế Đấu giá kép & Ký quỹ tự động).
- Phát triển hoàn chỉnh phần mềm thử nghiệm **EPU SmartGrid P2P Web DApp** kết nối thời gian thực với chuỗi khối và trạm mô phỏng công tơ điện thông minh IoT.
- Xây dựng bộ dữ liệu mô phỏng hoạt động 24 khung giờ của vi lưới điện cộng đồng tại Việt Nam (8 hộ gia đình/tổ chức/doanh nghiệp nhỏ với 192 bản ghi đo đếm chi tiết).
- Đánh giá định lượng và so sánh toàn diện hiệu quả giữa mô hình P2P trên Blockchain với mô hình truyền thống về chi phí mua điện, doanh thu bán điện mặt trời dư, chi phí Gas, độ trễ khớp lệnh và thông lượng TPS.
- Hoàn thiện Báo cáo tổng kết đề tài nghiên cứu khoa học sinh viên.

### Ý nghĩa khoa học, Lợi ích mang lại và Tác động
- **Ý nghĩa khoa học:** Làm rõ tính khả thi và hiệu quả của cơ chế Đấu giá kép kết hợp hợp đồng thông minh trên máy ảo EVM đối với bài toán phân bổ năng lượng phân tán; cung cấp mô hình tham chiếu và bộ dữ liệu thực nghiệm cho các nghiên cứu tiếp theo tại Việt Nam.
- **Lợi ích kinh tế – xã hội:** Giúp giảm chi phí mua điện cho hộ tiêu dùng/doanh nghiệp nhỏ, gia tăng đáng kể thu nhập từ điện mặt trời mái nhà dư thừa cho các hộ Prosumer, giảm tải lưới phân phối giờ cao điểm và thúc đẩy chuyển dịch năng lượng xanh hướng tới mục tiêu Net Zero 2050.
- **Tác động đào tạo:** Nâng cao năng lực nghiên cứu liên ngành và kỹ năng phát triển hệ thống Blockchain, Smart Contract, IoT và DApp thực chiến cho sinh viên Công nghệ thông tin – Trường Đại học Điện lực.

### Địa chỉ có thể ứng dụng
- **Khoa Công nghệ thông tin và các khoa chuyên ngành Điện – Trường Đại học Điện lực (EPU):** Phục vụ giảng dạy, thực hành và nghiên cứu chuyên sâu về Blockchain, Lưới điện thông minh và Chuyển đổi số ngành năng lượng.
- **Các dự án thí điểm vi lưới điện cộng đồng (*Community Microgrid*):** Tại các khu đô thị sinh thái, cụm công nghiệp vừa và nhỏ, tòa nhà thương mại có tỷ lệ lắp đặt điện mặt trời mái nhà và trạm sạc xe điện cao.
- **Các doanh nghiệp công nghệ năng lượng (*EnergyTech Startups*) và đơn vị nghiên cứu chuyển đổi số điện lực.**
