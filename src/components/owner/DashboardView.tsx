import React, { useMemo } from 'react';
import {
  Users,
  Clock,
  AlertCircle,
  IndianRupee,
  Copy,
  MessageCircle,
  UserCheck,
  ArrowUpRight,
  Sparkles,
  UserPlus,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import type { Attendance, Gym, Member, OwnerRoute, Payment } from '../../types';
import { AnimatedCounter, MemberAvatar, StatusBadge } from '../ui/Common';
import {
  buildWhatsAppUrl,
  formatDateDDMMYYYY,
  formatINR,
  formatTime12h,
  getDaysFromNow,
  getDaysRemaining,
  getMemberStatus,
} from '../../utils/format';
import { useToast } from '../ui/Toast';

interface DashboardViewProps {
  gym: Gym;
  members: Member[];
  payments: Payment[];
  attendance: Attendance[];
  onNavigate: (route: OwnerRoute) => void;
}

export function DashboardView({ gym, members, payments, attendance, onNavigate }: DashboardViewProps) {
  const { showToast } = useToast();

  const stats = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    let active = 0;
    let dueToday = 0;
    let expired = 0;
    let pendingAmount = 0;

    for (const m of members) {
      const days = getDaysRemaining(m.expiry_date);
      if (days < 0) {
        expired++;
        pendingAmount += Number(m.fee || 0);
      } else {
        active++;
        if (days === 0) dueToday++;
        if (days <= 3) pendingAmount += Number(m.fee || 0);
      }
    }

    const monthIncome = payments
      .filter((p) => {
        const d = new Date(p.paid_at);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);

    const todayCheckins = attendance.filter((a) => {
      const d = new Date(a.checked_in_at);
      return (
        d.getDate() === now.getDate() &&
        d.getMonth() === currentMonth &&
        d.getFullYear() === currentYear
      );
    }).length;

    return { active, dueToday, expired, monthIncome, pendingAmount, todayCheckins };
  }, [members, payments, attendance]);

  const incomeChartData = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ key: string; month: string; income: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const month = d.toLocaleString('en-IN', { month: 'short' });
      buckets.push({ key, month, income: 0 });
    }
    for (const p of payments) {
      const d = new Date(p.paid_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = buckets.find((b) => b.key === key);
      if (bucket) bucket.income += Number(p.amount || 0);
    }
    return buckets;
  }, [payments]);

  const expiringSoon = useMemo(() => {
    return members
      .filter((m) => {
        const days = getDaysRemaining(m.expiry_date);
        return days >= 0 && days <= 7;
      })
      .sort((a, b) => getDaysRemaining(a.expiry_date) - getDaysRemaining(b.expiry_date))
      .slice(0, 6);
  }, [members]);

  const recentCheckins = useMemo(() => {
    const memberMap = new Map(members.map((m) => [m.id, m]));
    return attendance
      .slice(0, 6)
      .map((a) => ({ ...a, member: memberMap.get(a.member_id) }))
      .filter((a) => Boolean(a.member));
  }, [attendance, members]);

  const copyGymCode = async () => {
    try {
      await navigator.clipboard.writeText(gym.gym_code);
      showToast(`Gym Code ${gym.gym_code} copied!`, 'success');
    } catch {
      showToast(`Your Gym Code is ${gym.gym_code}`, 'info');
    }
  };

  const trialDaysLeft = getDaysFromNow(gym.trial_ends_at);

  return (
    <div className="space-y-6">
      {/* Executive Welcome Banner */}
      <div className="relative overflow-hidden glass-card rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="absolute -right-12 -top-12 w-48 h-48 bg-[#C6FF00]/10 blur-3xl rounded-full pointer-events-none" />
        <div className="relative flex items-center gap-4">
          {gym.logo_url ? (
            <img src={gym.logo_url} alt={gym.gym_name} className="w-14 h-14 rounded-2xl object-cover border border-white/15" />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-[#C6FF00] text-[#0A0A0A] font-black text-2xl flex items-center justify-center shrink-0">
              {gym.gym_name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">{gym.gym_name}</h1>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <span className="text-xs text-zinc-400">{gym.city || 'India'}</span>
              <span className="text-zinc-600">•</span>
              <button
                type="button"
                onClick={copyGymCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#C6FF00]/12 border border-[#C6FF00]/30 text-[#C6FF00] text-xs font-mono font-bold hover:bg-[#C6FF00]/20 transition-colors"
                title="Share this code with members for Member Portal login"
              >
                Code: {gym.gym_code} <Copy size={11} />
              </button>
              <StatusBadge status={gym.status} />
              {gym.status === 'trial' && (
                <span className="text-[11px] text-sky-300 font-semibold">{trialDaysLeft}d trial left</span>
              )}
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="relative flex flex-wrap items-center gap-2">
          {members.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-bold text-white transition-colors"
            >
              <Sparkles size={14} className="text-[#C6FF00]" /> Load Demo Data
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('members')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-bold text-white transition-colors"
          >
            <UserPlus size={14} className="text-[#C6FF00]" /> Members
          </button>
          <button
            type="button"
            onClick={() => onNavigate('fees')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-bold text-white transition-colors"
          >
            <IndianRupee size={14} className="text-amber-300" /> Fees ({stats.pendingAmount > 0 ? formatINR(stats.pendingAmount) : '₹0'})
          </button>
          <button
            type="button"
            onClick={() => onNavigate('checkin')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-xs font-extrabold transition-colors"
          >
            Check-in Desk <ArrowUpRight size={14} />
          </button>
        </div>
      </div>

      {/* 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Active Members', value: stats.active, sub: `${stats.todayCheckins} checked in today`, icon: Users, accent: 'text-[#C6FF00]', bg: 'bg-[#C6FF00]/10', onClick: () => onNavigate('members') },
          { label: 'Fees Due Today', value: stats.dueToday, sub: 'Send WhatsApp reminder', icon: Clock, accent: 'text-amber-300', bg: 'bg-amber-500/10', onClick: () => onNavigate('fees') },
          { label: 'Expired Members', value: stats.expired, sub: stats.pendingAmount > 0 ? `${formatINR(stats.pendingAmount)} pending` : 'All caught up', icon: AlertCircle, accent: 'text-red-400', bg: 'bg-red-500/10', onClick: () => onNavigate('fees') },
          { label: 'This Month Income', value: stats.monthIncome, prefix: '₹', sub: 'View full breakdown →', icon: TrendingUp, accent: 'text-[#C6FF00]', bg: 'bg-[#C6FF00]/10', onClick: () => onNavigate('reports') },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={card.onClick}
            className="glass-card glass-card-hover rounded-2xl p-4 sm:p-5 text-left"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] sm:text-xs font-semibold text-zinc-400">{card.label}</span>
              <div className={`w-8 h-8 rounded-xl ${card.bg} ${card.accent} flex items-center justify-center`}>
                <card.icon size={16} />
              </div>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              <AnimatedCounter value={card.value} prefix={card.prefix} />
            </p>
            <p className="text-[10px] sm:text-[11px] text-zinc-500 mt-1.5 font-medium truncate">{card.sub}</p>
          </button>
        ))}
      </div>

      {/* Chart + Recent Check-ins */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white">Income — Last 6 Months</h2>
              <p className="text-xs text-zinc-400">Total membership fees collected (₹)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-bold text-[#C6FF00] hover:underline"
            >
              Full Reports →
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={incomeChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke="#71717a"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => (v >= 1000 ? `₹${Math.round(v / 1000)}k` : `₹${v}`)}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    backgroundColor: '#121212',
                    border: '1px solid rgba(198,255,0,0.35)',
                    borderRadius: 12,
                    fontSize: 12,
                    color: '#fff',
                  }}
                  formatter={(value: number) => [formatINR(value), 'Income']}
                />
                <Bar dataKey="income" fill="#C6FF00" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <UserCheck size={17} className="text-[#C6FF00]" /> Recent Check-ins
            </h2>
            <button type="button" onClick={() => onNavigate('checkin')} className="text-xs font-bold text-[#C6FF00] hover:underline">
              Kiosk
            </button>
          </div>
          {recentCheckins.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-xs text-zinc-500">No check-ins yet today.</p>
              <button
                type="button"
                onClick={() => onNavigate('checkin')}
                className="mt-3 text-xs font-bold text-[#C6FF00] hover:underline"
              >
                Launch Check-in Desk →
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {recentCheckins.map((c) => (
                <div key={c.id} className="flex items-center gap-3 p-2.5 rounded-2xl bg-white/[0.025] border border-white/5">
                  <MemberAvatar name={c.member!.name} url={c.member!.photo_url} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-white truncate">{c.member!.name}</p>
                    <p className="text-[11px] text-zinc-400">
                      {formatDateDDMMYYYY(c.checked_in_at)} • {formatTime12h(c.checked_in_at)}
                    </p>
                  </div>
                  <span className="w-2 h-2 rounded-full bg-[#C6FF00] shrink-0" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Expiring in next 7 days */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">Expiring in Next 7 Days</h2>
            <p className="text-xs text-zinc-400">Send a quick WhatsApp reminder before they lapse.</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fees')}
            className="text-xs font-bold text-[#C6FF00] hover:underline"
          >
            View All Fees →
          </button>
        </div>

        {expiringSoon.length === 0 ? (
          <div className="py-8 text-center text-sm text-zinc-500">
            No memberships expiring in the next 7 days. You're all caught up!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {expiringSoon.map((m) => {
              const days = getDaysRemaining(m.expiry_date);
              const msg = `Hi ${m.name}, your ${m.plan} membership at ${gym.gym_name} expires on ${formatDateDDMMYYYY(m.expiry_date)}. Please renew to continue your workouts. Fee: ${formatINR(m.fee)}. Thank you! 💪`;
              return (
                <div key={m.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/8">
                  <div className="flex items-center gap-3 min-w-0">
                    <MemberAvatar name={m.name} url={m.photo_url} size="md" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{m.name}</p>
                      <p className="text-[11px] text-zinc-400">
                        {days === 0 ? 'Expires Today' : `In ${days} day${days === 1 ? '' : 's'}`} • {formatINR(m.fee)}
                      </p>
                      <div className="mt-1">
                        <StatusBadge status={getMemberStatus(m.expiry_date)} />
                      </div>
                    </div>
                  </div>
                  <a
                    href={buildWhatsAppUrl(m.phone, msg)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-9 h-9 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 text-[#25D366] flex items-center justify-center shrink-0 transition-colors"
                    title="Send WhatsApp Reminder"
                  >
                    <MessageCircle size={17} />
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
