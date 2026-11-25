@echo off
title SPK Predictive Maintenance - Online Server
cd /d "%~dp0"

echo =====================================================================
echo    SISTEM PENDUKUNG KEPUTUSAN PREDIKTIF MESIN INDUSTRI
echo               ONLINE DENGAN CLOUDFLARE TUNNEL
echo =====================================================================
echo.
echo [1/2] Menjalankan server aplikasi (FastAPI)...
start "SPK Backend (Uvicorn)" /min ".\.venv\Scripts\python.exe" -m uvicorn backend.app:app --host 127.0.0.1 --port 8000

echo Menunggu server aktif...
timeout /t 3 /nobreak >nul

echo [2/2] Menghubungkan ke Cloudflare Tunnel publik...
echo.
echo =====================================================================
echo  Tautan publik HTTPS Anda akan muncul di bawah ini:
echo  (Cari tautan berakhiran: .trycloudflare.com)
echo  Bagikan tautan tersebut ke dosen atau buka dari HP Anda!
echo =====================================================================
echo.

.\cloudflared.exe tunnel --url http://127.0.0.1:8000
pause
