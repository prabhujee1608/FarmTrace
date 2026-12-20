import React from 'react';
import { STATUS_STYLES } from '../utils/format';

export function Badge({ label, className = '' }) {
  const style =
    STATUS_STYLES[label] || 'bg-[#efe6d9] text-[#5c3a1e] border-[#d9c9b4]';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap ${style} ${className}`}
    >
      {label}
    </span>
  );
}

export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-[#ddd1c1] bg-[#fcfaf6] shadow-[0_1px_2px_rgba(35,26,19,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, sub, tone = 'green' }) {
  const tones = {
    green: 'bg-[#e6f1e6] text-[#1f7a45] border-[#cce0cc]',
    emerald: 'bg-[#e6f1e6] text-[#1f7a45] border-[#cce0cc]',
    brown: 'bg-[#f0e5d7] text-[#6b4423] border-[#dfd0bc]',
    sky: 'bg-[#e4eff4] text-[#22647e] border-[#c8dee8]',
    amber: 'bg-[#f9ecd3] text-[#a26212] border-[#edd4a6]',
    red: 'bg-[#f9e1de] text-[#a6342a] border-[#ecc2bc]',
    indigo: 'bg-[#ece6f3] text-[#513c7a] border-[#d6c9e4]',
    slate: 'bg-[#efe7dc] text-[#4d3d2f] border-[#dcd0c0]',
  };
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-center gap-3.5">
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${tones[tone] || tones.green}`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[#755e49]">{label}</p>
          <p className="font-display text-2xl font-bold tracking-tight text-[#231a13]">
            {value}
          </p>
          {sub && <p className="truncate text-[11px] text-[#86705b]">{sub}</p>}
        </div>
      </div>
    </Card>
  );
}

export function Modal({ open, onClose, title, subtitle, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#23160c]/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-2xl border border-[#d6c3ad] bg-[#fcfaf6] p-5 shadow-2xl sm:p-6 animate-fade-up`}
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-4 flex items-start justify-between gap-4 border-b border-[#e5d9c9] pb-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[#231a13]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-sm text-[#755e49]">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#7a6149] transition hover:bg-[#efe4d6] hover:text-[#231a13]"
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SectionHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1f7a45]">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-0.5 font-display text-2xl font-extrabold tracking-tight text-[#231a13] sm:text-[28px]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-xl text-sm text-[#6d5743]">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

/**
 * Tiny circular progress ring used in AgFarm-style status tables.
 */
export function MiniProgressRing({ value = 0, size = 34, stroke = 3.5, color = '#1f7a45' }) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="inline-flex items-center gap-2">
      <span className="w-8 font-mono text-xs font-semibold text-[#3f2f22]">{clamped}%</span>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#e5dacb"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
