# Hardware Setup & Pinout Wiring Guide

## 1. Overview
The hardware subsystem continuously measures vital signs (Heart Rate, SpO2) and kinematics (3-axis acceleration and angular rate), performs initial edge filtering, detects fall shock events, and packages the data into JSON payloads sent over Wi-Fi to the FastAPI server (`POST /api/sensor-data`).

---

## 2. Component Bill of Materials (BOM)
| Component | Function | Interface / Pins | Operating Voltage |
| :--- | :--- | :--- | :--- |
| **ESP32 Dev Module** | Microcontroller + Wi-Fi Gateway | Dual Core, 240MHz, 4MB Flash | 3.3V / 5V USB |
| **MAX30102** | Optical Pulse Oximeter & Heart Rate | I2C (SDA, SCL, INT, VIN, GND) | 3.3V |
| **MPU6050** | 3-Axis Accelerometer & Gyroscope | I2C (SDA, SCL, INT, VCC, GND) | 3.3V - 5V |
| **DHT11 / DHT22** | Body / Environmental Temperature | Single-bus Digital (DATA, VCC, GND) | 3.3V - 5V |
| **10kΩ Resistor** | Pull-up resistor for DHT Data line | Resistor | N/A |
| **Breadboard & Jumper Wires** | Prototyping & Connections | Male-to-Male / Male-to-Female | N/A |

---

## 3. Circuit Wiring & Pin Mapping Table

| Sensor Pin | ESP32 Pin | Wire Color Code | Notes |
| :--- | :--- | :--- | :--- |
| **MAX30102 VIN** | ESP32 `3V3` | Red | 3.3V DC Power Rail |
| **MAX30102 GND** | ESP32 `GND` | Black | Common Ground |
| **MAX30102 SDA** | ESP32 `GPIO 21` | Blue | Shared I2C Data Bus |
| **MAX30102 SCL** | ESP32 `GPIO 22` | Yellow | Shared I2C Clock Bus |
| **MPU6050 VCC** | ESP32 `3V3` | Red | 3.3V DC Power Rail |
| **MPU6050 GND** | ESP32 `GND` | Black | Common Ground |
| **MPU6050 SDA** | ESP32 `GPIO 21` | Blue | Shared I2C Data Bus (Connected with MAX30102) |
| **MPU6050 SCL** | ESP32 `GPIO 22` | Yellow | Shared I2C Clock Bus (Connected with MAX30102) |
| **DHT11/22 VCC** | ESP32 `3V3` | Red | 3.3V DC Power Rail |
| **DHT11/22 GND** | ESP32 `GND` | Black | Common Ground |
| **DHT11/22 DATA**| ESP32 `GPIO 4` | Green | Pull-up 10k resistor connected between DATA and 3V3 |

> **Note on Shared I2C Bus:** Both MPU6050 and MAX30102 communicate over the same standard I2C pins (`GPIO 21` and `GPIO 22`). They do not conflict because they have distinct 7-bit I2C addresses (`0x68` for MPU6050 and `0x57` for MAX30102).

---

## 4. Arduino IDE Setup Instructions

1. **Install Arduino IDE:**
   - Download Arduino IDE 2.x from [arduino.cc](https://www.arduino.cc/en/software).
2. **Add ESP32 Board Package:**
   - Go to `File -> Preferences`.
   - In **Additional boards manager URLs**, add:  
     `https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json`
   - Open `Tools -> Board -> Boards Manager`, search for **esp32** by Espressif Systems and click **Install**.
3. **Install Required Libraries:**
   - Open `Tools -> Manage Libraries...` and install:
     - `ArduinoJson` by Benoit Blanchon (Version 6.x or 7.x)
     - `Adafruit MPU6050` by Adafruit
     - `Adafruit Unified Sensor` by Adafruit
     - `SparkFun MAX3010x Pulse and Proximity Sensor Library` by SparkFun Electronics
     - `DHT sensor library` by Adafruit
4. **Configure Sketch Parameters:**
   - Open `hardware/esp32_firmware/esp32_firmware.ino`.
   - Update `WIFI_SSID` and `WIFI_PASSWORD`.
   - Find your laptop's local IP address:
     - On Windows, open PowerShell and type `ipconfig`.
     - Look for **IPv4 Address** (e.g. `192.168.1.100`).
     - Set `SERVER_ENDPOINT` = `"http://192.168.1.100:8000/api/sensor-data"`.
5. **Upload & Test:**
   - Select Board: `DOIT ESP32 DEVKIT V1` (or your ESP32 model).
   - Select the COM Port.
   - Click **Upload** (Hold `BOOT` button on ESP32 if upload stays on `Connecting......`).
   - Open **Serial Monitor** at **115200 baud** to observe sensor readings and HTTP 200 confirmations!
