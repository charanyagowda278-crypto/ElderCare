import React, { useEffect, useRef } from 'react';

/**
 * High-Performance Native Canvas Telemetry Chart
 * Renders smooth medical waveforms for Heart Rate, SpO2, and Movement
 */
export default function VitalsChart({
  data = [],
  metricKey = 'heart_rate',
  label = 'Heart Rate',
  unit = 'BPM',
  lineColor = '#0ea5e9',
  fillGradient = true,
  minVal = 40,
  maxVal = 140,
  height = 200,
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // Clear background
    ctx.clearRect(0, 0, width, height);

    // Draw ECG-style background grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    const numGridLines = 5;
    for (let i = 0; i <= numGridLines; i++) {
      const y = (height / numGridLines) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();

      // Value label
      const val = Math.round(maxVal - (i / numGridLines) * (maxVal - minVal));
      ctx.fillStyle = 'rgba(148, 163, 184, 0.5)';
      ctx.font = '10px JetBrains Mono, monospace';
      ctx.fillText(`${val}`, 6, y - 4 > 10 ? y - 4 : 12);
    }

    if (!data || data.length === 0) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.font = '12px Plus Jakarta Sans, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Awaiting incoming sensor stream...', width / 2, height / 2);
      return;
    }

    // Map data points
    const points = data.map((d, index) => {
      const raw = d[metricKey] !== undefined ? d[metricKey] : (typeof d === 'number' ? d : minVal);
      const val = Math.min(Math.max(raw, minVal), maxVal);
      const x = (index / Math.max(data.length - 1, 1)) * (width - 40) + 35;
      const y = height - ((val - minVal) / (maxVal - minVal)) * (height - 24) - 12;
      return { x, y, val };
    });

    // Draw Smooth Line using Bezier curves
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 0; i < points.length - 1; i++) {
      const xc = (points[i].x + points[i + 1].x) / 2;
      const yc = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
    }
    const last = points[points.length - 1];
    ctx.lineTo(last.x, last.y);

    // Save line path for stroke
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = lineColor;
    ctx.shadowBlur = 8;
    ctx.stroke();

    // Fill gradient under curve
    if (fillGradient) {
      ctx.shadowBlur = 0;
      ctx.lineTo(last.x, height);
      ctx.lineTo(points[0].x, height);
      ctx.closePath();

      const gradient = ctx.createLinearGradient(0, 0, 0, height);
      gradient.addColorStop(0, `${lineColor}44`);
      gradient.addColorStop(1, `${lineColor}00`);
      ctx.fillStyle = gradient;
      ctx.fill();
    }

    // Highlight the latest pulse point
    ctx.beginPath();
    ctx.arc(last.x, last.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = lineColor;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    ctx.stroke();

  }, [data, metricKey, lineColor, minVal, maxVal, height, fillGradient]);

  const latestVal = data && data.length > 0 ? data[data.length - 1][metricKey] : null;

  return (
    <div style={{ width: '100%', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: lineColor }} />
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {label}
          </span>
        </div>
        {latestVal !== null && (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '1rem', fontWeight: 700, color: lineColor }}>
            {latestVal} <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{unit}</span>
          </div>
        )}
      </div>
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: `${height}px`, display: 'block' }}
      />
    </div>
  );
}
