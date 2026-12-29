import React, { useEffect, useState } from 'react';
import { Dumbbell } from 'lucide-react';

export function BrandLogo({ size = 'md', showTag = false }: { size?: 'sm' | 'md' | 'lg'; showTag?: boolean }) {
  const iconBox = size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-12 h-12 rounded-2xl' : 'w-9 h-9 rounded-xl';
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 24 : 19;
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-3xl' : 'text-xl';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className={`${iconBox} bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center shadow-[0_0_20px_-4px_rgba(198,255,0,0.5)]`}>
        <Dumbbell size={iconSize} strokeWidth={2.6} />
      </div>
      <div className="leading-none">
        <span className={`${textSize} font-black tracking-tight text-white`}>
          Gym<span className="text-[#C6FF00]">Desk</span>
        </span>
        {showTag && (
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-400 mt-0.5">
            Fitness SaaS
          </p>
        )}
      </div>
    </div>
  );
}

export function AnimatedCounter({
  value,
  prefix = '',
  suffix = '',
  duration = 700,
  className = '',
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = Number.isFinite(value) ? value : 0;
    if (end === 0) {
      setDisplay(0);
      return;
    }
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(start + (end - start) * eased);
      setDisplay(current);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration]);

  return (
    <span className={className}>
      {prefix}
      {display.toLocaleString('en-IN')}
      {suffix}
    </span>
  );
}

export function StatusBadge({ status }: { status: 'active' | 'due_soon' | 'expired' | 'trial' | 'suspended' | 'pending' | 'approved' | 'rejected' }) {
  const map = {
    active: 'bg-[#C6FF00]/15 text-[#C6FF00] border-[#C6FF00]/30',
    approved: 'bg-[#C6FF00]/15 text-[#C6FF00] border-[#C6FF00]/30',
    due_soon: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    trial: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    expired: 'bg-red-500/15 text-red-400 border-red-500/30',
    suspended: 'bg-red-500/15 text-red-400 border-red-500/30',
    rejected: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
  };
  const label = {
    active: 'Active',
    approved: 'Approved',
    due_soon: 'Due Soon',
    pending: 'Pending',
    trial: 'Trial',
    expired: 'Expired',
    suspended: 'Suspended',
    rejected: 'Rejected',
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${map[status]}`}>
      {label[status]}
    </span>
  );
}

export function MemberAvatar({ name, url, size = 'md' }: { name: string; url?: string | null; size?: 'sm' | 'md' | 'lg' | 'xl' }) {
  const sizeClass =
    size === 'sm' ? 'w-8 h-8 text-xs' :
    size === 'lg' ? 'w-14 h-14 text-lg' :
    size === 'xl' ? 'w-24 h-24 text-2xl' :
    'w-10 h-10 text-sm';

  const initials = (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  if (url) {
    return (
      <img
        src={url}
        alt={name}
        className={`${sizeClass} rounded-full object-cover border border-white/15 bg-zinc-900 shrink-0`}
      />
    );
  }

  return (
    <div className={`${sizeClass} rounded-full bg-gradient-to-br from-[#C6FF00]/25 to-zinc-800 border border-[#C6FF00]/30 text-[#C6FF00] font-bold flex items-center justify-center shrink-0`}>
      {initials || '?'}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm no-print">
      <div className="fixed inset-0" onClick={onClose} />
      <div className={`relative z-10 w-full ${maxWidth} max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-[#111111] border border-white/12 shadow-2xl`}>
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-4 bg-[#111111]/95 backdrop-blur-md border-b border-white/8">
          <div>
            <h3 className="text-lg font-bold text-white">{title}</h3>
            {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white flex items-center justify-center transition-colors text-lg leading-none"
            aria-label="Close modal"
          >
            ×
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}
