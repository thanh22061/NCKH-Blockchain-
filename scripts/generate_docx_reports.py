"""
Xuất 2 tài liệu Word (.docx) chuẩn thể thức học thuật Tiếng Việt (Times New Roman, căn lề chuẩn,
bảng biểu định dạng chuyên nghiệp, nhúng trực tiếp 5 biểu đồ 300 DPI):
1. f:/NCKH/docs/Bao_Cao_Tong_Ket_NCKH_P2P_Energy_Blockchain.docx
2. f:/NCKH/docs/De_Cuong_Thuyet_Minh_NCKH_Chuan_Hoa.docx
"""
import json
import os
from docx import Document
from docx.shared import Inches, Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn


def set_cell_shading(cell, color_hex: str):
    shading = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{color_hex}"/>')
    cell._tc.get_or_add_tcPr().append(shading)


def configure_doc_styles(doc: Document):
    for section in doc.sections:
        section.top_margin = Cm(2.0)
        section.bottom_margin = Cm(2.0)
        section.left_margin = Cm(3.0)
        section.right_margin = Cm(2.0)

    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    normal.font.size = Pt(13)
    normal.paragraph_format.line_spacing = 1.3
    normal.paragraph_format.space_after = Pt(6)

    for level, size, color in [
        ("Heading 1", 15, RGBColor(15, 23, 42)),
        ("Heading 2", 13.5, RGBColor(3, 105, 161)),
        ("Heading 3", 13, RGBColor(5, 150, 105)),
    ]:
        st = doc.styles[level]
        st.font.name = "Times New Roman"
        st._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
        st.font.size = Pt(size)
        st.font.bold = True
        st.font.color.rgb = color
        st.paragraph_format.space_before = Pt(10)
        st.paragraph_format.space_after = Pt(5)


def add_p(doc: Document, text: str, bold=False, italic=False, align=WD_ALIGN_PARAGRAPH.JUSTIFY, size=13):
    p = doc.add_paragraph()
    p.alignment = align
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run._element.rPr.rFonts.set(qn("w:eastAsia"), "Times New Roman")
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    return p


def add_bullet(doc: Document, prefix_bold: str, rest_text: str):
    p = doc.add_paragraph(style="List Bullet")
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    if prefix_bold:
        r1 = p.add_run(prefix_bold)
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(13)
        r1.bold = True
    r2 = p.add_run(rest_text)
    r2.font.name = "Times New Roman"
    r2.font.size = Pt(13)
    return p


def add_styled_table(doc: Document, headers: list, rows: list, header_bg="0F4C81"):
    table = doc.add_table(rows=1 + len(rows), cols=len(headers))
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER

    hdr_cells = table.rows[0].cells
    for idx, h_text in enumerate(headers):
        hdr_cells[idx].vertical_alignment = WD_ALIGN_VERTICAL.CENTER
        set_cell_shading(hdr_cells[idx], header_bg)
        p = hdr_cells[idx].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(2)
        run = p.add_run(h_text)
        run.font.name = "Times New Roman"
        run.font.size = Pt(11.5)
        run.bold = True
        run.font.color.rgb = RGBColor(255, 255, 255)

    for r_idx, row_data in enumerate(rows):
        row_cells = table.rows[r_idx + 1].cells
        bg = "F8FAFC" if r_idx % 2 == 1 else "FFFFFF"
        for c_idx, val in enumerate(row_data):
            row_cells[c_idx].vertical_alignment = WD_ALIGN_VERTICAL.CENTER
            set_cell_shading(row_cells[c_idx], bg)
            p = row_cells[c_idx].paragraphs[0]
            p.alignment = WD_ALIGN_PARAGRAPH.LEFT if c_idx <= 1 else WD_ALIGN_PARAGRAPH.CENTER
            p.paragraph_format.space_after = Pt(2)
            run = p.add_run(str(val))
            run.font.name = "Times New Roman"
            run.font.size = Pt(11.5)
    doc.add_paragraph()


def add_figure(doc: Document, img_path: str, caption: str, width_inches=6.1):
    if os.path.exists(img_path):
        p_img = doc.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        run = p_img.add_run()
        run.add_picture(img_path, width=Inches(width_inches))

        p_cap = doc.add_paragraph()
        p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        rc = p_cap.add_run(caption)
        rc.font.name = "Times New Roman"
        rc.font.size = Pt(11.5)
        rc.italic = True
        rc.bold = True


def build_final_report_docx():
    with open("f:/NCKH/data/benchmark_results.json", "r", encoding="utf-8") as f:
        bm = json.load(f)

    doc = Document()
    configure_doc_styles(doc)

    # TRANG BÌA CHUẨN HỌC THUẬT EPU
    add_p(doc, "BỘ CÔNG THƯƠNG", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=14)
    add_p(doc, "TRƯỜNG ĐẠI HỌC ĐIỆN LỰC", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=15)
    add_p(doc, "KHOA CÔNG NGHỆ THÔNG TIN", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
    add_p(doc, "───────────────────────────", align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
    doc.add_paragraph()
    doc.add_paragraph()

    add_p(doc, "BÁO CÁO TỔNG KẾT", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=18)
    add_p(doc, "ĐỀ TÀI NGHIÊN CỨU KHOA HỌC SINH VIÊN", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=16)
    doc.add_paragraph()

    add_p(
        doc,
        "ĐỀ TÀI:\nNGHIÊN CỨU VÀ XÂY DỰNG HỆ THỐNG GIAO DỊCH NĂNG LƯỢNG NGANG HÀNG (P2P ENERGY TRADING) PHI TẬP TRUNG TRÊN NỀN TẢNG BLOCKCHAIN",
        bold=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        size=15,
    )
    doc.add_paragraph()
    doc.add_paragraph()

    add_p(doc, "Lĩnh vực nghiên cứu: Công nghệ thông tin – Blockchain, IoT & Lưới điện thông minh", italic=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
    add_p(doc, "Đơn vị thực hiện: Nhóm Nghiên cứu Khoa học Sinh viên – Khoa CNTT", align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
    doc.add_paragraph()
    doc.add_paragraph()
    add_p(doc, "HÀ NỘI – NĂM 2026", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=13)

    doc.add_page_break()

    # TÓM TẮT ĐỀ TÀI
    doc.add_heading("TÓM TẮT KẾT QUẢ NGHIÊN CỨU", level=1)
    add_p(
        doc,
        "Sự gia tăng mạnh mẽ của các nguồn năng lượng phân tán (Distributed Energy Resources – DERs), đặc biệt là hệ thống điện mặt trời mái nhà kết hợp pin lưu trữ năng lượng (BESS), đang làm thay đổi căn bản cấu trúc vận hành của hệ thống điện từ mô hình tập trung một chiều sang các vi lưới điện cộng đồng hai chiều với sự tham gia của các 'người sản xuất – tiêu thụ' (Prosumers). Tuy nhiên, mô hình mua bán điện truyền thống thông qua đơn vị trung gian tồn tại khoảng cách lớn giữa giá thu mua điện dư (FiT) và biểu giá bán lẻ điện bậc cao, thiếu tính minh bạch thời gian thực và chưa cho phép các hộ gia đình, doanh nghiệp nhỏ trao đổi trực tiếp nguồn điện sạch dư thừa ngay tại chỗ."
    )
    add_p(
        doc,
        "Đề tài đã nghiên cứu, thiết kế và xây dựng hoàn chỉnh hệ thống thử nghiệm giao dịch năng lượng ngang hàng (P2P Energy Trading) phi tập trung trên nền tảng Blockchain tương thích EVM (Solidity / Hardhat), tích hợp cổng thu thập dữ liệu công tơ điện thông minh (IoT Smart Meter Gateway), hợp đồng thông minh tự động hóa ký quỹ – khớp lệnh theo cơ chế Đấu giá kép định kỳ (Periodic Double Auction) và quyết toán tức thì bằng token năng lượng chuẩn ERC-20 (VNDT). Kết quả thực nghiệm trên kịch bản vận hành 24 khung giờ của vi lưới điện 8 thành viên tại Việt Nam cho thấy hệ thống khớp thành công 156,50 kWh điện nội khu (đạt tỷ lệ tự cân bằng tại chỗ 55,92% cả ngày và lên tới 98,8% vào khung giờ nắng đỉnh 11:00–14:00), giúp giảm 8,51% tổng chi phí điện ngày đêm (giảm tới 20,29% vào giờ trưa) cho người mua và tăng 24,19% doanh thu bán điện mặt trời dư cho các hộ Prosumer so với mô hình truyền thống, với độ trễ khớp lệnh dưới 13 ms và độ chính xác quyết toán tuyệt đối 100%."
    )
    add_p(
        doc,
        "Từ khóa: Blockchain, Hợp đồng thông minh (Smart Contract), Giao dịch năng lượng ngang hàng (P2P Energy Trading), Đấu giá kép (Double Auction), Vi lưới điện (Microgrid), Công tơ điện thông minh (IoT Smart Meter).",
        italic=True,
    )

    # MỞ ĐẦU
    doc.add_heading("MỞ ĐẦU", level=1)
    doc.add_heading("1. Tính cấp thiết của đề tài", level=2)
    add_p(
        doc,
        "Trong bối cảnh chuyển dịch năng lượng bền vững và cam kết đạt mức phát thải ròng bằng '0' (Net Zero) vào năm 2050 của Việt Nam, điện mặt trời mái nhà tại các hộ gia đình, tòa nhà văn phòng và cơ sở sản xuất nhỏ đang phát triển sâu rộng. Khi người tiêu dùng trở thành Prosumer, nhu cầu mua bán điện dư thừa trực tiếp trong phạm vi một khu dân cư, cụm công nghiệp hoặc vi lưới điện trở nên hết sức bức thiết. Công nghệ Blockchain với các đặc tính phi tập trung, bất biến, minh bạch và khả năng tự động thực thi thông qua hợp đồng thông minh chính là lời giải nền tảng để kiến tạo thị trường năng lượng ngang hàng an toàn, loại bỏ chi phí đối soát trung gian."
    )
    doc.add_heading("2. Mục tiêu nghiên cứu", level=2)
    add_bullet(doc, "Mục tiêu chính: ", "Xây dựng và triển khai thành công hệ thống giao dịch năng lượng ngang hàng (P2P) phi tập trung trên nền tảng Blockchain tích hợp mô phỏng công tơ thông minh IoT và giao diện Web DApp hoàn chỉnh.")
    add_bullet(doc, "Mục tiêu cụ thể: ", "(1) Khảo sát và lựa chọn nền tảng Blockchain EVM cùng chuẩn ERC-20 phù hợp; (2) Đối sánh mô hình tập trung truyền thống với mô hình P2P phi tập trung; (3) Thiết kế kiến trúc hệ thống 4 lớp và cơ chế Đấu giá kép kèm ký quỹ tự động; (4) Cài đặt Smart Contract, IoT Smart Meter Gateway và ứng dụng Web DApp; (5) Thực nghiệm đo kiểm chi phí Gas, độ trễ, thông lượng TPS và lợi ích kinh tế trong bối cảnh biểu giá điện Việt Nam.")

    # CHƯƠNG 1
    doc.add_heading("CHƯƠNG 1. TỔNG QUAN VỀ GIAO DỊCH NĂNG LƯỢNG P2P VÀ CÔNG NGHỆ BLOCKCHAIN", level=1)
    doc.add_heading("1.1. Chuyển dịch nguồn năng lượng phân tán (DERs) và mô hình Prosumer", level=2)
    add_p(
        doc,
        "Các nguồn năng lượng phân tán (DERs) bao gồm hệ thống điện mặt trời mái nhà (Rooftop Solar PV), điện gió quy mô nhỏ, xe điện (EV) và hệ thống pin lưu trữ năng lượng (BESS) đặt gần phụ tải tiêu thụ. Trong một vi lưới điện hỗn hợp, các hộ dân có điện mặt trời thường dư thừa công suất lớn vào ban ngày (09:00 – 15:00), đúng vào thời điểm các văn phòng, cửa hàng thương mại và xưởng cơ khí lân cận có nhu cầu phụ tải cao nhất. Giao dịch năng lượng P2P cho phép khớp trực tiếp nguồn cung sạch tại chỗ này với phụ tải lân cận, giảm tổn thất truyền tải và giảm áp lực quá tải máy biến áp phân phối."
    )

    doc.add_heading("1.2. Đối sánh Mô hình Tập trung Truyền thống và Mô hình P2P trên Blockchain", level=2)
    add_styled_table(
        doc,
        ["Tiêu chí đánh giá", "Mô hình Tập trung Truyền thống", "Mô hình Trung gian P2P Tập trung", "Mô hình P2P Blockchain (Đề xuất)"],
        [
            ["Đơn vị điều phối", "Đơn vị điện lực mua buôn – bán lẻ", "Máy chủ trung tâm của bên thứ ba", "Phi tập trung qua Smart Contract"],
            ["Cơ chế xác lập giá", "Biểu giá hành chính cố định / bậc thang", "Thuật toán nội bộ của sàn trung gian", "Đấu giá kép công khai theo cung – cầu"],
            ["Chu kỳ thanh toán", "Đối soát hóa đơn cuối tháng (15–30 ngày)", "Ví lưu ký tập trung, thu phí hoa hồng", "Quyết toán nguyên tử tức thì (vài giây)"],
            ["Độ minh bạch & tin cậy", "Khó kiểm chứng chéo dữ liệu thời gian thực", "Tồn tại điểm lỗi đơn (SPOF)", "Bất biến trên sổ cái phân tán, chống sửa đổi"],
            ["Hiệu quả kinh tế", "Chênh lệch lớn giữa giá bán dư và giá mua", "Giảm lợi ích do phí trung gian 3%–8%", "Tối đa hóa thặng dư cho cả Mua và Bán"],
        ],
    )

    doc.add_heading("1.3. Cơ sở lý thuyết Blockchain, EVM và Hợp đồng thông minh", level=2)
    add_p(
        doc,
        "Công nghệ Blockchain lưu trữ dữ liệu giao dịch trong chuỗi các khối liên kết mật mã bằng hàm băm Keccak-256 và cây trạng thái Merkle Patricia Trie. Trên nền tảng Máy ảo Ethereum (EVM), hợp đồng thông minh (Smart Contract) viết bằng ngôn ngữ Solidity cho phép mã hóa toàn bộ quy tắc đăng ký công tơ, khóa ký quỹ tài sản số chuẩn ERC-20 và khớp lệnh thị trường thành các hàm thực thi tất định. Qua khảo sát các nền tảng (Ethereum L1, BNB Smart Chain, Arbitrum/Optimism L2, Polygon PoS và Hyperledger Fabric), kiến trúc tương thích EVM được lựa chọn nhờ hệ sinh thái công cụ mạnh, hỗ trợ trực tiếp chuẩn ví Web3 và dễ dàng triển khai trên các mạng Layer-2 hoặc mạng cấp phép Consortium PoA với chi phí giao dịch cực thấp."
    )

    doc.add_heading("1.4. Tình hình nghiên cứu trong và ngoài nước", level=2)
    add_p(
        doc,
        "Trên thế giới, nhiều dự án tiêu biểu như Brooklyn Microgrid (Mỹ), Power Ledger (Úc) và các nghiên cứu của Mengelkamp et al. (2018), Andoni et al. (2019), Doan et al. (2021) đã chứng minh tính ưu việt của cơ chế đấu giá kép trên Blockchain giúp giảm độ trễ giao dịch hơn 35% và cải thiện chi phí năng lượng đáng kể. Tại Việt Nam, nghiên cứu của Truong và cộng sự (2024) cùng Nghị định 80/2024/NĐ-CP (về cơ chế DPPA) và Nghị định 135/2024/NĐ-CP (về điện mặt trời mái nhà) đã mở ra tiền đề quan trọng. Tuy nhiên, các nghiên cứu thực nghiệm tích hợp trọn vẹn từ công tơ IoT, hợp đồng thông minh Đấu giá kép đến ứng dụng DApp phù hợp biểu giá điện Việt Nam vẫn còn rất ít và cần được triển khai bài bản."
    )

    # CHƯƠNG 2
    doc.add_heading("CHƯƠNG 2. THIẾT KẾ KIẾN TRÚC HỆ THỐNG VÀ CƠ CHẾ THỊ TRƯỜNG ĐẤU GIÁ KÉP", level=1)
    doc.add_heading("2.1. Thiết kế kiến trúc hệ thống 4 lớp", level=2)
    add_p(
        doc,
        "Hệ thống giao dịch năng lượng P2P của đề tài được thiết kế gồm 4 lớp chức năng rõ ràng: (1) Lớp Vật lý Vi lưới điện & Công tơ thông minh IoT đo đếm sản lượng phát/tiêu thụ; (2) Lớp Blockchain & Hợp đồng thông minh gồm token thanh toán VNDEnergyToken (ERC-20), hợp đồng P2PEnergyMarket và cổng xác thực IoT Oracle; (3) Lớp Cơ chế Thị trường thực thi thuật toán Đấu giá kép định kỳ và khớp lệnh trực tiếp; và (4) Lớp Ứng dụng Web DApp phục vụ người dùng cuối."
    )
    add_figure(
        doc,
        "f:/NCKH/docs/figures/fig1_architecture.png",
        "Hình 2.1. Kiến trúc hệ thống giao dịch năng lượng ngang hàng (P2P) 4 lớp trên nền tảng Blockchain.",
    )

    doc.add_heading("2.2. Thuật toán Đấu giá kép định kỳ (Periodic Double Auction) và Ký quỹ nguyên tử", level=2)
    add_p(
        doc,
        "Trong mỗi chu kỳ giao dịch, các hộ dư điện từ công tơ thông minh gửi lệnh chào bán (q_S, P_ask) và các hộ thiếu điện gửi lệnh đặt mua (q_B, P_bid) nằm trong biên độ tham chiếu [P_min, P_max]. Khi đặt lệnh mua, hợp đồng thông minh tự động khóa lượng token ký quỹ chính xác bằng công thức không phép chia: EscrowWei = EnergyWh × PricePerKwh × 10^15 wei, giúp triệt tiêu 100% sai số làm tròn trên EVM ngay cả khi lệnh được khớp từng phần."
    )
    add_p(
        doc,
        "Khi kích hoạt hàm executeDoubleAuction(), hợp đồng sắp xếp danh sách lệnh Mua giảm dần theo giá đặt mua (ưu tiên lệnh đến trước nếu bằng giá) và danh sách lệnh Bán tăng dần theo giá chào bán. Các cặp lệnh thỏa mãn điều kiện khả thi kinh tế P_bid >= P_ask được ghép tuần tự với mức giá thanh toán cân bằng P_clear = (P_bid + P_ask) / 2. Ngay trong cùng một giao dịch nguyên tử (Atomic Transaction), tiền điện tính theo P_clear được chuyển cho người bán, đồng thời khoản tiền tiết kiệm được do chênh lệch giá (P_bid - P_clear) được hoàn trả tức thì từ quỹ Escrow về ví người mua."
    )

    # CHƯƠNG 3
    doc.add_heading("CHƯƠNG 3. XÂY DỰNG HỆ THỐNG THỰC NGHIỆM BLOCKCHAIN – IOT – WEB DAPP", level=1)
    doc.add_heading("3.1. Bộ dữ liệu mô phỏng Vi lưới điện Cộng đồng tại Việt Nam", level=2)
    add_p(
        doc,
        "Nhóm nghiên cứu đã xây dựng bộ dữ liệu 24 khung giờ (192 bản ghi đo đếm) cho một vi lưới điện gồm 8 thành viên tiêu biểu tại Việt Nam: 4 Prosumer (gồm 2 hộ điện mặt trời mái nhà 12kWp – 20kWp và 2 hộ kết hợp điện mặt trời 8kWp – 15kWp với hệ thống lưu trữ pin BESS 10kWh – 20kWh) và 4 Consumer (xưởng cơ khí nhỏ, cửa hàng tiện lợi 24/7, văn phòng CNTT và hộ gia đình có sạc xe điện EV). Giá tham chiếu bán điện mặt trời dư được đặt ở mức 1.698 VNĐ/kWh và giá bán lẻ điện bậc cao / kinh doanh tham chiếu ở mức 2.927 VNĐ/kWh."
    )

    doc.add_heading("3.2. Cài đặt Hợp đồng thông minh, Cổng IoT Oracle và Ứng dụng Web DApp", level=2)
    add_bullet(doc, "Hợp đồng VNDEnergyToken.sol (ERC-20): ", "Phát hành đồng token thanh toán năng lượng VNDT neo tỷ giá 1:1 với VNĐ, hỗ trợ cấp phát ban đầu và chức năng Faucet thử nghiệm an toàn.")
    add_bullet(doc, "Hợp đồng P2PEnergyMarket.sol: ", "Áp dụng mẫu bảo mật ReentrancyGuard của OpenZeppelin, cung cấp hàm gom lô batchRecordMeterReadings() giúp IoT Gateway cập nhật chỉ số của toàn bộ 8 công tơ trong một giao dịch duy nhất, cùng bộ máy khớp lệnh Đấu giá kép và khớp trực tiếp.")
    add_bullet(doc, "Ứng dụng EPU SmartGrid P2P Web DApp: ", "Phát triển bằng React 18 + Vite + Ethers.js v6 với 4 phân hệ trực quan, tích hợp sẵn 9 Ví Mô phỏng ký giao dịch thật trên mạng Hardhat EVM giúp vận hành tức thì và hỗ trợ kết nối Ví MetaMask mở rộng.")

    # CHƯƠNG 4
    doc.add_heading("CHƯƠNG 4. KẾT QUẢ THỰC NGHIỆM, ĐÁNH GIÁ VÀ ĐỐI SÁNH MÔ HÌNH", level=1)
    doc.add_heading("4.1. Kết quả mô phỏng vận hành Vi lưới điện 24 giờ", level=2)
    eco = bm["economicComparison24h"]
    add_p(
        doc,
        f"Toàn bộ 5 kịch bản kiểm thử đơn vị (Unit Tests) trên Hardhat đều vượt qua 100%. Trong kịch bản thực nghiệm vận hành liên tục 24 khung giờ, tổng lượng điện dư phát ra đạt {eco['totalSurplusKwh']} kWh và tổng nhu cầu thiếu hụt đạt {eco['totalDeficitKwh']} kWh. Hệ thống P2P Blockchain đã khớp thành công {eco['totalP2PTradedKwh']} kWh nội khu (tương ứng tỷ lệ khớp tại chỗ đạt {eco['localMatchingRatioPct']}% tính trên cả ngày đêm, và đáp ứng tới 98,8% toàn bộ nhu cầu thiếu hụt trong khung giờ nắng cao điểm 11:00 – 14:00)."
    )
    add_figure(
        doc,
        "f:/NCKH/docs/figures/fig2_24h_energy_profile.png",
        "Hình 4.1. Biểu đồ vận hành 24 giờ: Sản lượng phát Solar + BESS, phụ tải tiêu thụ và sản lượng khớp P2P.",
    )
    add_figure(
        doc,
        "f:/NCKH/docs/figures/fig3_clearing_price_band.png",
        "Hình 4.2. Biến thiên giá khớp lệnh Đấu giá kép (P_clear) theo khung giờ so với biểu giá tham chiếu truyền thống.",
    )

    doc.add_heading("4.2. Đối sánh Hiệu quả Kinh tế với Mô hình Truyền thống", level=2)
    add_styled_table(
        doc,
        ["Chỉ tiêu đánh giá (Chu kỳ 24 giờ)", "Mô hình Tập trung Truyền thống", "Mô hình P2P Giá Cố định", "P2P Blockchain Đấu giá kép (Đề xuất)"],
        [
            ["Sản lượng khớp P2P nội khu", "0 kWh", "128,33 kWh", f"{eco['totalP2PTradedKwh']} kWh"],
            ["Tổng chi phí mua điện (Consumer)", f"{eco['traditional']['buyerCostVnd']:,} VNĐ", f"{eco['fixedPriceP2P']['buyerCostVnd']:,} VNĐ", f"{eco['doubleAuctionP2P']['buyerCostVnd']:,} VNĐ (-{eco['doubleAuctionP2P']['buyerSavingPct']}%)"],
            ["Tổng doanh thu bán điện dư (Prosumer)", f"{eco['traditional']['sellerRevenueVnd']:,} VNĐ", f"{eco['fixedPriceP2P']['sellerRevenueVnd']:,} VNĐ", f"{eco['doubleAuctionP2P']['sellerRevenueVnd']:,} VNĐ (+{eco['doubleAuctionP2P']['sellerUpliftPct']}%)"],
            ["Lợi ích cộng đồng ròng tăng thêm / ngày", "0 VNĐ (Cơ sở)", "+160.380 VNĐ", f"+{eco['doubleAuctionP2P']['buyerSavedVnd'] + eco['doubleAuctionP2P']['sellerExtraVnd']:,} VNĐ"],
        ],
    )
    add_figure(
        doc,
        "f:/NCKH/docs/figures/fig4_economic_comparison.png",
        "Hình 4.3. Đối sánh chi phí mua điện và doanh thu bán điện mặt trời dư giữa các mô hình.",
        width_inches=5.6,
    )

    doc.add_heading("4.3. Đánh giá Chi phí Gas, Độ trễ Khớp lệnh và Khả năng Mở rộng (TPS)", level=2)
    gm = bm["gasMetrics"]
    add_styled_table(
        doc,
        ["Hàm Hợp đồng Thông minh", "Gas tiêu thụ TB", "Phí trên Arbitrum L2", "Phí trên Polygon PoS / Consortium"],
        [
            ["registerParticipant() (Đăng ký thành viên)", f"{gm['registerParticipantAvg']:,} gas", "~ 205 VNĐ", "~ 50 VNĐ"],
            ["recordSingleMeter() (Cập nhật 1 công tơ lẻ)", f"{gm['recordSingleMeter']:,} gas", "~ 118 VNĐ", "~ 29 VNĐ"],
            ["batchRecordMeterReadings (Tính trên 1 công tơ)", f"{gm['batchPerMeterAvg']:,} gas", "~ 102 VNĐ", "~ 25 VNĐ (-13,05%)"],
            ["placeSellOrder() (Đặt lệnh bán điện dư)", f"{gm['placeSellOrderAvg']:,} gas", "~ 177 VNĐ", "~ 43 VNĐ"],
            ["placeBuyOrder() (Đặt lệnh mua + Ký quỹ ERC-20)", f"{gm['placeBuyOrderAvg']:,} gas", "~ 185 VNĐ", "~ 45 VNĐ"],
            ["cancelOrder() (Hủy lệnh & hoàn ký quỹ)", f"{gm['cancelOrder']:,} gas", "~ 40 VNĐ", "~ 10 VNĐ"],
            ["executeDoubleAuction() (Khớp cả vòng đấu giá)", f"{gm['executeDoubleAuctionAvg']:,} gas", "~ 460 VNĐ", "~ 115 VNĐ"],
        ],
    )

    sc_rows = [
        [
            f"{s['totalOrders']} lệnh ({s['matchedPairs']} cặp)",
            f"{s['auctionGasUsed']:,}",
            f"{s['gasPerMatchedPair']:,}",
            f"{s['matchLatencyMs']} ms",
            f"{s['effectiveTps']} tx/s",
        ]
        for s in bm["scalabilityResults"]
    ]
    add_styled_table(
        doc,
        ["Quy mô sổ lệnh (N)", "Tổng Gas Đấu giá kép", "Gas / 1 cặp khớp", "Độ trễ khớp lệnh", "Thông lượng (TPS)"],
        sc_rows,
    )
    add_figure(
        doc,
        "f:/NCKH/docs/figures/fig5_scalability_gas_latency.png",
        "Hình 4.4. Chi phí Gas và độ trễ khớp lệnh Đấu giá kép khi mở rộng quy mô sổ lệnh từ 4 đến 40 lệnh.",
        width_inches=5.8,
    )

    # KẾT LUẬN & TÀI LIỆU THAM KHẢO
    doc.add_heading("KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN", level=1)
    add_p(
        doc,
        "Đề tài đã hoàn thành trọn vẹn mục tiêu xây dựng hệ thống giao dịch năng lượng ngang hàng (P2P) phi tập trung trên nền tảng Blockchain từ cơ sở lý thuyết, thiết kế cơ chế Đấu giá kép, lập trình Smart Contract Solidity, mô phỏng cổng công tơ điện thông minh IoT đến giao diện Web DApp trực quan. Thực nghiệm chứng minh hệ thống vận hành chính xác tuyệt đối, tốc độ khớp lệnh dưới 13 ms, tăng 24,19% doanh thu điện mặt trời dư cho hộ đầu tư và giảm đáng kể chi phí tiền điện cho các hộ tiêu dùng trong vi lưới điện. Trong tương lai, đề tài có thể mở rộng kết nối phần cứng công tơ thông minh ESP32/PZEM-004T ký số tại biên, tích hợp tác tử AI dự báo phụ tải đặt giá tự động và ứng dụng bằng chứng không tiết lộ tri thức (Zero-Knowledge Proofs) bảo vệ quyền riêng tư năng lượng."
    )

    doc.add_heading("TÀI LIỆU THAM KHẢO", level=1)
    refs = [
        "[1] Mengelkamp, E., et al. (2018). Designing microgrid energy markets: A case study: The Brooklyn Microgrid. Applied Energy, 210, 870–880.",
        "[2] Andoni, M., et al. (2019). Blockchain technology in the energy sector: A systematic review of challenges and opportunities. Renewable and Sustainable Energy Reviews, 100, 143–174.",
        "[3] Tushar, W., et al. (2020). Peer-to-peer trading in electricity networks: An overview. IEEE Transactions on Smart Grid, 11(4), 3185–3200.",
        "[4] Truong, H. Q., et al. (2024). Peer-to-peer electricity trading as a blockchain-based business solution for renewable energy development in Vietnam.",
        "[5] Doan, H. T., Cho, J., & Kim, D. (2021). Peer-to-peer energy trading in smart grid through blockchain: A double auction-based game theoretic approach. IEEE Access, 9, 49206–49218.",
        "[6] Chính phủ Việt Nam (2024). Nghị định số 80/2024/NĐ-CP về cơ chế mua bán điện trực tiếp (DPPA) và Nghị định số 135/2024/NĐ-CP về phát triển điện mặt trời mái nhà tự sản xuất, tự tiêu thụ.",
    ]
    for r in refs:
        add_p(doc, r, size=12)

    out_path = "f:/NCKH/docs/Bao_Cao_Tong_Ket_NCKH_P2P_Energy_Blockchain.docx"
    doc.save(out_path)
    print(f"Saved: {out_path}")


def build_proposal_docx():
    doc = Document()
    configure_doc_styles(doc)

    add_p(doc, "TRƯỜNG ĐẠI HỌC ĐIỆN LỰC — KHOA CÔNG NGHỆ THÔNG TIN", bold=True, align=WD_ALIGN_PARAGRAPH.CENTER, size=13)
    add_p(
        doc,
        "THUYẾT MINH ĐỀ CƯƠNG NGHIÊN CỨU KHOA HỌC SINH VIÊN (BẢN CHUẨN HÓA)",
        bold=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        size=15,
    )
    add_p(
        doc,
        "Tên đề tài: Nghiên cứu và xây dựng hệ thống giao dịch năng lượng ngang hàng (P2P Energy Trading) phi tập trung trên nền tảng Blockchain",
        bold=True,
        italic=True,
        align=WD_ALIGN_PARAGRAPH.CENTER,
        size=13,
    )

    doc.add_heading("4. TỔNG QUAN TÌNH HÌNH NGHIÊN CỨU TRONG, NGOÀI NƯỚC", level=1)
    doc.add_heading("4.1. Lĩnh vực nghiên cứu", level=2)
    for item in [
        "Blockchain và công nghệ sổ cái phân tán (Distributed Ledger Technology – DLT)",
        "Hợp đồng thông minh (Smart Contract) và tiêu chuẩn token thanh toán (ERC-20)",
        "Giao dịch năng lượng ngang hàng (Peer-to-Peer Energy Trading)",
        "Lưới điện thông minh (Smart Grid), vi lưới điện (Microgrid) và nguồn năng lượng phân tán (DERs)",
        "Internet of Things (IoT) và hạ tầng công tơ điện thông minh (Smart Meter Oracle)",
    ]:
        add_bullet(doc, "", item)

    doc.add_heading("4.2. Tính cấp thiết, Ý tưởng, Tính mới và Ý nghĩa của đề tài", level=2)
    add_p(
        doc,
        "Sự gia tăng mạnh mẽ của điện mặt trời mái nhà và hệ thống lưu trữ năng lượng (BESS) đang chuyển đổi người tiêu dùng điện thành các 'người sản xuất – tiêu thụ' (Prosumers). Mô hình tập trung truyền thống với đơn vị trung gian còn hạn chế về tính linh hoạt và biên độ giá đối với điện mặt trời dư thừa. Việc ứng dụng công nghệ Blockchain kết hợp Hợp đồng thông minh Đấu giá kép (Double Auction) và công tơ điện thông minh IoT cho phép các hộ gia đình, doanh nghiệp nhỏ trao đổi điện năng trực tiếp, tự động khóa ký quỹ và quyết toán tức thì một cách minh bạch, an toàn."
    )

    doc.add_heading("4.3. Tình hình nghiên cứu trong và ngoài nước", level=2)
    add_bullet(doc, "Trong nước: ", "Nghiên cứu của Truong và cộng sự (2024) cùng các nghiên cứu về lưới điện thông minh, chứng chỉ năng lượng tái tạo đã bước đầu khẳng định tiềm năng của Blockchain tại Việt Nam, song các hệ thống thực nghiệm hoàn chỉnh tích hợp Smart Contract – IoT – DApp sát bối cảnh Việt Nam vẫn còn hạn chế.")
    add_bullet(doc, "Ngoài nước: ", "Nhiều công trình trên IEEE, Applied Energy đã kết hợp Blockchain với BESS, tối ưu hóa đa tác tử và cơ chế đấu giá tự động, chứng minh khả năng giảm độ trễ giao dịch tới 35,2% và nâng cao hiệu quả chi phí năng lượng đáng kể.")

    doc.add_heading("5. MỤC TIÊU NGHIÊN CỨU CỦA ĐỀ TÀI", level=1)
    add_p(
        doc,
        "Mục tiêu chính: Xây dựng và triển khai hệ thống giao dịch năng lượng ngang hàng (P2P) phi tập trung trên nền tảng Blockchain, cho phép các hộ gia đình, doanh nghiệp nhỏ và tổ chức trong một vi lưới điện mua bán điện trực tiếp, minh bạch, tự động và an toàn không cần thông qua đơn vị trung gian."
    )
    for item in [
        "Khảo sát các nền tảng Blockchain (Ethereum, Layer-2, BSC, Hyperledger Fabric), cơ chế đồng thuận (PoS, PoA, PBFT) và chuẩn ERC-20 phù hợp cho giao dịch năng lượng.",
        "Phân tích ưu nhược điểm của mô hình truyền thống so với mô hình P2P phi tập trung trên Blockchain.",
        "Thiết kế kiến trúc hệ thống 4 lớp: Lớp IoT Smart Meter, Lớp Blockchain & Smart Contract, Lớp Cơ chế Thị trường Đấu giá kép, và Lớp Giao diện Web DApp.",
        "Xây dựng hợp đồng thông minh tự động hóa đăng ký nguồn DER, đặt lệnh mua/bán kèm khóa ký quỹ, khớp lệnh Đấu giá kép và thanh toán bằng token năng lượng.",
        "Xây dựng module mô phỏng thu thập dữ liệu công tơ điện thông minh theo thời gian thực và ứng dụng Web DApp.",
        "Đánh giá hệ thống qua thời gian khớp lệnh, chi phí Gas, thông lượng TPS, độ chính xác thanh toán và lợi ích kinh tế so với mô hình truyền thống.",
    ]:
        add_bullet(doc, "", item)

    doc.add_heading("6. PHƯƠNG PHÁP NGHIÊN CỨU VÀ CƠ SỞ LÝ THUYẾT (ĐÃ CHUẨN HÓA)", level=1)
    doc.add_heading("6.1. Cách tiếp cận đề tài", level=2)
    for item in [
        "Kết hợp chặt chẽ giữa nghiên cứu lý thuyết kinh tế – kỹ thuật năng lượng phân tán và xây dựng hệ thống phần mềm thực nghiệm hoàn chỉnh.",
        "Tiếp cận theo kiến trúc tích hợp liên ngành giữa Chuỗi khối (Blockchain/Smart Contract), Internet vạn vật (IoT Smart Meter Oracle) và Cơ chế đấu giá thị trường vi lưới điện.",
        "Áp dụng quy trình kỹ nghệ phần mềm hướng chuỗi khối: Phân tích yêu cầu -> Thiết kế kiến trúc & cơ chế thị trường -> Cài đặt & kiểm thử đơn vị hợp đồng thông minh -> Tích hợp IoT & Web DApp -> Thực nghiệm & đối sánh hiệu năng.",
    ]:
        add_bullet(doc, "", item)

    doc.add_heading("6.2. Các phương pháp nghiên cứu chi tiết", level=2)
    add_bullet(doc, "Phương pháp nghiên cứu tài liệu (Literature Review): ", "Tổng hợp, phân tích các công trình nghiên cứu về Blockchain trong năng lượng, máy ảo EVM, giải pháp mở rộng Layer-2 và thiết kế thị trường điện P2P.")
    add_bullet(doc, "Phương pháp mô hình hóa và thiết kế hệ thống: ", "Mô hình hóa cân bằng công suất vi lưới điện 24 giờ, thiết kế kiến trúc 4 lớp và giải thuật Đấu giá kép định kỳ đảm bảo tính hợp lý cá nhân và cân bằng ngân sách.")
    add_bullet(doc, "Phương pháp mô phỏng và thực nghiệm (Experimental Method): ", "Xây dựng bộ dữ liệu 8 thành viên × 24 khung giờ tại Việt Nam, triển khai Smart Contract trên mạng Hardhat EVM và thực nghiệm đa kịch bản.")
    add_bullet(doc, "Phương pháp đánh giá và so sánh (Comparative Analysis): ", "Đo kiểm chi phí Gas, độ trễ khớp lệnh (ms), thông lượng (TPS), độ chính xác ký quỹ; so sánh giữa 3 mô hình: Tập trung truyền thống EVN, P2P giá cố định và P2P Blockchain Đấu giá kép.")

    doc.add_heading("6.3. Cơ sở lý thuyết đề tài", level=2)
    for item in [
        "Lý thuyết Công nghệ Chuỗi khối (Blockchain), cấu trúc cây Merkle, chữ ký số ECDSA, Máy ảo Ethereum (EVM) và các cơ chế đồng thuận (PoS, PoA, PBFT).",
        "Lý thuyết Hợp đồng thông minh (Smart Contract), ngôn ngữ Solidity, chuẩn token ERC-20 và cơ chế khóa ký quỹ nguyên tử (Atomic Token Escrow).",
        "Lý thuyết Trò chơi và Thiết kế Cơ chế Đấu giá kép (Double Auction Theory) trong phân bổ tài nguyên năng lượng.",
        "Lý thuyết Lưới điện thông minh (Smart Grid), Vi lưới điện (Microgrid), Nguồn năng lượng phân tán (Solar PV, BESS) và Hạ tầng đo đếm công tơ thông minh (AMI / Blockchain Oracle).",
    ]:
        add_bullet(doc, "", item)

    doc.add_heading("7. DỰ KIẾN NỘI DUNG, KẾ HOẠCH NGHIÊN CỨU", level=1)
    add_styled_table(
        doc,
        ["TT", "Nội dung thực hiện", "Người thực hiện", "Thời gian", "Kết quả đạt được"],
        [
            ["1", "Nghiên cứu tổng quan Blockchain, P2P Energy & Smart Grid; khảo sát nền tảng Ethereum/L2/BSC/Fabric; xác định phạm vi đề tài.", "Nhóm nghiên cứu", "04/2026 – 05/2026", "Báo cáo tổng quan; Lựa chọn công nghệ Solidity/EVM; Đề cương chi tiết."],
            ["2", "Phân tích yêu cầu; thiết kế kiến trúc 4 lớp, hợp đồng thông minh, cơ chế Đấu giá kép & giao diện Web DApp.", "Nhóm nghiên cứu", "05/2026 – 06/2026", "Tài liệu đặc tả yêu cầu; Sơ đồ kiến trúc & luồng giao dịch; Thiết kế Smart Contract."],
            ["3", "Lập trình Smart Contracts (VNDEnergyToken & P2PEnergyMarket); xây dựng bộ dữ liệu 24h & module mô phỏng IoT Smart Meter.", "Nhóm nghiên cứu", "06/2026 – 07/2026", "Smart Contract vượt qua Unit Tests; Bộ dữ liệu 192 bản ghi; Module IoT Simulator."],
            ["4", "Tích hợp Smart Contract với IoT Gateway & Web DApp; hoàn thiện pipeline ký quỹ – đấu giá – thanh toán; kiểm thử tích hợp.", "Nhóm nghiên cứu", "07/2026 – 08/2026", "Hệ thống tích hợp chạy thông suốt thời gian thực; Biên bản kiểm thử tích hợp."],
            ["5", "Hoàn thiện Web DApp; tối ưu Gas; thực nghiệm 24h & mở rộng sổ lệnh; so sánh với mô hình truyền thống; viết Báo cáo tổng kết.", "Nhóm nghiên cứu", "08/2026 – 10/2026", "Phần mềm Web DApp hoàn chỉnh; Số liệu & biểu đồ thực nghiệm; Báo cáo tổng kết NCKH."],
        ],
    )

    doc.add_heading("8. DỰ KIẾN KẾT QUẢ VÀ ĐỊA CHỈ ỨNG DỤNG", level=1)
    add_p(
        doc,
        "Kết quả đạt được gồm: (1) Bộ hợp đồng thông minh giao dịch năng lượng P2P và token thanh toán VNDT; (2) Phần mềm thử nghiệm EPU SmartGrid P2P Web DApp tích hợp mô phỏng công tơ thông minh IoT; (3) Bộ dữ liệu vi lưới điện Việt Nam 24 khung giờ và bộ kết quả đối sánh kinh tế – kỹ thuật; (4) Báo cáo tổng kết NCKH sinh viên hoàn chỉnh. Địa chỉ ứng dụng: Khoa Công nghệ thông tin và các khoa chuyên ngành Điện – Trường Đại học Điện lực (phục vụ giảng dạy, nghiên cứu thực nghiệm) và các dự án thí điểm vi lưới điện cộng đồng, khu công nghiệp xanh tại Việt Nam."
    )

    out_path = "f:/NCKH/docs/De_Cuong_Thuyet_Minh_NCKH_Chuan_Hoa.docx"
    doc.save(out_path)
    print(f"Saved: {out_path}")


if __name__ == "__main__":
    build_final_report_docx()
    build_proposal_docx()
