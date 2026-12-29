import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Dumbbell,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
  Loader2,
  CalendarPlus,
  Ban,
  XCircle,
} from 'lucide-react';
import { supabase, DEFAULT_RAZORPAY_499, DEFAULT_RAZORPAY_999 } from '../config/supabase';
import { useAuth } from '../context/AuthContext';
import type { Gym, PaymentRequest, PlatformSettings } from '../types';
import { AnimatedCounter, StatusBadge } from './ui/Common';
import { PWAInstallButton } from './ui/PWAInstallButton';
import { useToast } from './ui/Toast';
import { formatDateDDMMYYYY, formatINR } from '../utils/format';

type SidebarSection = 'dashboard' | 'mrr' | 'requests' | 'gyms' | 'razorpay';

export function SuperAdminPanel() {
  const [activeNav, setActiveNav] = useState<SidebarSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [gyms, setGyms] = useState<Gym[]>([]);
  const [memberCounts, setMemberCounts] = useState<Record<string, number>>({});
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [link499, setLink499] = useState('');
  const [link999, setLink999] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingLinks, setSavingLinks] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const { signOut, user } = useAuth();
  const { showToast } = useToast();

  const handleSignOut = async () => {
    await signOut();
    window.history.pushState({}, '', '/');
    window.dispatchEvent(new PopStateEvent('popstate'));
    document.title = 'GymDesk — Run Your Gym on Autopilot';
  };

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
        setLink499(ps.razorpay_link_499 || DEFAULT_RAZORPAY_499);
        setLink999(ps.razorpay_link_999 || DEFAULT_RAZORPAY_999);
      } else {
        setLink499(DEFAULT_RAZORPAY_499);
        setLink999(DEFAULT_RAZORPAY_999);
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
    const activeBasic = activeGyms.filter((g) => g.plan === 'basic').length;
    const activePro = activeGyms.filter((g) => g.plan === 'pro').length;
    const mrr = activeBasic * 499 + activePro * 999;
    const pendingCount = requests.filter((r) => r.status === 'pending').length;

    return {
      total: gyms.length,
      active: activeGyms.length,
      activeBasic,
      activePro,
      trial: trialGyms.length,
      expired: expiredGyms.length,
      mrr,
      pendingCount,
    };
  }, [gyms, requests]);

  const mrrBars = useMemo(() => {
    const now = new Date();
    const months: Array<{ key: string; label: string; value: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleString('en-IN', { month: 'short' }),
        value: 0,
      });
    }

    const approved = requests.filter((r) => r.status === 'approved');
    if (approved.length > 0) {
      for (const r of approved) {
        const d = new Date(r.created_at);
        const bucket = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
        if (bucket) bucket.value += Number(r.amount || 0);
      }
    } else {
      months[months.length - 1].value = stats.mrr;
    }

    const maxVal = Math.max(...months.map((m) => m.value), 0);
    return months.map((m) => ({
      ...m,
      pct: maxVal > 0 ? Math.max(8, Math.round((m.value / maxVal) * 100)) : 4,
    }));
  }, [requests, stats.mrr]);

  const filteredGyms = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return gyms;
    return gyms.filter(
      (g) =>
        g.gym_name.toLowerCase().includes(q) ||
        g.owner_name.toLowerCase().includes(q) ||
        g.city.toLowerCase().includes(q) ||
        g.gym_code.toLowerCase().includes(q)
    );
  }, [gyms, search]);

  const gymMap = useMemo(() => new Map(gyms.map((g) => [g.id, g])), [gyms]);

  const activateGym = async (gym: Gym) => {
    setActionId(gym.id);
    try {
      const nextEnd = new Date();
      nextEnd.setDate(nextEnd.getDate() + 30);
      const { error } = await supabase
        .from('gyms')
        .update({ status: 'active', plan_ends_at: nextEnd.toISOString() })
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
      showToast('Payment request rejected.', 'info');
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
      const { error } = await supabase.from('platform_settings').upsert({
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

  const navItems: Array<{
    id: SidebarSection;
    label: string;
    icon: React.ComponentType<{ size?: number }>;
    targetId?: string;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, targetId: 'admin-top' },
    { id: 'mrr', label: 'SaaS MRR', icon: TrendingUp, targetId: 'mrr-section' },
    { id: 'razorpay', label: 'Razorpay Links', icon: Link2, targetId: 'razorpay-section' },
    {
      id: 'requests',
      label: 'Payment Requests',
      icon: ShieldCheck,
      targetId: 'requests-section',
      badge: stats.pendingCount > 0 ? stats.pendingCount : undefined,
    },
    { id: 'gyms', label: 'All Gyms', icon: Building2, targetId: 'gyms-section', badge: stats.total },
  ];

  const handleNavClick = (item: (typeof navItems)[number]) => {
    setActiveNav(item.id);
    setMobileMenuOpen(false);
    if (item.id === 'dashboard') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (item.targetId) {
      const el = document.getElementById(item.targetId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="admin-top" className="min-h-screen bg-[#070707] text-white flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-white/8 bg-[#0C0C0C] z-40">
        <div className="p-5 border-b border-white/8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center shrink-0 shadow-[0_0_20px_-4px_rgba(198,255,0,0.5)]">
              <Dumbbell size={20} strokeWidth={2.6} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-black text-white leading-tight truncate">GymDesk Admin</p>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#C6FF00] mt-0.5">
                Super Admin
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#C6FF00] text-[#0A0A0A] font-extrabold shadow-[0_0_24px_-8px_rgba(198,255,0,0.6)]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon size={17} />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                      active
                        ? 'bg-[#0A0A0A] text-[#C6FF00]'
                        : item.id === 'requests'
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
          <PWAInstallButton />
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/6">
            <p className="text-[10px] uppercase font-bold text-[#C6FF00]">SaaS Owner</p>
            <p className="text-xs font-semibold text-white truncate mt-0.5">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.05] hover:bg-red-500/15 hover:text-red-400 text-xs font-bold text-zinc-300 transition-colors"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 border-b border-white/8 bg-[#0A0A0A]/95 backdrop-blur-xl">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="lg:hidden w-9 h-9 rounded-xl bg-white/[0.06] text-white flex items-center justify-center shrink-0"
                aria-label="Toggle sidebar menu"
              >
                {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
              </button>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-black text-white leading-tight truncate">
                  GymDesk Super Admin
                </h1>
                <p className="text-[11px] text-zinc-400 truncate">{user?.email}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden sm:block">
                <PWAInstallButton compact />
              </div>
              <button
                type="button"
                onClick={fetchAll}
                disabled={loading}
                className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                title="Refresh data"
              >
                <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-red-500/15 border border-white/10 hover:border-red-500/30 text-xs font-semibold text-zinc-200 hover:text-red-400 transition-colors"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-16 z-40 bg-[#0A0A0A]/98 backdrop-blur-xl p-5 flex flex-col justify-between">
            <div className="space-y-2">
              {navItems.map((item) => {
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-sm font-bold border ${
                      active
                        ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                        : 'bg-white/[0.04] text-zinc-200 border-white/8'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <item.icon size={18} />
                      {item.label}
                    </span>
                    {item.badge !== undefined && (
                      <span className="text-xs font-black px-2 py-0.5 rounded-full bg-black/20">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 font-bold text-sm flex items-center justify-center gap-2"
            >
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        )}

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
          {loading ? (
            <div className="py-28 flex flex-col items-center justify-center gap-3">
              <Loader2 size={32} className="animate-spin text-[#C6FF00]" />
              <p className="text-xs text-zinc-400">Loading Super Admin dashboard...</p>
            </div>
          ) : (
            <>
              {/* 1. FIVE KPI STAT CARDS */}
              <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                <div className="rounded-2xl bg-[#101010] border border-white/8 p-5">
                  <p className="text-xs font-medium text-zinc-400">Total Gyms</p>
                  <p className="text-3xl font-black text-white mt-2">
                    <AnimatedCounter value={stats.total} />
                  </p>
                </div>
                <div className="rounded-2xl bg-[#101010] border border-white/8 p-5">
                  <p className="text-xs font-medium text-zinc-400">Active Subscriptions</p>
                  <p className="text-3xl font-black text-emerald-400 mt-2">
                    <AnimatedCounter value={stats.active} />
                  </p>
                </div>
                <div className="rounded-2xl bg-[#101010] border border-white/8 p-5">
                  <p className="text-xs font-medium text-zinc-400">Trial Gyms</p>
                  <p className="text-3xl font-black text-amber-400 mt-2">
                    <AnimatedCounter value={stats.trial} />
                  </p>
                </div>
                <div className="rounded-2xl bg-[#101010] border border-white/8 p-5">
                  <p className="text-xs font-medium text-zinc-400">Expired / Suspended</p>
                  <p className="text-3xl font-black text-red-400 mt-2">
                    <AnimatedCounter value={stats.expired} />
                  </p>
                </div>
                <div className="col-span-2 md:col-span-1 rounded-2xl bg-gradient-to-br from-[#C6FF00]/10 to-[#0F120A] border border-[#C6FF00]/30 p-5">
                  <p className="text-xs font-semibold text-[#C6FF00]">Monthly SaaS MRR</p>
                  <p className="text-3xl font-black text-[#C6FF00] mt-2">
                    <AnimatedCounter value={stats.mrr} prefix="₹" />
                  </p>
                </div>
              </section>

              {/* 2. SAAS MRR OVERVIEW + RAZORPAY PAYMENT LINKS */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
                <div
                  id="mrr-section"
                  className="lg:col-span-7 scroll-mt-20 rounded-2xl bg-[#101010] border border-white/8 p-5 sm:p-6 flex flex-col justify-between"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-6">
                    <div>
                      <h2 className="text-base font-bold text-white">SaaS MRR Overview</h2>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {stats.activeBasic} Basic (₹499) • {stats.activePro} Pro (₹999) active gyms
                      </p>
                    </div>
                    <span className="text-xs font-bold text-[#C6FF00] whitespace-nowrap">
                      Current MRR: {formatINR(stats.mrr)}
                    </span>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5 sm:gap-5 items-end pt-2">
                    {mrrBars.map((bar, idx) => (
                      <div key={bar.key} className="flex flex-col items-center gap-1.5 sm:gap-2">
                        <span className="text-[10px] sm:text-[11px] font-medium text-zinc-400 truncate max-w-full">{formatINR(bar.value)}</span>
                        <div className="w-full max-w-[48px] h-32 sm:h-36 rounded-xl bg-black/50 border border-white/5 flex items-end overflow-hidden p-0.5">
                          <div
                            className={`w-full rounded-lg transition-all duration-700 ${
                              idx === mrrBars.length - 1 ? 'bg-[#C6FF00]' : 'bg-[#C6FF00]/55'
                            }`}
                            style={{ height: `${bar.pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] sm:text-[11px] font-medium text-zinc-400">{bar.label}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  id="razorpay-section"
                  onSubmit={saveRazorpayLinks}
                  className="lg:col-span-5 scroll-mt-20 rounded-2xl bg-[#101010] border border-white/8 p-5 sm:p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-4">
                    <h2 className="text-base font-bold text-white flex items-center gap-2">
                      <Link2 size={17} className="text-[#C6FF00]" />
                      Razorpay Payment Links
                    </h2>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                        Basic Plan Link (₹499/mo)
                      </label>
                      <input
                        type="url"
                        value={link499}
                        onChange={(e) => setLink499(e.target.value)}
                        placeholder="https://rzp.io/l/gymdesk-basic-499"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/55 border border-white/10 focus:border-[#C6FF00] focus:outline-none text-xs sm:text-sm text-white placeholder:text-zinc-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                        Pro Plan Link (₹999/mo)
                      </label>
                      <input
                        type="url"
                        value={link999}
                        onChange={(e) => setLink999(e.target.value)}
                        placeholder="https://rzp.io/l/gymdesk-pro-999"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-black/55 border border-white/10 focus:border-[#C6FF00] focus:outline-none text-xs sm:text-sm text-white placeholder:text-zinc-600"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingLinks}
                    className="w-full py-3 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2 transition-colors lime-glow disabled:opacity-60"
                  >
                    {savingLinks ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                    Save Razorpay Links
                  </button>
                </form>
              </section>

              {/* 3. PAYMENT REQUESTS */}
              <section
                id="requests-section"
                className="scroll-mt-20 rounded-2xl bg-[#101010] border border-white/8 p-5 sm:p-6"
              >
                <h2 className="text-base font-bold text-white flex items-center gap-2 mb-3">
                  <ShieldCheck size={17} className="text-[#C6FF00]" />
                  Payment Requests ({stats.pendingCount} pending)
                </h2>

                {requests.length === 0 ? (
                  <p className="text-xs text-zinc-500">No gym payment requests yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {requests.map((r) => {
                      const g = gymMap.get(r.gym_id);
                      return (
                        <div
                          key={r.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-black/45 border border-white/8"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-bold text-white">{g?.gym_name || 'Unknown Gym'}</p>
                              <StatusBadge status={r.status} />
                            </div>
                            <p className="text-xs text-zinc-400 mt-0.5">
                              {g?.owner_name} • {r.plan.toUpperCase()} ({formatINR(r.amount)}) • {formatDateDDMMYYYY(r.created_at)}
                            </p>
                          </div>
                          {r.status === 'pending' && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={actionId === r.id}
                                onClick={() => rejectRequest(r)}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-500/12 hover:bg-red-500/20 text-red-400 text-xs font-bold"
                              >
                                <XCircle size={13} /> Reject
                              </button>
                              <button
                                type="button"
                                disabled={actionId === r.id}
                                onClick={() => approveRequest(r)}
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-xs font-extrabold"
                              >
                                {actionId === r.id ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                                Approve (30 Days)
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 4. ALL REGISTERED GYMS */}
              <section
                id="gyms-section"
                className="scroll-mt-20 rounded-2xl bg-[#101010] border border-white/8 overflow-hidden"
              >
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/8">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <Building2 size={17} className="text-[#C6FF00]" />
                    All Registered Gyms
                  </h2>
                  <div className="relative w-full sm:w-72">
                    <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search gym, owner, city, code..."
                      className="w-full pl-9 pr-3.5 py-2 rounded-xl bg-black/55 border border-white/10 focus:border-[#C6FF00] focus:outline-none text-xs text-white placeholder:text-zinc-600"
                    />
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-white/8 bg-white/[0.02] text-xs font-semibold text-zinc-400">
                        <th className="py-3 px-5">Gym</th>
                        <th className="py-3 px-4">Owner</th>
                        <th className="py-3 px-4">City</th>
                        <th className="py-3 px-4">Plan</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Members</th>
                        <th className="py-3 px-4">Joined</th>
                        <th className="py-3 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6 text-xs">
                      {filteredGyms.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-12 text-center text-zinc-500">
                            No gyms found.
                          </td>
                        </tr>
                      ) : (
                        filteredGyms.map((g) => (
                          <tr key={g.id} className="hover:bg-white/[0.025]">
                            <td className="py-3.5 px-5">
                              <p className="font-bold text-white">{g.gym_name}</p>
                              <p className="text-[10px] font-mono text-[#C6FF00]">{g.gym_code}</p>
                            </td>
                            <td className="py-3.5 px-4 text-zinc-200">{g.owner_name}</td>
                            <td className="py-3.5 px-4 text-zinc-400">{g.city || '—'}</td>
                            <td className="py-3.5 px-4 uppercase font-bold text-zinc-200">{g.plan}</td>
                            <td className="py-3.5 px-4">
                              <StatusBadge status={g.status} />
                            </td>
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
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
