import React from 'react';
import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';

export default function MetricCard({
  title,
  value,
  unit,
  icon: Icon,
  trend = 'stable',
  status = 'normal',
  subtext,
  accentColor = '#0ea5e9',
}) {
  const getBadgeClass = () => {
    if (status === 'critical' || status === 'high_attention') return 'badge-high_attention';
    if (status === 'warning' || status === 'needs_attention') return 'badge-needs_attention';
    return 'badge-normal';
  };

  const getTrendIcon = () => {
    if (trend === 'up') return <ArrowUpRight size={14} color="#f43f5e" />;
    if (trend === 'down') return <ArrowDownRight size={14} color="#10b981" />;
    return <Minus size={14} color="var(--text-muted)" />;
  };

  return (
    <div className="glass-panel" style={{
      padding: '20px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Subtle Top Border Glow */}
      <div style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: '3px',
        background: `linear-gradient(90deg, ${accentColor}, transparent)`,
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
        <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
          {title}
        </span>
        {Icon && (
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: `${accentColor}18`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: accentColor,
          }}>
            <Icon size={20} />
          </div>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '10px' }}>
        <span style={{
          fontSize: '2rem',
          fontWeight: 800,
          fontFamily: 'var(--font-sans)',
          color: 'var(--text-main)',
          letterSpacing: '-0.02em',
        }}>
          {value !== undefined && value !== null ? value : '--'}
        </span>
        {unit && (
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>
            {unit}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {getTrendIcon()}
          <span>{subtext || 'Normal range'}</span>
        </div>
        <span className={`badge ${getBadgeClass()}`}>
          {status.replace('_', ' ')}
        </span>
      </div>
    </div>
  );
}
