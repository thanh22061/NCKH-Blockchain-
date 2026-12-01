"""
Sinh bộ dữ liệu mô phỏng Vi lưới điện Cộng đồng tại Việt Nam (24 khung giờ, 8 thành viên)
Phục vụ kiểm thử IoT Smart Meter & thực nghiệm Giao dịch Năng lượng P2P trên Blockchain.
"""
import csv
import json
import math
import os
import random

random.seed(42)

PARTICIPANTS = [
    {
        "index": 1,
        "name": "Hộ gia đình Nguyễn Văn An (Solar 12kWp)",
        "shortName": "Hộ Solar A (12kWp)",
        "meterId": "SM-EPU-001",
        "role": 2,  # Prosumer
        "roleLabel": "Prosumer (Điện mặt trời mái nhà)",
        "capacityWp": 12000,
        "bessCapacityWh": 0,
        "baseLoadWh": 950,
        "peakType": "residential",
        "askPriceBase": 1980,
        "bidPriceBase": 2550,
    },
    {
        "index": 2,
        "name": "Hộ gia đình Trần Minh Tuấn (Solar 15kWp + BESS 20kWh)",
        "shortName": "Hộ Solar+BESS B (15kWp)",
        "meterId": "SM-EPU-002",
        "role": 3,  # SolarPlusBESS
        "roleLabel": "Prosumer (Solar + Lưu trữ BESS)",
        "capacityWp": 15000,
        "bessCapacityWh": 20000,
        "baseLoadWh": 1100,
        "peakType": "residential",
        "askPriceBase": 2080,
        "bidPriceBase": 2600,
    },
    {
        "index": 3,
        "name": "Trường Mầm non Ánh Dương (Solar 20kWp)",
        "shortName": "Trường học Solar C (20kWp)",
        "meterId": "SM-EPU-003",
        "role": 2,
        "roleLabel": "Prosumer (Tổ chức có Solar)",
        "capacityWp": 20000,
        "bessCapacityWh": 0,
        "baseLoadWh": 1600,
        "peakType": "school",
        "askPriceBase": 1920,
        "bidPriceBase": 2500,
    },
    {
        "index": 4,
        "name": "Hộ gia đình Lê Thị Hương (Solar 8kWp + BESS 10kWh)",
        "shortName": "Hộ Solar+BESS D (8kWp)",
        "meterId": "SM-EPU-004",
        "role": 3,
        "roleLabel": "Prosumer (Solar + Lưu trữ BESS)",
        "capacityWp": 8000,
        "bessCapacityWh": 10000,
        "baseLoadWh": 800,
        "peakType": "residential",
        "askPriceBase": 2050,
        "bidPriceBase": 2580,
    },
    {
        "index": 5,
        "name": "Xưởng Cơ khí Chính xác Thành Đạt",
        "shortName": "Xưởng Cơ khí E",
        "meterId": "SM-EPU-005",
        "role": 1,  # Consumer
        "roleLabel": "Consumer (Sản xuất nhỏ)",
        "capacityWp": 0,
        "bessCapacityWh": 0,
        "baseLoadWh": 3800,
        "peakType": "workshop",
        "askPriceBase": 2200,
        "bidPriceBase": 2780,
    },
    {
        "index": 6,
        "name": "Cửa hàng Tiện lợi 24/7 WinMini",
        "shortName": "Cửa hàng 24/7 F",
        "meterId": "SM-EPU-006",
        "role": 1,
        "roleLabel": "Consumer (Kinh doanh thương mại)",
        "capacityWp": 0,
        "bessCapacityWh": 0,
        "baseLoadWh": 2900,
        "peakType": "commercial",
        "askPriceBase": 2250,
        "bidPriceBase": 2850,
    },
    {
        "index": 7,
        "name": "Văn phòng Công nghệ GreenTech Hub",
        "shortName": "Văn phòng IT G",
        "meterId": "SM-EPU-007",
        "role": 1,
        "roleLabel": "Consumer (Văn phòng SME)",
        "capacityWp": 0,
        "bessCapacityWh": 0,
        "baseLoadWh": 3200,
        "peakType": "office",
        "askPriceBase": 2200,
        "bidPriceBase": 2720,
    },
    {
        "index": 8,
        "name": "Hộ gia đình Phạm Quốc Bảo (Tiêu dùng sinh hoạt + Sạc EV)",
        "shortName": "Hộ Sinh hoạt + EV H",
        "meterId": "SM-EPU-008",
        "role": 1,
        "roleLabel": "Consumer (Hộ gia đình + EV)",
        "capacityWp": 0,
        "bessCapacityWh": 0,
        "baseLoadWh": 1400,
        "peakType": "ev_home",
        "askPriceBase": 2150,
        "bidPriceBase": 2660,
    },
]


def solar_irradiance_factor(hour: int) -> float:
    """Hệ số bức xạ mặt trời điển hình tại Việt Nam theo giờ (6h - 18h)."""
    if hour < 6 or hour >= 18:
        return 0.0
    # Đỉnh bức xạ lúc 12h00 - 12h30
    x = (hour - 6) / 12.0 * math.pi
    cloud_noise = random.uniform(0.92, 1.04)
    return max(0.0, (math.sin(x) ** 1.35) * 0.86 * cloud_noise)


def load_multiplier(peak_type: str, hour: int) -> float:
    if peak_type == "residential":
        if 6 <= hour <= 8:
            return 1.35
        if 11 <= hour <= 13:
            return 1.25
        if 18 <= hour <= 22:
            return 1.85
        if 0 <= hour <= 5:
            return 0.55
        return 0.85
    if peak_type == "school":
        if 7 <= hour <= 11:
            return 1.40
        if 13 <= hour <= 16:
            return 1.30
        return 0.35
    if peak_type == "workshop":
        if 8 <= hour <= 17:
            return 1.65
        if 18 <= hour <= 20:
            return 0.95
        return 0.30
    if peak_type == "commercial":
        if 9 <= hour <= 22:
            return 1.35
        return 0.80
    if peak_type == "office":
        if 8 <= hour <= 18:
            return 1.60
        return 0.35
    if peak_type == "ev_home":
        if 18 <= hour <= 23:
            return 2.10
        if 11 <= hour <= 14:
            return 1.30
        return 0.65
    return 1.0


def main():
    os.makedirs("f:/NCKH/data", exist_ok=True)
    bess_soc = {p["meterId"]: 55 for p in PARTICIPANTS}
    hourly_slots = []
    csv_rows = []

    for hour in range(24):
        irr = solar_irradiance_factor(hour)
        slot_readings = []
        for p in PARTICIPANTS:
            raw_solar_wh = int(round(p["capacityWp"] * irr))
            raw_load_wh = int(round(p["baseLoadWh"] * load_multiplier(p["peakType"], hour) * random.uniform(0.94, 1.06)))

            # Mô phỏng xả BESS hỗ trợ chiều tối (17h-21h) cho hộ SolarPlusBESS
            bess_discharge_wh = 0
            soc = bess_soc[p["meterId"]]
            if p["bessCapacityWh"] > 0:
                if raw_solar_wh > raw_load_wh and soc < 92:
                    charge_wh = min(int((raw_solar_wh - raw_load_wh) * 0.30), int((95 - soc) / 100 * p["bessCapacityWh"]))
                    soc = min(95, soc + int(round(charge_wh / p["bessCapacityWh"] * 100)))
                elif 17 <= hour <= 21 and soc > 25:
                    bess_discharge_wh = min(2800, int((soc - 20) / 100 * p["bessCapacityWh"] * 0.45))
                    soc = max(20, soc - int(round(bess_discharge_wh / p["bessCapacityWh"] * 100)))
                bess_soc[p["meterId"]] = soc
            else:
                soc = 0

            effective_produced_wh = raw_solar_wh + bess_discharge_wh
            net_wh = effective_produced_wh - raw_load_wh
            voltage_deciv = random.randint(2185, 2235)

            # Giá chào bán / đặt mua linh hoạt theo khung giờ thấp điểm - bình thường - cao điểm
            peak_bonus = 180 if (9 <= hour <= 11 or 17 <= hour <= 20) else 0
            suggested_ask = min(3100, p["askPriceBase"] + peak_bonus + random.randint(-40, 50))
            suggested_bid = min(3250, p["bidPriceBase"] + peak_bonus + random.randint(-40, 60))

            reading = {
                "hour": hour,
                "timeLabel": f"{hour:02d}:00",
                "participantIndex": p["index"],
                "meterId": p["meterId"],
                "shortName": p["shortName"],
                "producedWh": effective_produced_wh,
                "solarWh": raw_solar_wh,
                "bessDischargeWh": bess_discharge_wh,
                "consumedWh": raw_load_wh,
                "netWh": net_wh,
                "batterySocPct": soc,
                "voltageDeciV": voltage_deciv,
                "suggestedAskVnd": suggested_ask,
                "suggestedBidVnd": suggested_bid,
            }
            slot_readings.append(reading)
            csv_rows.append(reading)

        hourly_slots.append(
            {
                "hour": hour,
                "timeLabel": f"{hour:02d}:00 - {(hour + 1) % 24:02d}:00",
                "irradianceFactor": round(irr, 3),
                "totalProducedKwh": round(sum(r["producedWh"] for r in slot_readings) / 1000, 2),
                "totalConsumedKwh": round(sum(r["consumedWh"] for r in slot_readings) / 1000, 2),
                "readings": slot_readings,
            }
        )

    dataset = {
        "metadata": {
            "title": "Bộ dữ liệu mô phỏng Vi lưới điện Cộng đồng tại Việt Nam (8 thành viên, 24 khung giờ)",
            "unitEnergy": "Wh",
            "unitPrice": "VND/kWh",
            "evnFitRefVnd": 1698,
            "evnRetailAvgRefVnd": 2927,
            "evnTieredTariffVnd": [1893, 1956, 2271, 2860, 3197, 3302],
        },
        "participants": PARTICIPANTS,
        "hourlySlots": hourly_slots,
    }

    with open("f:/NCKH/data/microgrid_dataset_vn.json", "w", encoding="utf-8") as f:
        json.dump(dataset, f, ensure_ascii=False, indent=2)

    with open("f:/NCKH/data/microgrid_dataset_vn.csv", "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(csv_rows[0].keys()))
        writer.writeheader()
        writer.writerows(csv_rows)

    print(f"Generated dataset successfully: {len(PARTICIPANTS)} participants x 24h = {len(csv_rows)} records.")


if __name__ == "__main__":
    main()
