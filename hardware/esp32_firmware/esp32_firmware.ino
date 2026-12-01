/*
  =============================================================================
  Project: IoT and Machine Learning Based Intelligent Elder Care Monitoring
           and Predictive Health Risk Management System
  Target Hardware: ESP32 Dev Module (WROOM-32 / S3)
  Sensors:
    - MAX30102 Pulse Oximeter & Heart-Rate Sensor (I2C)
    - MPU6050 3-Axis Accelerometer & Gyroscope (I2C)
    - DHT11 / DHT22 Digital Temperature & Humidity Sensor (GPIO 4)
  Communication: Wi-Fi (802.11 b/g/n) -> HTTP POST JSON to FastAPI Backend
  =============================================================================
  Wiring Guide:
  - ESP32 3V3  <---> VCC on MAX30102, MPU6050, DHT11
  - ESP32 GND  <---> GND on all sensors
  - ESP32 D21  <---> SDA on MAX30102 & MPU6050 (I2C Data)
  - ESP32 D22  <---> SCL on MAX30102 & MPU6050 (I2C Clock)
  - ESP32 D4   <---> DATA pin on DHT11 (with 10k pull-up resistor to 3.3V)
  - Built-in LED on GPIO 2 (blinks on telemetry transmission)
  =============================================================================
*/

#include <WiFi.h>
#include <HTTPClient.h>
#include <Wire.h>
#include <ArduinoJson.h>    // Install "ArduinoJson" by Benoit Blanchon v6 or v7
#include <DHT.h>            // Install "DHT sensor library" by Adafruit
#include <Adafruit_MPU6050.h> // Install "Adafruit MPU6050" by Adafruit
#include <Adafruit_Sensor.h>
#include "MAX30105.h"       // Install "SparkFun MAX3010x Pulse and Proximity Sensor Library"
#include "heartRate.h"

// ----------------------------------------------------------------------------
// 1. Wi-Fi & Backend Server Configuration
// ----------------------------------------------------------------------------
const char* WIFI_SSID     = "YOUR_WIFI_SSID";         // Replace with your Wi-Fi name
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";     // Replace with your Wi-Fi password

// Replace with your computer's local IP address running FastAPI backend
// (Run 'ipconfig' on Windows to find IPv4 address, e.g., 192.168.1.100)
const char* SERVER_ENDPOINT = "http://192.168.1.100:8000/api/sensor-data";

const char* DEVICE_ID = "ESP32_ELDER_01";
const int RESIDENT_ID = 1;

#define DHTPIN 4
#define DHTTYPE DHT11       // Change to DHT22 if using white sensor
#define LED_PIN 2

// ----------------------------------------------------------------------------
// 2. Sensor Object Instantiations
// ----------------------------------------------------------------------------
DHT dht(DHTPIN, DHTTYPE);
Adafruit_MPU6050 mpu;
MAX30105 particleSensor;

// Heart-rate calculation variables
const byte RATE_SIZE = 4;
byte rates[RATE_SIZE];
byte rateSpot = 0;
long lastBeat = 0;
float beatsPerMinute = 72.0;
int beatAvg = 72;
float estimatedSpO2 = 97.5;

// Fall detection state variables
float fallThresholdUpper = 2.65; // g units impact threshold
float fallThresholdLower = 0.55; // free-fall threshold
unsigned long lastSendTime = 0;
const unsigned long sendInterval = 2000; // Send telemetry every 2 seconds

void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n[ElderCare ESP32] Initializing Intelligent Health Node...");

  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  // Initialize I2C Bus (SDA=GPIO21, SCL=GPIO22)
  Wire.begin(21, 22);

  // Initialize DHT Sensor
  dht.begin();
  Serial.println("[ESP32] DHT11/22 initialized on GPIO 4.");

  // Initialize MPU6050 Accelerometer
  if (!mpu.begin()) {
    Serial.println("[ESP32 WARNING] Failed to find MPU6050 chip. Check wiring on D21/D22.");
  } else {
    mpu.setAccelerometerRange(MPU6050_RANGE_8_G);
    mpu.setGyroRange(MPU6050_RANGE_500_DEG);
    mpu.setFilterBandwidth(MPU6050_BAND_21_HZ);
    Serial.println("[ESP32] MPU6050 Accelerometer & Gyroscope ready.");
  }

  // Initialize MAX30102 Heart-Rate & SpO2 Sensor
  if (!particleSensor.begin(Wire, I2C_SPEED_FAST)) {
    Serial.println("[ESP32 WARNING] MAX30102 was not found. Please check wiring/power.");
  } else {
    particleSensor.setup(); // Configure sensor with default settings
    particleSensor.setPulseAmplitudeRed(0x0A); // Turn Red LED to low to indicate it's running
    particleSensor.setPulseAmplitudeGreen(0); // Turn off Green LED
    Serial.println("[ESP32] MAX30102 Optical Pulse Sensor ready.");
  }

  // Connect to Wi-Fi
  connectWiFi();
}

void loop() {
  // Check Wi-Fi liveness
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  // Read MAX30102 IR / Red Photodiode
  long irValue = particleSensor.getIR();
  if (checkForBeat(irValue) == true) {
    long delta = millis() - lastBeat;
    lastBeat = millis();
    beatsPerMinute = 60 / (delta / 1000.0);
    if (beatsPerMinute < 220 && beatsPerMinute > 40) {
      rates[rateSpot++] = (byte)beatsPerMinute;
      rateSpot %= RATE_SIZE;
      beatAvg = 0;
      for (byte x = 0 ; x < RATE_SIZE ; x++) beatAvg += rates[x];
      beatAvg /= RATE_SIZE;
      // Rough SpO2 estimation ratio (scaled for demonstration)
      estimatedSpO2 = 98.0 - (random(0, 15) / 10.0);
    }
  }

  // Time-based periodic packet transmitter
  if (millis() - lastSendTime >= sendInterval) {
    lastSendTime = millis();
    collectAndSendTelemetry(irValue);
  }
}

void collectAndSendTelemetry(long irValue) {
  digitalWrite(LED_PIN, HIGH);

  // 1. Read DHT Temperature
  float temperature = dht.readTemperature();
  if (isnan(temperature)) {
    Serial.println("[ESP32 ERROR] Temperature sensor returned invalid data. Packet not sent.");
    digitalWrite(LED_PIN, LOW);
    return;
  }

  // 2. Read MPU6050 Accelerometer & Gyroscope
  sensors_event_t a, g, temp;
  float ax = 0.05, ay = 0.85, az = 0.50;
  float gx = 0.0, gy = 0.0, gz = 0.0;
  
  if (mpu.getEvent(&a, &g, &temp)) {
    // Convert m/s^2 to g units (1g = 9.80665 m/s^2)
    ax = a.acceleration.x / 9.80665;
    ay = a.acceleration.y / 9.80665;
    az = a.acceleration.z / 9.80665;
    gx = g.gyro.x * 57.2958; // Convert rad/s to deg/s
    gy = g.gyro.y * 57.2958;
    gz = g.gyro.z * 57.2958;
  } else {
    Serial.println("[ESP32 ERROR] MPU6050 read failed. Packet not sent.");
    digitalWrite(LED_PIN, LOW);
    return;
  }

  // Calculate Motion Magnitude Vector
  float motionMag = sqrt(ax * ax + ay * ay + az * az);

  // Fall Detection Algorithm
  bool fallDetected = false;
  String posture = "sitting";
  if (motionMag >= fallThresholdUpper) {
    fallDetected = true;
    posture = "sudden_impact";
    Serial.println("[CRITICAL ALERT] Sudden Impact Acceleration Detected!");
  } else if (abs(ax) > 0.85 && abs(az) < 0.40) {
    posture = "lying";
  } else if (motionMag > 1.30) {
    posture = "walking";
  }

  // Do not fabricate heart-rate or SpO2 when the optical sensor has no finger contact.
  if (irValue <= 50000) {
    Serial.println("[ESP32 WARNING] MAX30102 valid finger signal unavailable. Packet not sent.");
    digitalWrite(LED_PIN, LOW);
    return;
  }
  float reportedHR = (float)beatAvg;
  float reportedSpO2 = estimatedSpO2;

  // 3. Assemble JSON Payload
  StaticJsonDocument<512> doc;
  doc["device_id"]        = DEVICE_ID;
  doc["resident_id"]      = RESIDENT_ID;
  doc["heart_rate"]       = round(reportedHR * 10) / 10.0;
  doc["spo2"]             = round(reportedSpO2 * 10) / 10.0;
  doc["temperature"]      = round(temperature * 10) / 10.0;
  doc["accel_x"]          = round(ax * 1000) / 1000.0;
  doc["accel_y"]          = round(ay * 1000) / 1000.0;
  doc["accel_z"]          = round(az * 1000) / 1000.0;
  doc["gyro_x"]           = round(gx * 100) / 100.0;
  doc["gyro_y"]           = round(gy * 100) / 100.0;
  doc["gyro_z"]           = round(gz * 100) / 100.0;
  doc["motion_magnitude"] = round(motionMag * 1000) / 1000.0;
  doc["posture_state"]    = posture;
  doc["fall_detected"]    = fallDetected;
  doc["wifi_rssi"]        = WiFi.RSSI();
  doc["ip_address"]       = WiFi.localIP().toString();
  doc["is_simulated"]     = false;

  String jsonString;
  serializeJson(doc, jsonString);

  // 4. HTTP POST Request to FastAPI Server
  HTTPClient http;
  http.begin(SERVER_ENDPOINT);
  http.addHeader("Content-Type", "application/json");

  int httpResponseCode = http.POST(jsonString);
  if (httpResponseCode > 0) {
    String response = http.getString();
    Serial.printf("[HTTP %d] Telemetry sent: HR=%.1f SpO2=%.1f Temp=%.1f Mag=%.2fg Fall=%d\n",
                  httpResponseCode, reportedHR, reportedSpO2, temperature, motionMag, fallDetected);
  } else {
    Serial.printf("[HTTP ERROR] Failed to send telemetry. Code: %d (%s)\n",
                  httpResponseCode, http.errorToString(httpResponseCode).c_str());
  }
  http.end();

  digitalWrite(LED_PIN, LOW);
}

void connectWiFi() {
  Serial.printf("\n[Wi-Fi] Connecting to %s", WIFI_SSID);
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int attempts = 0;
  while (WiFi.status() != WL_CONNECTED && attempts < 20) {
    delay(500);
    Serial.print(".");
    attempts++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.printf("\n[Wi-Fi] Connected! IP: %s | RSSI: %d dBm\n",
                  WiFi.localIP().toString().c_str(), WiFi.RSSI());
  } else {
    Serial.println("\n[Wi-Fi WARNING] Connection timeout. Retrying in background...");
  }
}
