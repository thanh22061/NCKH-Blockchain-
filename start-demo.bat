@echo off
chcp 65001 >nul
title EPU SmartGrid P2P - Khoi dong He thong Demo Blockchain & IoT
echo ===========================================================================
echo   HE THONG GIAO DICH NANG LUONG NGANG HANG (P2P) TREN BLOCKCHAIN - EPU
echo ===========================================================================
echo.
cd /d "%~dp0"

echo [1/4] Khoi dong Local Ethereum Blockchain Node (Hardhat Port 8545)...
start "1. Hardhat Blockchain Node (8545)" cmd /k "cd /d "%~dp0" && npm run chain"

echo Dang doi Local Blockchain Node (127.0.0.1:8545) khoi dong...
powershell -NoProfile -Command "for ($i=0; $i -lt 30; $i++) { try { $null = Invoke-RestMethod -Uri 'http://127.0.0.1:8545' -Method Post -ContentType 'application/json' -Body '{\"jsonrpc\":\"2.0\",\"method\":\"eth_chainId\",\"params\":[],\"id\":1}' -TimeoutSec 1; break } catch { Start-Sleep -Seconds 1 } }"

echo [2/4] Trien khai Smart Contracts (VNDEnergyToken & P2PEnergyMarket) va nap du lieu IoT...
call npm run deploy
if errorlevel 1 (
    echo Loi trien khai Smart Contract! Dang thu lai sau 3 giay...
    timeout /t 3 /nobreak >nul
    call npm run deploy
)

echo [3/4] Khoi dong Cong IoT Smart Meter Simulator Gateway (Port 3001)...
start "2. IoT Smart Meter Gateway (3001)" cmd /k "cd /d "%~dp0" && npm run iot"

echo [4/4] Khoi dong Giao dien Web DApp (Vite Port 5173)...
start "3. Web DApp Frontend (5173)" cmd /k "cd /d "%~dp0" && npm run web"

timeout /t 3 /nobreak >nul
start http://127.0.0.1:5173

echo.
echo ===========================================================================
echo   DA KHOI DONG THANH CONG TOAN BO HE THONG!
echo   - Giao dien Web DApp   : http://127.0.0.1:5173
echo   - IoT Smart Meter API  : http://127.0.0.1:3001/api/health
echo   - Ethereum JSON-RPC    : http://127.0.0.1:8545 (Chain ID: 31337)
echo ===========================================================================
pause
