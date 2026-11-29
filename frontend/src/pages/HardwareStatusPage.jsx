import React, { useState, useEffect } from 'react';
import { Cpu, Wifi, Battery, Radio, Copy, Check, Terminal, ExternalLink, Zap } from 'lucide-react';
import api from '../services/api';

export default function HardwareStatusPage({ onOpenSimulator }) {
  const [devices, setDevices] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [telemetryPayload, setTelemetryPayload] = useState(null);
  const [copied, setCopied] = useState(false);

  const loadDevices = async () => {
    try {
      const data = await api.getDevices();
      setDevices(data || []);
      if (data && data.length > 0 && !selectedDevice) {
        setSelectedDevice(data[0]);
      }
    } catch (err) {
      console.error('Failed to load devices:', err);
    }
  };

  const loadSnapshot = async (deviceId) => {
    try {
      const payload = await api.getDeviceTelemetry(deviceId);
      setTelemetryPayload(payload);
    } catch (err) {
      console.error('Failed to load telemetry snapshot:', err);
    }
  };

  useEffect(() => {
    loadDevices();
    const interval = setInterval(loadDevices, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (selectedDevice) {
      loadSnapshot(selectedDevice.device_id);
      const interval = setInterval(() => loadSnapshot(selectedDevice.device_id), 3000);
      return () => clearInterval(interval);
    }
  }, [selectedDevice?.device_id]);

  const copyCode = () => {
    const codeSnippet = `#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

const char* SERVER_ENDPOINT = "http://192.168.1.100:8000/api/sensor-data";
// Full source code available in hardware/esp32_firmware/esp32_firmware.ino`;
    navigator.clipboard.writeText(codeSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-main)' }}>
            IoT Hardware & ESP32 Infrastructure
          </h2>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            ESP32 microcontrollers, MAX30102 pulse sensor, MPU6050 accelerometer, and Wi-Fi telemetry gateways
          </p>
        </div>

        <button
          onClick={onOpenSimulator}
          className="btn btn-primary btn-sm"
        >
          <Zap size={15} />
          <span>Launch Virtual ESP32</span>
        </button>
      </div>

      {/* Devices Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
        {devices.map((dev) => {
          const isSelected = selectedDevice?.device_id === dev.device_id;
          const isConnected = dev.status === 'CONNECTED';
          const isSim = dev.status === 'SIMULATION MODE';
          const isDisconnected = !isConnected && !isSim;

          return (
            <div
              key={dev.device_id}
              onClick={() => setSelectedDevice(dev)}
              className="glass-panel"
              style={{
                padding: '20px',
                cursor: 'pointer',
                border: isSelected ? '1px solid var(--border-active)' : '1px solid var(--border-subtle)',
                background: isSelected ? 'rgba(14, 165, 233, 0.12)' : 'var(--bg-card)',
                transition: 'var(--transition-smooth)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Cpu size={18} color="var(--cyan-400)" />
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {dev.device_id}
                  </span>
                </div>
                {isConnected && (
                  <span className="badge badge-connected" style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <span className="pulse-dot pulse-emerald" style={{ width: '6px', height: '6px' }} />
                    PHYSICAL HARDWARE
                  </span>
                )}
                {isSim && (
                  <span className="badge" style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    background: 'rgba(245, 158, 11, 0.15)',
                    color: '#f59e0b',
                    border: '1px solid rgba(245, 158, 11, 0.3)',
                    fontWeight: 700
                  }}>
                    <Zap size={11} />
                    SIMULATION MODE
                  </span>
                )}
                {isDisconnected && (
                  <span className="badge badge-disconnected">
                    DISCONNECTED
                  </span>
                )}
              </div>

              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                Assigned to: <strong style={{ color: 'var(--text-main)' }}>{dev.resident_name || 'Unassigned'}</strong>
              </div>

              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '12px' }}>
                Last Comm: <span style={{ color: isDisconnected ? 'var(--rose-400)' : 'var(--emerald-400)', fontFamily: 'var(--font-mono)' }}>
                  {dev.seconds_since_last_seen != null 
                    ? `${dev.seconds_since_last_seen}s ago` 
                    : (dev.last_seen ? new Date(dev.last_seen).toLocaleTimeString() : 'Never received')}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Wifi size={14} />
                  <span>{dev.wifi_rssi ? `${dev.wifi_rssi} dBm` : 'N/A'}</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <Battery size={14} />
                  <span>{dev.battery_pct}%</span>
                </div>
                <div>{dev.ip_address || '192.168.1.xxx'}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Device Live Telemetry Payload & Pinout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
        {/* Left: Live Ingestion Packet Inspector */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Terminal size={18} color="var(--cyan-400)" />
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Live Ingestion Packet Inspector ({selectedDevice?.device_id})
              </h3>
            </div>
            <span style={{ fontSize: '0.72rem', color: 'var(--emerald-400)', fontFamily: 'var(--font-mono)' }}>
              POST /api/sensor-data
            </span>
          </div>

          <pre style={{
            padding: '16px',
            borderRadius: 'var(--radius-sm)',
            background: '#090d16',
            border: '1px solid var(--border-subtle)',
            fontSize: '0.8rem',
            fontFamily: 'var(--font-mono)',
            color: '#38bdf8',
            overflowX: 'auto',
            maxHeight: '340px',
            lineHeight: 1.5,
          }}>
            {telemetryPayload ? JSON.stringify(telemetryPayload, null, 2) : '// Awaiting telemetry packet from hardware node...'}
          </pre>

          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '12px', lineHeight: 1.5 }}>
            This JSON payload is streamed over Wi-Fi directly by the ESP32. In the absence of a live physical microcontroller, click <strong>Launch Virtual ESP32</strong> to stream simulated packets.
          </p>
        </div>

        {/* Right: Hardware Pinout & Wiring Table */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
            ESP32 GPIO Pin Connection Table
          </h3>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)', textAlign: 'left' }}>
                <th style={{ padding: '8px 10px' }}>Sensor Pin</th>
                <th style={{ padding: '8px 10px' }}>ESP32 Pin</th>
                <th style={{ padding: '8px 10px' }}>Bus / Signal</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '8px 10px', color: 'var(--text-main)', fontWeight: 600 }}>MAX30102 SDA</td>
                <td style={{ padding: '8px 10px', color: 'var(--cyan-400)', fontFamily: 'var(--font-mono)' }}>GPIO 21</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>I2C Data Bus</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '8px 10px', color: 'var(--text-main)', fontWeight: 600 }}>MAX30102 SCL</td>
                <td style={{ padding: '8px 10px', color: 'var(--cyan-400)', fontFamily: 'var(--font-mono)' }}>GPIO 22</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>I2C Clock Bus</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '8px 10px', color: 'var(--text-main)', fontWeight: 600 }}>MPU6050 SDA</td>
                <td style={{ padding: '8px 10px', color: 'var(--cyan-400)', fontFamily: 'var(--font-mono)' }}>GPIO 21</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>Shared I2C SDA</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '8px 10px', color: 'var(--text-main)', fontWeight: 600 }}>MPU6050 SCL</td>
                <td style={{ padding: '8px 10px', color: 'var(--cyan-400)', fontFamily: 'var(--font-mono)' }}>GPIO 22</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>Shared I2C SCL</td>
              </tr>
              <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <td style={{ padding: '8px 10px', color: 'var(--text-main)', fontWeight: 600 }}>DHT11/22 DATA</td>
                <td style={{ padding: '8px 10px', color: 'var(--emerald-400)', fontFamily: 'var(--font-mono)' }}>GPIO 4</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>Digital 1-Wire</td>
              </tr>
              <tr>
                <td style={{ padding: '8px 10px', color: 'var(--text-main)', fontWeight: 600 }}>Power Rails</td>
                <td style={{ padding: '8px 10px', color: '#f43f5e', fontFamily: 'var(--font-mono)' }}>3V3 & GND</td>
                <td style={{ padding: '8px 10px', color: 'var(--text-secondary)' }}>Regulated 3.3V DC</td>
              </tr>
            </tbody>
          </table>

          <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              Source: <code style={{ color: 'var(--text-secondary)' }}>hardware/esp32_firmware.ino</code>
            </span>
            <button
              onClick={copyCode}
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.75rem' }}
            >
              {copied ? <Check size={14} color="var(--emerald-400)" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Arduino Snippet'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
