import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  AlertCircle,
  IndianRupee,
  LogOut,
  Search,
  Save,
  Loader2,
  ShieldCheck,
  CalendarPlus,
  Ban,
  LayoutDashboard,
  CreditCard,
  Settings,
  XCircle,
  Users,
  RefreshCw,
} from 'lucide-react';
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
} from 'recharts';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import type { Gym, PaymentRequest, PlatformSettings } from '../types';
import { AnimatedCounter, BrandLogo, StatusBadge } from './ui/Common';
import { useToast } from './ui/Toast';
import { formatDateDDMMYYYY, formatIndianPhone, formatINR } from '../utils/format';

type AdminTab = 'overview' | 'gyms' | 'approvals' | 'settings';
type GymFilter = 'all' | 'active' | 'trial' | 'expired';

export function SuperAdminPanel() {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [link499, setLink499] = useState('');
  const [link999, setLink999] = useState('');
  const [search, setSearch] = useState('');
  const [gymFilter, setGymFilter] = useState<GymFilter>('all');
  const [loading, setLoading] = useState(true);
  const [savingLinks, setSavingLinks] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const { signOut, user } = useAuth();
  const { showToast } = useToast();

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [gRes, mRes, rRes, sRes] = await Promise.all([
        supabase.from('gyms').select('*').order('created_at', { ascending: false }),
        supabase.from('members').select('gym_id'),
        supabase.from('payment_requests').select('*').order('created_at', { ascending: false }),
        supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (gRes.error) throw gRes.error;
      if (rRes.error) throw rRes.error;

      setGyms((gRes.data || []) as Gym[]);
      setRequests((rRes.data || []) as PaymentRequest[]);

      const counts: Record<string, number> = {};
      for (const row of (mRes.data || []) as Array<{ gym_id: string }>) {
        counts[row.gym_id] = (counts[row.gym_id] || 0) + 1;
      }
      setMemberCounts(counts);

      if (sRes.data) {
        const ps = sRes.data as PlatformSettings;
        setLink499(ps.razorpay_link_499 || '');
        setLink999(ps.razorpay_link_999 || '');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const stats = useMemo(() => {
    const activeGyms = gyms.filter((g) => g.status === 'active');
    const trialGyms = gyms.filter((g) => g.status === 'trial');
    const expiredGyms = gyms.filter((g) => g.status === 'expired' || g.status === 'suspended');
    const mrr = activeGyms.reduce((sum, g) => sum + (g.plan === 'pro' ? 999 : 499), 0);
    const totalMembers = Object.values(memberCounts).reduce((a, b) => a + b, 0);
    const pendingCount = requests.filter((r) => r.status === 'pending').length;
    return {
      total: gyms.length,
      active: activeGyms.length,
      trial: trialGyms.length,
      expired: expiredGyms.length,
      mrr,
      totalMembers,
      pendingCount,
    };
  }, [gyms, memberCounts, requests]);

  const chartData = useMemo(() => {
    const now = new Date();
    const months: Array<{ key: string; month: string; mrr: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        month: d.toLocaleString('en-IN', { month: 'short' }),
        mrr: 0,
      });
    }
    const approvedReqs = requests.filter((r) => r.status === 'approved');
    if (approvedReqs.length > 0) {
      for (const r of approvedReqs) {
        const d = new Date(r.created_at);
        const b = months.find((x) => x.key === `${d.getFullYear()}-${d.getMonth()}`);
        if (b) b.mrr += Number(r.amount || 0);
      }
    } else {
      months[months.length - 1].mrr = stats.mrr;
    }
    return months;
  }, [requests, stats.mrr]);

  const planSplit = useMemo(() => {
    const pro = gyms.filter((g) => g.plan === 'pro').length;
    const basic = gyms.filter((g) => g.plan === 'basic').length;
    return [
      { name: 'Pro (₹999)', value: pro, color: '#C6FF00' },
      { name: 'Basic (₹499)', value: basic, color: '#38bdf8' },
    ].filter((x) => x.value > 0);
  }, [gyms]);

  const filteredGyms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return gyms.filter((g) => {
      if (gymFilter === 'active' && g.status !== 'active') return false;
      if (gymFilter === 'trial' && g.status !== 'trial') return false;
      if (gymFilter === 'expired' && g.status !== 'expired' && g.status !== 'suspended') return false;
      if (!q) return true;
      return (
        g.gym_name.toLowerCase().includes(q) ||
        g.owner_name.toLowerCase().includes(q) ||
        g.city.toLowerCase().includes(q) ||
        g.gym_code.toLowerCase().includes(q)
      );
    });
  }, [gyms, search, gymFilter]);

  const gymMap = useMemo(() => new Map(gyms.map((g) => [g.id, g])), [gyms]);

  const activateGym = async (gym: Gym, planOverride?: 'basic' | 'pro') => {
    setActionId(gym.id);
    try {
      const nextEnd = new Date();
      nextEnd.setDate(nextEnd.getDate() + 30);
      const { error } = await supabase
        .from('gyms')
        .update({
          status: 'active',
          plan: planOverride || gym.plan,
          plan_ends_at: nextEnd.toISOString(),
        })
        .eq('id', gym.id);
      if (error) throw error;
      showToast(`${gym.gym_name} activated for 30 days!`, 'success');
      await fetchAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const extendTrial = async (gym: Gym) => {
    setActionId(gym.id);
    try {
      const base = new Date(gym.trial_ends_at) > new Date() ? new Date(gym.trial_ends_at) : new Date();
      base.setDate(base.getDate() + 7);
      const { error } = await supabase
        .from('gyms')
        .update({ status: 'trial', trial_ends_at: base.toISOString() })
        .eq('id', gym.id);
      if (error) throw error;
      showToast(`${gym.gym_name} trial extended by +7 days!`, 'success');
      await fetchAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const suspendGym = async (gym: Gym) => {
    setActionId(gym.id);
    try {
      const { error } = await supabase.from('gyms').update({ status: 'suspended' }).eq('id', gym.id);
      if (error) throw error;
      showToast(`${gym.gym_name} suspended.`, 'info');
      await fetchAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const approveRequest = async (req: PaymentRequest) => {
    setActionId(req.id);
    try {
      const nextEnd = new Date();
      nextEnd.setDate(nextEnd.getDate() + 30);

      const { error: rErr } = await supabase
        .from('payment_requests')
        .update({ status: 'approved' })
        .eq('id', req.id);
      if (rErr) throw rErr;

      const { error: gErr } = await supabase
        .from('gyms')
        .update({
          plan: req.plan,
          status: 'active',
          plan_ends_at: nextEnd.toISOString(),
        })
        .eq('id', req.gym_id);
      if (gErr) throw gErr;

      showToast('Payment approved! Gym activated for 30 days.', 'success');
      await fetchAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to approve request.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const rejectRequest = async (req: PaymentRequest) => {
    setActionId(req.id);
    try {
      const { error } = await supabase
        .from('payment_requests')
        .update({ status: 'rejected' })
        .eq('id', req.id);
      if (error) throw error;
      showToast('Payment request marked as rejected.', 'info');
      await fetchAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to reject request.', 'error');
    } finally {
      setActionId(null);
    }
  };

  const saveRazorpayLinks = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLinks(true);
    try {
      const { error } = await supabase
        .from('platform_settings')
        .upsert({
          id: 1,
          razorpay_link_499: link499.trim(),
          razorpay_link_999: link999.trim(),
          updated_at: new Date().toISOString(),
        });
      if (error) throw error;
      showToast('Razorpay payment links saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save links.', 'error');
    } finally {
      setSavingLinks(false);
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ size?: number }>; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'gyms', label: 'All Gyms', icon: Building2, badge: stats.total },
    { id: 'approvals', label: 'Approvals', icon: CreditCard, badge: stats.pendingCount > 0 ? stats.pendingCount : undefined },
    { id: 'settings', label: 'Razorpay', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-white/8 bg-[#0D0D0D] z-30">
        <div className="p-5 border-b border-white/8 space-y-2">
          <BrandLogo size="md" showTag />
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#C6FF00]/15 border border-[#C6FF00]/30 text-[#C6FF00] text-[10px] font-black uppercase tracking-wider">
            <ShieldCheck size={12} /> Super Admin Console
          </span>
        </div>

        <nav className="flex-1 p-3.5 space-y-1">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#C6FF00] text-[#0A0A0A] font-extrabold shadow-[0_0_24px_-8px_rgba(198,255,0,0.6)]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon size={18} />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      active
                        ? 'bg-[#0A0A0A] text-[#C6FF00]'
                        : item.id === 'approvals'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/8 space-y-2.5">
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/6">
            <p className="text-[10px] uppercase font-bold text-[#C6FF00]">SaaS Owner</p>
            <p className="text-xs font-semibold text-white truncate mt-0.5">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/5 hover:bg-red-500/15 hover:text-red-400 text-xs font-bold text-zinc-300 transition-colors"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b border-white/8 bg-[#0A0A0A]/90 backdrop-blur-xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="hidden lg:block">
              <h1 className="text-lg font-black tracking-tight text-white">
                {tab === 'overview' && 'SaaS Command Center'}
                {tab === 'gyms' && 'All Registered Gyms'}
                {tab === 'approvals' && 'Subscription Approvals'}
                {tab === 'settings' && 'Platform & Razorpay Settings'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchAll}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-bold text-zinc-200 transition-colors"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={signOut}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/12 text-red-400 text-xs font-bold"
            >
              <LogOut size={13} />
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
          {loading ? (
            <div className="py-24 flex flex-col items-center justify-center gap-3">
              <Loader2 size={32} className="animate-spin text-[#C6FF00]" />
              <p className="text-xs text-zinc-400">Loading SaaS platform metrics...</p>
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {tab === 'overview' && (
                <>
                  {/* Hero KPI Strip */}
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
                    {[
                      { label: 'Total Gyms', value: stats.total, icon: Building2, color: 'text-white', bg: 'bg-white/10' },
                      { label: 'Active Subs', value: stats.active, icon: CheckCircle2, color: 'text-[#C6FF00]', bg: 'bg-[#C6FF00]/12' },
                      { label: 'Trial Gyms', value: stats.trial, icon: Clock, color: 'text-sky-300', bg: 'bg-sky-500/12' },
                      { label: 'Expired / Susp.', value: stats.expired, icon: AlertCircle, color: 'text-red-400', bg: 'bg-red-500/12' },
                      { label: 'Total Members', value: stats.totalMembers, icon: Users, color: 'text-purple-300', bg: 'bg-purple-500/12' },
                      { label: 'Monthly MRR', value: stats.mrr, prefix: '₹', icon: IndianRupee, color: 'text-[#C6FF00]', bg: 'bg-[#C6FF00]/12' },
                    ].map((s) => (
                      <div key={s.label} className="glass-card glass-card-hover rounded-2xl p-4">
                        <div className="flex items-center justify-between text-[11px] text-zinc-400 font-medium mb-2.5">
                          <span className="truncate">{s.label}</span>
                          <span className={`w-7 h-7 rounded-lg ${s.bg} ${s.color} flex items-center justify-center shrink-0`}>
                            <s.icon size={14} />
                          </span>
                        </div>
                        <p className="text-2xl font-black text-white tracking-tight">
                          <AnimatedCounter value={s.value} prefix={s.prefix} />
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Charts Row */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-2 glass-card rounded-3xl p-5 sm:p-6">
                      <div className="flex items-center justify-between mb-5">
                        <div>
                          <h2 className="text-base font-bold text-white">SaaS Revenue (MRR)</h2>
                          <p className="text-xs text-zinc-400">Approved subscription payments by month (₹)</p>
                        </div>
                        <span className="px-3 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] text-xs font-bold">
                          Current: {formatINR(stats.mrr)}/mo
                        </span>
                      </div>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                            <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                            <XAxis dataKey="month" stroke="#71717a" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                            <Tooltip
                              contentStyle={{ backgroundColor: '#121212', border: '1px solid rgba(198,255,0,0.35)', borderRadius: 12, color: '#fff', fontSize: 12 }}
                              formatter={(v: number) => [formatINR(v), 'Revenue']}
                            />
                            <Bar dataKey="mrr" fill="#C6FF00" radius={[8, 8, 0, 0]} maxBarSize={48} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="glass-card rounded-3xl p-5 sm:p-6 flex flex-col">
                      <h2 className="text-base font-bold text-white">Plan Distribution</h2>
                      <p className="text-xs text-zinc-400 mb-3">Pro vs Basic gyms</p>
                      {planSplit.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-xs text-zinc-500">No gyms registered yet.</div>
                      ) : (
                        <>
                          <div className="h-44">
                            <ResponsiveContainer width="100%" height="100%">
                              <PieChart>
                                <Pie data={planSplit} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={46} outerRadius={70} paddingAngle={5}>
                                  {planSplit.map((entry) => (
                                    <Cell key={entry.name} fill={entry.color} />
                                  ))}
                                </Pie>
                                <Tooltip contentStyle={{ backgroundColor: '#121212', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 12, color: '#fff', fontSize: 12 }} />
                              </PieChart>
                            </ResponsiveContainer>
                          </div>
                          <div className="space-y-2 mt-2">
                            {planSplit.map((p) => (
                              <div key={p.name} className="flex items-center justify-between text-xs">
                                <span className="flex items-center gap-2 text-zinc-300">
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                                  {p.name}
                                </span>
                                <span className="font-bold text-white">{p.value} gyms</span>
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Pending Approvals + Recent Gyms */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    <div className="glass-card rounded-3xl p-5 sm:p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-white">Pending Approvals ({stats.pendingCount})</h2>
                        <button type="button" onClick={() => setTab('approvals')} className="text-xs font-bold text-[#C6FF00] hover:underline">
                          View All →
                        </button>
                      </div>
                      {requests.filter((r) => r.status === 'pending').length === 0 ? (
                        <p className="text-xs text-zinc-500 py-6 text-center">No pending payment requests.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {requests
                            .filter((r) => r.status === 'pending')
                            .slice(0, 4)
                            .map((r) => {
                              const g = gymMap.get(r.gym_id);
                              return (
                                <div key={r.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/8">
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-white truncate">{g?.gym_name || 'Unknown Gym'}</p>
                                    <p className="text-[11px] text-zinc-400">
                                      {r.plan.toUpperCase()} • {formatINR(r.amount)} • {formatDateDDMMYYYY(r.created_at)}
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={actionId === r.id}
                                    onClick={() => approveRequest(r)}
                                    className="px-3.5 py-2 rounded-xl bg-[#C6FF00] text-[#0A0A0A] text-xs font-extrabold shrink-0"
                                  >
                                    Approve
                                  </button>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>

                    <div className="glass-card rounded-3xl p-5 sm:p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h2 className="text-base font-bold text-white">Recently Joined Gyms</h2>
                        <button type="button" onClick={() => setTab('gyms')} className="text-xs font-bold text-[#C6FF00] hover:underline">
                          Manage All →
                        </button>
                      </div>
                      {gyms.length === 0 ? (
                        <p className="text-xs text-zinc-500 py-6 text-center">No gyms have signed up yet.</p>
                      ) : (
                        <div className="space-y-2.5">
                          {gyms.slice(0, 4).map((g) => (
                            <div key={g.id} className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-black/40 border border-white/8">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-white truncate">{g.gym_name}</p>
                                <p className="text-[11px] text-zinc-400">
                                  {g.owner_name} • {g.city || 'India'} • {memberCounts[g.id] || 0} members
                                </p>
                              </div>
                              <StatusBadge status={g.status} />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* GYMS TAB */}
              {tab === 'gyms' && (
                <div className="glass-card rounded-3xl overflow-hidden">
                  <div className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/8">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                      {([
                        { id: 'all', label: `All (${gyms.length})` },
                        { id: 'active', label: `Active (${stats.active})` },
                        { id: 'trial', label: `Trial (${stats.trial})` },
                        { id: 'expired', label: `Expired (${stats.expired})` },
                      ] as Array<{ id: GymFilter; label: string }>).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setGymFilter(f.id)}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap border transition-all ${
                            gymFilter === f.id
                              ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                              : 'bg-white/[0.04] text-zinc-400 border-white/10 hover:text-white'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full md:w-72">
                      <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search gym, owner, city, code..."
                        className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-white/8 bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-400">
                          <th className="py-3 px-5 font-semibold">Gym</th>
                          <th className="py-3 px-4 font-semibold">Owner & Phone</th>
                          <th className="py-3 px-4 font-semibold">City</th>
                          <th className="py-3 px-4 font-semibold">Plan</th>
                          <th className="py-3 px-4 font-semibold">Status</th>
                          <th className="py-3 px-4 font-semibold">Members</th>
                          <th className="py-3 px-4 font-semibold">Joined</th>
                          <th className="py-3 px-5 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/6 text-xs">
                        {filteredGyms.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-12 text-center text-zinc-500">
                              No gyms match your search/filter.
                            </td>
                          </tr>
                        ) : (
                          filteredGyms.map((g) => (
                            <tr key={g.id} className="hover:bg-white/[0.025]">
                              <td className="py-3.5 px-5">
                                <p className="font-bold text-white">{g.gym_name}</p>
                                <p className="text-[10px] font-mono text-[#C6FF00]">{g.gym_code}</p>
                              </td>
                              <td className="py-3.5 px-4">
                                <p className="text-zinc-200 font-semibold">{g.owner_name}</p>
                                <p className="text-[10px] text-zinc-500">{formatIndianPhone(g.phone)}</p>
                              </td>
                              <td className="py-3.5 px-4 text-zinc-400">{g.city || '—'}</td>
                              <td className="py-3.5 px-4 uppercase font-bold text-zinc-200">{g.plan}</td>
                              <td className="py-3.5 px-4"><StatusBadge status={g.status} /></td>
                              <td className="py-3.5 px-4 font-bold text-white">{memberCounts[g.id] || 0}</td>
                              <td className="py-3.5 px-4 text-zinc-400">{formatDateDDMMYYYY(g.created_at)}</td>
                              <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={actionId === g.id}
                                    onClick={() => activateGym(g)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#C6FF00]/15 hover:bg-[#C6FF00]/25 text-[#C6FF00] text-[11px] font-bold"
                                  >
                                    <CheckCircle2 size={12} /> Activate 30d
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionId === g.id}
                                    onClick={() => extendTrial(g)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] font-bold"
                                  >
                                    <CalendarPlus size={12} /> +7d Trial
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionId === g.id}
                                    onClick={() => suspendGym(g)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-400 text-[11px] font-bold"
                                  >
                                    <Ban size={12} /> Suspend
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* APPROVALS TAB */}
              {tab === 'approvals' && (
                <div className="glass-card rounded-3xl p-5 sm:p-6">
                  <h2 className="text-base font-bold text-white mb-4">
                    All Payment Requests ({stats.pendingCount} Pending)
                  </h2>
                  {requests.length === 0 ? (
                    <p className="text-xs text-zinc-500 py-10 text-center">No subscription payment requests submitted yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {requests.map((r) => {
                        const g = gymMap.get(r.gym_id);
                        return (
                          <div key={r.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-black/40 border border-white/8">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-white">{g?.gym_name || 'Unknown Gym'}</p>
                                <StatusBadge status={r.status} />
                              </div>
                              <p className="text-xs text-zinc-400 mt-0.5">
                                {g?.owner_name} ({g?.email}) • {r.plan.toUpperCase()} ({formatINR(r.amount)}) • {formatDateDDMMYYYY(r.created_at)}
                              </p>
                            </div>
                            {r.status === 'pending' && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={actionId === r.id}
                                  onClick={() => rejectRequest(r)}
                                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-red-500/12 hover:bg-red-500/20 text-red-400 text-xs font-bold"
                                >
                                  <XCircle size={14} /> Reject
                                </button>
                                <button
                                  type="button"
                                  disabled={actionId === r.id}
                                  onClick={() => approveRequest(r)}
                                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-xs font-extrabold"
                                >
                                  {actionId === r.id ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={14} />}
                                  Approve (30 Days)
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* SETTINGS TAB */}
              {tab === 'settings' && (
                <form onSubmit={saveRazorpayLinks} className="glass-card rounded-3xl p-6 max-w-2xl space-y-5">
                  <div>
                    <h2 className="text-lg font-bold text-white">Razorpay Payment Links</h2>
                    <p className="text-xs text-zinc-400 mt-1">
                      These links open in a new tab when gym owners click "Pay ₹499" or "Pay ₹999" inside their Subscription page.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Basic Plan Link (₹499 / month)</label>
                    <input
                      type="url"
                      value={link499}
                      onChange={(e) => setLink499(e.target.value)}
                      placeholder="https://rzp.io/l/gymdesk-499"
                      className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Pro Plan Link (₹999 / month)</label>
                    <input
                      type="url"
                      value={link999}
                      onChange={(e) => setLink999(e.target.value)}
                      placeholder="https://rzp.io/l/gymdesk-999"
                      className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingLinks}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm lime-glow"
                  >
                    {savingLinks ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    Save Razorpay Links
                  </button>
                </form>
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#0E0E0E]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-4">
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                active ? 'text-[#C6FF00]' : 'text-zinc-500'
              }`}
            >
              <item.icon size={19} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
