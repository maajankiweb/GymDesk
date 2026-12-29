import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { IndianRupee, TrendingUp, Users, CreditCard } from 'lucide-react';
import type { Member, Payment } from '../../types';
import { AnimatedCounter } from '../ui/Common';
import { formatINR } from '../../utils/format';

interface ReportsViewProps {
  members: Member[];
  payments: Payment[];
}

const MODE_COLORS: Record<string, string> = {
  UPI: '#C6FF00',
  Cash: '#38bdf8',
  Card: '#a855f7',
};

export function ReportsView({ members, payments }: ReportsViewProps) {
  const summary = useMemo(() => {
    const totalIncome = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const now = new Date();
    const thisMonthIncome = payments
      .filter((p) => {
        const d = new Date(p.paid_at);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      })
      .reduce((sum, p) => sum + Number(p.amount || 0), 0);
    const avgPayment = payments.length > 0 ? Math.round(totalIncome / payments.length) : 0;
    return { totalIncome, thisMonthIncome, avgPayment, totalPayments: payments.length };
  }, [payments]);

  const monthlyData = useMemo(() => {
    const now = new Date();
    const buckets: Array<{ key: string; month: string; income: number; newMembers: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        month: d.toLocaleString('en-IN', { month: 'short' }),
        income: 0,
        newMembers: 0,
      });
    }
    for (const p of payments) {
      const d = new Date(p.paid_at);
      const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.income += Number(p.amount || 0);
    }
    for (const m of members) {
      const d = new Date(m.start_date.length === 10 ? `${m.start_date}T00:00:00` : m.start_date);
      const b = buckets.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (b) b.newMembers += 1;
    }
    return buckets;
  }, [members, payments]);

  const modeSplit = useMemo(() => {
    const totals: Record<string, number> = { UPI: 0, Cash: 0, Card: 0 };
    for (const p of payments) {
      totals[p.mode] = (totals[p.mode] || 0) + Number(p.amount || 0);
    }
    return Object.entries(totals).map(([name, value]) => ({ name, value })).filter((x) => x.value > 0);
  }, [payments]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Reports & Analytics</h1>
        <p className="text-xs text-zinc-400">Income trends, payment modes, and new member sign-ups.</p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {[
          { label: 'Total Collected', value: summary.totalIncome, prefix: '₹', icon: IndianRupee },
          { label: 'This Month', value: summary.thisMonthIncome, prefix: '₹', icon: TrendingUp },
          { label: 'Avg Receipt', value: summary.avgPayment, prefix: '₹', icon: CreditCard },
          { label: 'Total Receipts', value: summary.totalPayments, icon: Users },
        ].map((card) => (
          <div key={card.label} className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between text-zinc-400 text-xs mb-2">
              <span>{card.label}</span>
              <card.icon size={15} className="text-[#C6FF00]" />
            </div>
            <p className="text-2xl font-black text-white">
              <AnimatedCounter value={card.value} prefix={card.prefix} />
            </p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 glass-card rounded-3xl p-5 sm:p-6">
          <h2 className="text-base font-bold text-white mb-1">Income by Month</h2>
          <p className="text-xs text-zinc-400 mb-5">Last 6 months revenue in ₹</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#121212', border: '1px solid rgba(198,255,0,0.35)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                  formatter={(v: number) => [formatINR(v), 'Income']}
                />
                <Bar dataKey="income" fill="#C6FF00" radius={[8, 8, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Payment Mode Split */}
        <div className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col">
          <h2 className="text-base font-bold text-white mb-1">Payment Mode Split</h2>
          <p className="text-xs text-zinc-400 mb-4">Cash vs UPI vs Card</p>
          {modeSplit.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">No payments yet.</div>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={modeSplit} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={74} paddingAngle={4}>
                      {modeSplit.map((entry) => (
                        <Cell key={entry.name} fill={MODE_COLORS[entry.name] || '#C6FF00'} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#121212', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                      formatter={(v: number) => formatINR(v)}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2">
                {modeSplit.map((m) => (
                  <div key={m.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-zinc-300">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: MODE_COLORS[m.name] }} />
                      {m.name}
                    </span>
                    <span className="font-bold text-white">{formatINR(m.value)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* New Members per Month */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <h2 className="text-base font-bold text-white mb-1">New Members per Month</h2>
        <p className="text-xs text-zinc-400 mb-5">Monthly member acquisitions over the last 6 months</p>
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="limeArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C6FF00" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#C6FF00" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="month" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
              <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ backgroundColor: '#121212', border: '1px solid rgba(198,255,0,0.35)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                formatter={(v: number) => [v, 'New Members']}
              />
              <Area type="monotone" dataKey="newMembers" stroke="#C6FF00" strokeWidth={2.5} fill="url(#limeArea)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
