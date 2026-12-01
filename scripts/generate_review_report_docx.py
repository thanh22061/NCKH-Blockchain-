"""
Xuất file Word (.docx) cho Báo cáo Rà soát Kỹ thuật Dự án:
- Đã dùng những gì (Công nghệ, Kiến trúc, Thư viện, Thiết kế)
- Đã làm được những gì (Chức năng, Số liệu thực nghiệm, Hồ sơ học thuật)
- Cần cải thiện những gì (Ngắn hạn, Trung hạn, Dài hạn & Bảng trả lời phản biện Hội đồng)
"""
import os
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls, qn


def set_cell_shading(cell, color_hex: str):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def configure_styles(doc: Document):
    for s in doc.sections:
        s.top_margin = Cm(2.0)
        s.bottom_margin = Cm(2.0)
        s.left_margin = Cm(2.8)
        s.right_margin = Cm(2.0)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    normal.font.size = Pt(12.5)
    normal.paragraph_format.line_spacing = 1.28
    normal.paragraph_format.space_after = Pt(5)

    for level, size, rgb in [
        ("Heading 1", 15, RGBColor(20, 20, 20)),
        ("Heading 2", 13.5, RGBColor(11, 104, 57)),
        ("Heading 3", 12.5, RGBColor(45, 55, 72)),
    ]:
        st = doc.styles[level]
        st.font.name = "Times New Roman"
        st._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = rgb
        st.paragraph_format.space_before = Pt(10)
        st.paragraph_format.space_after = Pt(4)


def add_p(doc, text, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, size=12.5):
    p = doc.add_paragraph()
    p.alignment = align
    r = p.add_run(text)
    r.font.name = "Times New Roman"
    r._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    r.font.size = Pt(size)
    r.bold = bold
    r.italic = italic
    return p


def add_bullet(doc, lead_bold: str, text: str):
    p = doc.add_paragraph(style="List Bullet")
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    if lead_bold:
        r1 = p.add_run(lead_bold)
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(12.5)
        r1.bold = True
    r2 = p.add_run(text)
    r2.font.name = "Times New Roman"
    r2.font.size = Pt(12.5)
    return p


def add_table(doc, headers, rows, header_hex="1F1F1E"):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    for i, h in enumerate(headers):
        c = table.rows[0].cells[i]
        c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_shading(c, header_hex)
        p = c.paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        r = p.add_run(h)
        r.font.name = "Times New Roman"
        r.font.size = Pt(11.5)
        r.bold = True
        r.font.color.rgb = RGBColor(255, 255, 255)

    for r_idx, row in enumerate(rows):
        bg = "F6F6F4" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row):
            c = table.rows[r_idx + 1].cells[c_idx]
            c.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_shading(c, bg)
            p = c.paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT
            r = p.add_run(str(val))
            r.font.name = "Times New Roman"
            r.font.size = Pt(11.5)
            if c_idx == 0:
                r.bold = True
    doc.add_paragraph()


def main():
    doc = Document()
    configure_styles(doc)

    add_p(doc, "TRƯỜNG ĐẠI HỌC ĐIỆN LỰC — KHOA CÔNG NGHỆ THÔNG TIN", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
    add_p(
        doc,
        "BÁO CÁO RÀ SOÁT KỸ THUẬT DỰ ÁN:\nCÔNG NGHỆ ĐÃ DÙNG, KẾT QUẢ ĐẠT ĐƯỢC & LỘ TRÌNH CẢI THIỆN",
        bold=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        size=15.5,
    )
    add_p(
        doc,
        "Đề tài: Hệ thống Giao dịch Năng lượng Ngang hàng (P2P Energy Trading) trên Nền tảng Blockchain (EPU SmartGrid P2P)",
        italic=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        size=12.5,
    )
    doc.add_paragraph()

    # PHẦN 1
    doc.add_heading("1. DỰ ÁN ĐÃ DÙNG NHỮNG GÌ? (TỔNG HỢP CÔNG NGHỆ & PHƯƠNG PHÁP)", level=1)
    add_p(
        doc,
        "Hệ thống được tổ chức theo kiến trúc Monorepo đa phân hệ (npm workspaces) kết hợp Python phục vụ sinh dữ liệu mô phỏng vi lưới điện và chế bản tài liệu học thuật:"
    )
    add_table(
        doc,
        ["Tầng hệ thống", "Công nghệ / Công cụ đã dùng", "Mục đích & Đóng góp kỹ thuật"],
        [
            [
                "1. Chuỗi khối & Smart Contract\n(blockchain/)",
                "Solidity 0.8.24 (viaIR + Optimizer), Hardhat 2.22.18, OpenZeppelin 5.1, Mocha & Chai",
                "Xây dựng hợp đồng ERC-20 VNDT và sàn P2PEnergyMarket tích hợp ReentrancyGuard, chuẩn hóa đơn vị 1 Wh × 1 VNĐ/kWh = 10^15 wei triệt tiêu 100% sai số làm tròn.",
            ],
            [
                "2. Cổng IoT & Dữ liệu Vi lưới\n(iot-simulator/, data/)",
                "Node.js v24, Express 4.21, Ethers.js v6.13, Python 3.14",
                "Mô phỏng 8 công tơ thông minh xuyên suốt 24 khung giờ (192 bản ghi bám sát bức xạ & phụ tải Việt Nam), gom lô Batch Oracle cập nhật đồng loạt lên Blockchain.",
            ],
            [
                "3. Giao diện Web DApp\n(frontend/, .agents/skills/)",
                "React 18.3, Vite 6, Ethers.js v6, Bộ kỹ năng tasteskill 2.5.1 (design-taste-frontend)",
                "Thiết kế theo bảng màu white-mint-tiles, cặp font Manrope + JetBrains Mono (tabular-nums), sơ đồ luồng công suất chuyển động 3.2s, hỗ trợ 9 Ví mô phỏng 1-click & Ví MetaMask.",
            ],
            [
                "4. Thực nghiệm & Báo cáo\n(scripts/, docs/)",
                "perf_hooks EVM Benchmark, Matplotlib (300 DPI), python-docx",
                "Đo đạc tự động chi phí Gas, độ trễ khớp lệnh, thông lượng TPS (N = 4 -> 40 lệnh) và tự động kết xuất báo cáo Word chuẩn in ấn.",
            ],
        ],
    )

    # PHẦN 2
    doc.add_heading("2. DỰ ÁN ĐÃ LÀM ĐƯỢC NHỮNG GÌ? (KẾT QUẢ HOÀN THÀNH)", level=1)
    doc.add_heading("2.1. Các chức năng phần mềm đã vận hành thực tế", level=2)
    add_bullet(doc, "Quản lý thành viên & chống bán khống điện năng: ", "Đăng ký định danh công tơ, nguồn Solar PV / Pin lưu trữ BESS; chỉ cho phép đặt lệnh Bán trong phạm vi điện dư thực tế đo từ công tơ thông minh.")
    add_bullet(doc, "Ký quỹ tự động (Atomic Token Escrow): ", "Tự động khóa token VNDT khi người mua đặt lệnh, hoàn trả 100% khi hủy lệnh và hoàn trả ngay khoản tiền tiết kiệm được (Price Improvement) khi khớp ở mức giá thấp hơn giá trần đã đặt.")
    add_bullet(doc, "Hai cơ chế khớp lệnh linh hoạt: ", "Hỗ trợ cả Đấu giá kép định kỳ (executeDoubleAuction) tối đa hóa thặng dư xã hội tại P_clear = (P_bid + P_ask)/2 và Khớp lệnh mua trực tiếp (buyDirectlyFromOrder) tức thì.")
    add_bullet(doc, "Giao diện Web DApp hoàn chỉnh chuẩn sản phẩm: ", "4 phân hệ chức năng trực quan, chuyển đổi chế độ Sáng / Tối (Carbon Evening), nhấp chọn hộ gia đình để đổi ví ngay trên bảng công tơ, kèm file chạy tự động start-demo.bat.")

    preview_img = "f:/NCKH/docs/figures/dapp_preview_1440.png"
    if os.path.exists(preview_img):
        p_img = doc.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.add_run().add_picture(preview_img, width=Inches(5.6))
        add_p(
            doc,
            "Hình 1. Giao diện thực tế của ứng dụng EPU SmartGrid P2P Web DApp sau khi nâng cấp theo chuẩn tasteskill 2.5.",
            bold=True,
            italic=True,
            align=WD_ALIGN_PARAGRAPH.CENTER,
            size=11,
        )

    doc.add_heading("2.2. Các con số thực nghiệm & Hồ sơ học thuật đã đạt được", level=2)
    add_bullet(doc, "Kiểm thử phần mềm: ", "Đạt 5/5 (100%) bài kiểm thử đơn vị Smart Contract và vượt qua bài kiểm tra tích hợp toàn luồng (Blockchain Node <-> IoT Gateway <-> Web DApp).")
    add_bullet(doc, "Hiệu quả kinh tế (chu kỳ 24 giờ trên vi lưới 8 thành viên): ", "Khớp nội khu 156,50 kWh/ngày (đạt 98,8% nhu cầu thiếu hụt vào giờ nắng đỉnh 11:00–14:00); giúp Prosumer tăng +24,19% doanh thu điện mặt trời dư và giúp Consumer giảm 8,51% tổng chi phí ngày đêm (giảm tới 20,29% chi phí vào khung giờ trưa).")
    add_bullet(doc, "Hiệu năng kỹ thuật: ", "Gom lô IoT tiết kiệm 13,05% Gas/công tơ; độ trễ khớp lệnh Đấu giá kép cho 40 lệnh chỉ mất 12,43 ms (~720 TPS trên mạng cục bộ/liên minh); chi phí đặt lệnh chỉ khoảng 45 – 185 VNĐ khi triển khai trên Polygon PoS / Arbitrum L2.")
    add_bullet(doc, "Chuẩn hóa hồ sơ NCKH: ", "Đã khắc phục triệt để lỗi nhầm nội dung LLM/RAG ở Mục 6 của bản đề cương gốc và hoàn thiện trọn bộ Báo cáo tổng kết NCKH (.docx & .md).")

    # PHẦN 3
    doc.add_heading("3. DỰ ÁN CẦN CẢI THIỆN NHỮNG GÌ? (HẠN CHẾ & LỘ TRÌNH NÂNG CẤP)", level=1)
    doc.add_heading("3.1. Nhóm cải thiện Ngắn hạn (Triển khai & Đồng bộ Thời gian thực)", level=2)
    add_bullet(doc, "Triển khai lên Testnet công khai (Polygon Amoy / Arbitrum Sepolia): ", "Bên cạnh bản chạy trên mạng cục bộ tốc độ cao, triển khai hợp đồng lên mạng thử nghiệm công khai để xác thực minh bạch trên trình khám phá khối (PolygonScan / Arbiscan).")
    add_bullet(doc, "Lắng nghe sự kiện thời gian thực qua WebSocket: ", "Nâng cấp cơ chế đồng bộ giao diện từ đọc định kỳ 4 giây sang bắt sự kiện trực tiếp (Contract Event Listener) để cập nhật trạng thái khớp lệnh tức thời.")

    doc.add_heading("3.2. Nhóm cải thiện về Thuật toán Chuỗi khối & Kỹ thuật Lưới điện (Trung hạn)", level=2)
    add_bullet(doc, "Tối ưu độ phức tạp sắp xếp Sổ lệnh từ O(N^2) xuống O(log N): ", "Hàm executeDoubleAuction() hiện dùng Insertion Sort phù hợp tốt cho vi lưới nhỏ (dưới 80 cặp lệnh/khối). Để mở rộng lên hàng nghìn hộ dân cấp quận/thành phố, cần chuyển sang cấu trúc cây thứ tự giá (Red-Black Tree / Linked Price Tick) hoặc khớp lệnh Off-chain kèm xác minh On-chain.")
    add_bullet(doc, "Bổ sung Phí truyền tải nội khu (Wheeling Fee) & Ràng buộc tổn thất vật lý: ", "Cấu hình trích tự động 3%–5% phí sử dụng đường dây hạ áp về ví đơn vị quản lý lưới phân phối (EVN) và tích hợp hệ số tổn thất điện trở theo khoảng cách nút để ưu tiên khớp các hộ gần nhau nhất.")
    add_bullet(doc, "Tối ưu lưu trữ lịch sử dài hạn (IPFS + Subgraph): ", "Đẩy dữ liệu đo đếm chi tiết hàng tháng sang IPFS/TimescaleDB (chỉ ghi Merkle Root lên chuỗi) để tiết kiệm dung lượng trạng thái EVM khi vận hành nhiều năm.")

    doc.add_heading("3.3. Nhóm cải thiện về Phần cứng IoT, Bảo mật Quyền riêng tư & AI (Dài hạn)", level=2)
    add_bullet(doc, "Ghép nối phần cứng công tơ thật & Đa nút Oracle: ", "Thay bộ mô phỏng phần mềm bằng mạch đo PZEM-004T + ESP32 tích hợp chip bảo mật ATECC608A ký số ECDSA ngay tại công tơ và xác thực qua mạng lưới đa nút Oracle đồng thuận ngưỡng.")
    add_bullet(doc, "Bảo vệ quyền riêng tư phụ tải bằng Zero-Knowledge Proofs (zk-SNARKs): ", "Che giấu chi tiết đường cong tiêu thụ từng giờ của hộ gia đình trên sổ cái công khai (tránh lộ giờ giấc sinh hoạt) trong khi vẫn chứng minh toán học lượng điện dư hợp lệ.")
    add_bullet(doc, "Tích hợp AI dự báo đặt giá tự động & Account Abstraction (ERC-4337): ", "Ứng dụng mô hình LSTM dự báo bức xạ mặt trời để tự động đặt lệnh tối ưu cho pin BESS, đồng thời dùng Paymaster ERC-4337 giúp người dân trả phí mạng bằng chính VNDT mà không cần giữ ETH.")

    doc.add_heading("4. BẢNG TÓM TẮT NHANH PHỤC VỤ TRẢ LỜI PHẢN BIỆN HỘI ĐỒNG", level=1)
    add_table(
        doc,
        ["Hạng mục", "Đã đạt được ở phiên bản hiện tại", "Hướng cải thiện tiếp theo"],
        [
            ["Smart Contract", "Solidity 0.8.24, ERC-20 VNDT, Escrow 0 sai số, Đấu giá kép + Khớp trực tiếp.", "Cây sổ lệnh O(log N); bổ sung phí truyền tải lưới (Wheeling Fee)."],
            ["Công tơ IoT", "Mô phỏng 8 hộ × 24h sát Việt Nam, gom lô Batch Oracle giảm 13,05% Gas.", "Mạch đo thật ESP32 + PZEM-004T + chip ký số phần cứng ATECC608A."],
            ["An toàn & Riêng tư", "Chống Reentrancy, chống bán khống điện, chống tự khớp Wash Trading.", "Áp dụng zk-SNARKs bảo mật dữ liệu sinh hoạt riêng tư của hộ dân."],
            ["Giao diện DApp", "Chuẩn tasteskill 2.5 sắc nét, 9 Ví 1-click + MetaMask, nền Sáng/Tối.", "Account Abstraction ERC-4337 (ẩn phí Gas ETH) & AI đặt giá tự động."],
        ],
    )

    for out_path in [
        "f:/NCKH/docs/Bao_Cao_Ky_Thuat_Du_An.docx",
        "f:/NCKH/docs/Bao_Cao_Tong_Ket_Cong_Nghe_Ket_Qua_Va_Huong_Cai_Thien.docx",
    ]:
        try:
            doc.save(out_path)
            print(f"Saved successfully: {out_path}")
        except PermissionError:
            print(f"Skipped locked file (currently open in Word): {out_path}")


if __name__ == "__main__":
    main()
