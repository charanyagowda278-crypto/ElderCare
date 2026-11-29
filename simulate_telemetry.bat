@echo off
title CareGuard IoT - ESP32 Hardware Simulator
echo ========================================================
echo   Launching ESP32 IoT Live Telemetry Stream Simulator...
echo   Target Endpoint: POST http://localhost:8000/api/sensor-data
echo ========================================================
python hardware/esp32_simulator.py --scenario normal
pause
