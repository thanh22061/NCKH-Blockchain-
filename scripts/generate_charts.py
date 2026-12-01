"""
Sinh 5 biểu đồ học thuật độ phân giải cao (300 DPI) bằng Tiếng Việt từ dữ liệu thực nghiệm EVM
phục vụ chèn vào Báo cáo Tổng kết Nghiên cứu Khoa học Sinh viên (.docx).
"""
import json
import os
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as patches

plt.rcParams["font.sans-serif"] = ["Segoe UI", "Arial", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False

OUT_DIR = "f:/NCKH/docs/figures"
os.makedirs(OUT_DIR, exist_ok=True)


def draw_architecture_diagram():
    fig, ax = plt.subplots(figsize=(11, 6.4), dpi=300)
    ax.set_xlim(0, 11)
    ax.set_ylim(0, 6.8)
    ax.axis("off")

    layers = [
        (0.5, 5.15, 10.0, 1.25, "#E0F2FE", "#0284C7", "LỚP 4: GIAO DIỆN NGƯỜI DÙNG & ỨNG DỤNG PHI TẬP TRUNG (WEB DAPP LAYER)",
         ["Bảng điều khiển Vi lưới điện", "Đặt lệnh Mua/Bán & Đấu giá", "Quản lý Ví VNDT / MetaMask", "Tra cứu Sổ cái & Hiệu quả"]),
        (0.5, 3.55, 10.0, 1.25, "#FEF3C7", "#D97706", "LỚP 3: CƠ CHẾ THỊ TRƯỜNG & THUẬT TOÁN KHỚP LỆNH (MARKET MECHANISM LAYER)",
         ["Sổ lệnh Phi tập trung (Bids/Asks)", "Đấu giá kép Định kỳ (Double Auction)", "Định giá Cân bằng P_clear", "Khớp lệnh Trực tiếp P2P"]),
        (0.5, 1.95, 10.0, 1.25, "#DCFCE7", "#059669", "LỚP 2: NỀN TẢNG BLOCKCHAIN & HỢP ĐỒNG THÔNG MINH (BLOCKCHAIN & SMART CONTRACT)",
         ["P2PEnergyMarket.sol", "VNDEnergyToken (ERC-20)", "Ký quỹ Tự động (Token Escrow)", "Cổng Xác thực IoT Oracle"]),
        (0.5, 0.35, 10.0, 1.25, "#F3E8FF", "#7C3AED", "LỚP 1: VẬT LÝ VI LƯỚI ĐIỆN & CÔNG TƠ THÔNG MINH (PHYSICAL MICROGRID & IOT LAYER)",
         ["Điện mặt trời mái nhà (PV)", "Hệ thống lưu trữ BESS", "Công tơ điện thông minh IoT", "Phụ tải Hộ dân & SME / Lưới EVN"]),
    ]

    for x, y, w, h, bg, border, title, boxes in layers:
        rect = patches.FancyBboxPatch(
            (x, y), w, h, boxstyle="round,pad=0.06,rounding_size=0.12",
            facecolor=bg, edgecolor=border, linewidth=1.8
        )
        ax.add_patch(rect)
        ax.text(x + 0.22, y + h - 0.28, title, fontsize=9.8, fontweight="bold", color="#0F172A")

        bw = (w - 0.65) / 4
        for idx, btext in enumerate(boxes):
            bx = x + 0.18 + idx * (bw + 0.10)
            by = y + 0.14
            sub = patches.FancyBboxPatch(
                (bx, by), bw, 0.62, boxstyle="round,pad=0.03,rounding_size=0.08",
                facecolor="white", edgecolor=border, linewidth=1.0
            )
            ax.add_patch(sub)
            ax.text(bx + bw / 2, by + 0.31, btext, ha="center", va="center", fontsize=8.3, fontweight="semibold", color="#1E293B")

    # Arrows between layers
    for y_start in [1.62, 3.22, 4.82]:
        ax.annotate(
            "", xy=(3.8, y_start + 0.31), xytext=(3.8, y_start),
            arrowprops=dict(arrowstyle="<->", color="#334155", lw=1.8)
        )
        ax.annotate(
            "", xy=(7.2, y_start + 0.31), xytext=(7.2, y_start),
            arrowprops=dict(arrowstyle="<->", color="#334155", lw=1.8)
        )

    ax.set_title("Kiến trúc Hệ thống Giao dịch Năng lượng Ngang hàng (P2P) 4 Lớp trên Nền tảng Blockchain",
                 fontsize=12, fontweight="bold", pad=8, color="#0F172A")
    plt.tight_layout()
    plt.savefig(f"{OUT_DIR}/fig1_architecture.png", dpi=300)
    plt.close()


def draw_benchmark_charts():
    with open("f:/NCKH/data/benchmark_results.json", "r", encoding="utf-8") as f:
        bm = json.load(f)

    hourly = bm["hourlyResults"]
    hours = [h["hour"] for h in hourly]
    prod = [h["totalProducedKwh"] for h in hourly]
    cons = [h["totalConsumedKwh"] for h in hourly]
    p2p = [h["p2pTradedKwh"] for h in hourly]

    # Figure 2: 24h Energy Generation, Consumption & P2P Matching
    fig, ax = plt.subplots(figsize=(10.2, 4.8), dpi=300)
    ax.plot(hours, prod, marker="o", lw=2.3, color="#F59E0B", label="Tổng công suất phát Solar + BESS (kWh)")
    ax.plot(hours, cons, marker="s", lw=2.3, color="#0284C7", label="Tổng phụ tải tiêu thụ toàn vi lưới (kWh)")
    ax.bar(hours, p2p, width=0.58, alpha=0.78, color="#10B981", label="Sản lượng khớp lệnh P2P nội khu (kWh)")
    ax.set_xticks(range(0, 24))
    ax.set_xticklabels([f"{h}h" for h in range(24)], fontsize=8.5)
    ax.set_ylabel("Điện năng (kWh)", fontsize=10, fontweight="bold")
    ax.set_xlabel("Khung giờ vận hành trong ngày (00:00 - 23:00)", fontsize=10, fontweight="bold")
    ax.set_title("Biểu đồ Vận hành 24 Giờ: Sản lượng Phát DER, Phụ tải Tiêu thụ và Điện năng Khớp lệnh P2P",
                 fontsize=11.5, fontweight="bold")
    ax.grid(axis="y", linestyle="--", alpha=0.45)
    ax.legend(loc="upper left", frameon=True)
    plt.tight_layout()
    plt.savefig(f"{OUT_DIR}/fig2_24h_energy_profile.png", dpi=300)
    plt.close()

    # Figure 3: Clearing Price Trajectory vs EVN Tariffs
    active_hours = [h["hour"] for h in hourly if h["clearingPriceVnd"] > 0]
    clearing_prices = [h["clearingPriceVnd"] for h in hourly if h["clearingPriceVnd"] > 0]

    fig, ax = plt.subplots(figsize=(9.8, 4.5), dpi=300)
    ax.axhline(2927, color="#EF4444", linestyle="--", lw=2.0, label="Giá bán lẻ điện bậc cao tham chiếu EVN (2.927 VNĐ/kWh)")
    ax.plot(active_hours, clearing_prices, marker="D", lw=2.5, color="#059669",
            label="Giá thanh toán cân bằng Đấu giá kép P_clear (VNĐ/kWh)")
    ax.axhline(1698, color="#6366F1", linestyle="-.", lw=2.0, label="Giá mua điện mặt trời dư tham chiếu FiT (1.698 VNĐ/kWh)")
    ax.fill_between(active_hours, 1698, clearing_prices, color="#FDE68A", alpha=0.35, label="Vùng lợi nhuận tăng thêm của Prosumer")
    ax.fill_between(active_hours, clearing_prices, 2927, color="#BBF7D0", alpha=0.35, label="Vùng chi phí tiết kiệm của Consumer")
    ax.set_ylim(1400, 3250)
    ax.set_xticks(active_hours)
    ax.set_xticklabels([f"{h}:00" for h in active_hours], fontsize=8.8)
    ax.set_ylabel("Đơn giá điện (VNĐ/kWh)", fontsize=10, fontweight="bold")
    ax.set_xlabel("Các khung giờ có giao dịch năng lượng P2P", fontsize=10, fontweight="bold")
    ax.set_title("Biến thiên Giá Khớp lệnh Đấu giá kép (P_clear) so với Biểu giá Tham chiếu Truyền thống",
                 fontsize=11.3, fontweight="bold")
    ax.grid(True, linestyle="--", alpha=0.4)
    ax.legend(loc="lower right", fontsize=8.5)
    plt.tight_layout()
    plt.savefig(f"{OUT_DIR}/fig3_clearing_price_band.png", dpi=300)
    plt.close()

    # Figure 4: Economic Comparison Bar Chart
    eco = bm["economicComparison24h"]
    categories = ["Chi phí Mua điện\n(Người tiêu thụ)", "Doanh thu Bán điện dư\n(Hộ Prosumer Solar)"]
    trad_vals = [eco["traditional"]["buyerCostVnd"] / 1000, eco["traditional"]["sellerRevenueVnd"] / 1000]
    fixed_vals = [eco["fixedPriceP2P"]["buyerCostVnd"] / 1000, eco["fixedPriceP2P"]["sellerRevenueVnd"] / 1000]
    da_vals = [eco["doubleAuctionP2P"]["buyerCostVnd"] / 1000, eco["doubleAuctionP2P"]["sellerRevenueVnd"] / 1000]

    x = [0, 1]
    w = 0.24
    fig, ax = plt.subplots(figsize=(8.8, 4.6), dpi=300)
    b1 = ax.bar([i - w for i in x], trad_vals, width=w, color="#94A3B8", label="Mô hình Tập trung Truyền thống")
    b2 = ax.bar(x, fixed_vals, width=w, color="#38BDF8", label="Mô hình P2P Giá cố định")
    b3 = ax.bar([i + w for i in x], da_vals, width=w, color="#10B981", label="P2P Blockchain Đấu giá kép (Đề xuất)")

    for bars in [b1, b2, b3]:
        for bar in bars:
            val = bar.get_height()
            ax.text(bar.get_x() + bar.get_width() / 2, val + 15, f"{val:,.0f}k",
                    ha="center", va="bottom", fontsize=8.5, fontweight="bold")

    ax.set_xticks(x)
    ax.set_xticklabels(categories, fontsize=10, fontweight="bold")
    ax.set_ylabel("Giá trị quy đổi trong 24 giờ (Nghìn VNĐ)", fontsize=10, fontweight="bold")
    ax.set_title("So sánh Hiệu quả Kinh tế Ngày giữa Mô hình Truyền thống và P2P Blockchain",
                 fontsize=11.3, fontweight="bold")
    ax.set_ylim(0, max(trad_vals + da_vals) * 1.18)
    ax.grid(axis="y", linestyle="--", alpha=0.4)
    ax.legend()
    plt.tight_layout()
    plt.savefig(f"{OUT_DIR}/fig4_economic_comparison.png", dpi=300)
    plt.close()

    # Figure 5: Scalability (Gas & Latency vs Order Book Size)
    sc = bm["scalabilityResults"]
    n_orders = [s["totalOrders"] for s in sc]
    gas_k = [s["auctionGasUsed"] / 1000 for s in sc]
    lat_ms = [s["matchLatencyMs"] for s in sc]

    fig, ax1 = plt.subplots(figsize=(9.0, 4.5), dpi=300)
    bars = ax1.bar([str(n) for n in n_orders], gas_k, width=0.48, color="#6366F1", alpha=0.82, label="Gas vòng Đấu giá kép (Nghìn Gas)")
    ax1.set_xlabel("Quy mô Sổ lệnh Chờ khớp N (Tổng lệnh Mua + Bán)", fontsize=10, fontweight="bold")
    ax1.set_ylabel("Chi phí Gas thực thi (Nghìn đơn vị Gas)", fontsize=10, fontweight="bold", color="#4F46E5")

    ax2 = ax1.twinx()
    ax2.plot([str(n) for n in n_orders], lat_ms, color="#F59E0B", marker="o", lw=2.5, label="Thời gian khớp lệnh & ghi khối (ms)")
    ax2.set_ylabel("Độ trễ thực thi khớp lệnh (ms)", fontsize=10, fontweight="bold", color="#D97706")

    for bar in bars:
        h = bar.get_height()
        ax1.text(bar.get_x() + bar.get_width() / 2, h + 18, f"{h:,.0f}k", ha="center", fontsize=8.3, color="#312E81", fontweight="bold")

    ax1.set_title("Đánh giá Khả năng Mở rộng: Chi phí Gas và Độ trễ Khớp lệnh theo Quy mô Sổ lệnh",
                  fontsize=11.2, fontweight="bold")
    ax1.grid(axis="y", linestyle="--", alpha=0.35)
    plt.tight_layout()
    plt.savefig(f"{OUT_DIR}/fig5_scalability_gas_latency.png", dpi=300)
    plt.close()

    print("Successfully generated 5 academic charts in f:/NCKH/docs/figures/")


if __name__ == "__main__":
    draw_architecture_diagram()
    draw_benchmark_charts()
