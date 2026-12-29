import React, { useEffect, useState } from 'react';
import { CreditCard, ExternalLink, CheckCircle2, Clock, Star, Check, Loader2 } from 'lucide-react';
import { supabase } from '../../config/supabase';
import type { Gym, PaymentRequest, PlanTier, PlatformSettings } from '../../types';
import { StatusBadge } from '../ui/Common';
import { useToast } from '../ui/Toast';
import { formatDateDDMMYYYY, formatINR, getDaysFromNow } from '../../utils/format';

interface SubscriptionViewProps {
  gym: Gym;
}

export function SubscriptionView({ gym }: SubscriptionViewProps) {
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [submittingPlan, setSubmittingPlan] = useState<PlanTier | null>(null);
  const { showToast } = useToast();

  const loadData = async () => {
    const [{ data: ps }, { data: reqs }] = await Promise.all([
      supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('payment_requests').select('*').eq('gym_id', gym.id).order('created_at', { ascending: false }),
    ]);
    if (ps) setSettings(ps as PlatformSettings);
    if (reqs) setRequests(reqs as PaymentRequest[]);
  };

  useEffect(() => {
    loadData();
  }, [gym.id]);

  const trialDaysLeft = getDaysFromNow(gym.trial_ends_at);
  const planDaysLeft = getDaysFromNow(gym.plan_ends_at);

  const openRazorpay = (plan: PlanTier) => {
    const link = plan === 'basic' ? settings?.razorpay_link_499 : settings?.razorpay_link_999;
    if (!link) {
      showToast('Payment link is not configured yet by the admin. You can still click "I have paid" to send a request.', 'info');
      return;
    }
    window.open(link, '_blank', 'noopener,noreferrer');
  };

  const handleIHavePaid = async (plan: PlanTier) => {
    setSubmittingPlan(plan);
    try {
      const amount = plan === 'basic' ? 499 : 999;
      const { error } = await supabase.from('payment_requests').insert({
        gym_id: gym.id,
        plan,
        amount,
        status: 'pending',
      });
      if (error) throw error;
      showToast(`Payment request for ₹${amount} sent to Super Admin for approval!`, 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create payment request.', 'error');
    } finally {
      setSubmittingPlan(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Subscription</h1>
        <p className="text-xs text-zinc-400">Manage your GymDesk SaaS plan and renewals.</p>
      </div>

      {/* Current Plan Card */}
      <div className="glass-card rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">Current Plan</span>
            <StatusBadge status={gym.status} />
          </div>
          <h2 className="text-3xl font-black text-white uppercase">
            {gym.plan} <span className="text-[#C6FF00] text-xl">{gym.plan === 'basic' ? '₹499/mo' : '₹999/mo'}</span>
          </h2>
          <p className="text-xs text-zinc-400 mt-1.5 flex items-center gap-1.5">
            <Clock size={13} className="text-[#C6FF00]" />
            {gym.status === 'trial'
              ? `Trial ends on ${formatDateDDMMYYYY(gym.trial_ends_at)} (${trialDaysLeft} days left)`
              : gym.plan_ends_at
              ? `Active until ${formatDateDDMMYYYY(gym.plan_ends_at)} (${planDaysLeft} days left)`
              : 'Activate a plan below to continue uninterrupted'}
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-[#C6FF00]/12 border border-[#C6FF00]/25 text-[#C6FF00] flex items-center justify-center shrink-0">
          <CreditCard size={22} />
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Basic */}
        <div className="glass-card rounded-3xl p-6 flex flex-col">
          <p className="text-xs font-bold uppercase tracking-wider text-zinc-400">Basic Plan</p>
          <p className="text-4xl font-black text-white mt-2">₹499<span className="text-sm text-zinc-400 font-medium">/month</span></p>
          <ul className="mt-5 space-y-2.5 text-xs text-zinc-300 flex-1">
            {['Up to 100 members', 'WhatsApp reminders & receipts', 'Check-in Desk kiosk', 'Member App included'].map((f) => (
              <li key={f} className="flex items-center gap-2"><Check size={14} className="text-[#C6FF00]" /> {f}</li>
            ))}
          </ul>
          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={() => openRazorpay('basic')}
              className="w-full py-3 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              Pay ₹499 <ExternalLink size={14} />
            </button>
            <button
              type="button"
              disabled={submittingPlan === 'basic'}
              onClick={() => handleIHavePaid('basic')}
              className="w-full py-2.5 rounded-xl bg-[#C6FF00]/12 hover:bg-[#C6FF00]/20 border border-[#C6FF00]/30 text-[#C6FF00] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              {submittingPlan === 'basic' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              I have paid ₹499
            </button>
          </div>
        </div>

        {/* Pro */}
        <div className="relative rounded-3xl p-6 flex flex-col bg-gradient-to-b from-[#C6FF00]/12 to-[#121212] border-2 border-[#C6FF00]">
          <span className="absolute -top-3 right-5 inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-[#C6FF00] text-[#0A0A0A] text-[10px] font-black uppercase">
            <Star size={11} fill="currentColor" /> Most Popular
          </span>
          <p className="text-xs font-bold uppercase tracking-wider text-[#C6FF00]">Pro Plan</p>
          <p className="text-4xl font-black text-white mt-2">₹999<span className="text-sm text-zinc-400 font-medium">/month</span></p>
          <ul className="mt-5 space-y-2.5 text-xs text-zinc-200 flex-1">
            {['Unlimited members', 'Trainers & assignments', 'Full Income Reports & analytics', 'Priority WhatsApp support'].map((f) => (
              <li key={f} className="flex items-center gap-2"><Check size={14} className="text-[#C6FF00]" /> {f}</li>
            ))}
          </ul>
          <div className="mt-6 space-y-2">
            <button
              type="button"
              onClick={() => openRazorpay('pro')}
              className="w-full py-3 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-sm font-extrabold flex items-center justify-center gap-2 lime-glow transition-colors"
            >
              Pay ₹999 <ExternalLink size={14} />
            </button>
            <button
              type="button"
              disabled={submittingPlan === 'pro'}
              onClick={() => handleIHavePaid('pro')}
              className="w-full py-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              {submittingPlan === 'pro' ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
              I have paid ₹999
            </button>
          </div>
        </div>
      </div>

      {/* Payment Requests History */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <h3 className="text-base font-bold text-white mb-4">Your Payment Requests</h3>
        {requests.length === 0 ? (
          <p className="text-xs text-zinc-500">No payment requests submitted yet.</p>
        ) : (
          <div className="space-y-2.5">
            {requests.map((r) => (
              <div key={r.id} className="flex items-center justify-between p-3.5 rounded-2xl bg-black/40 border border-white/6 text-xs">
                <div>
                  <p className="font-bold text-white uppercase">{r.plan} Plan — {formatINR(r.amount)}</p>
                  <p className="text-[11px] text-zinc-400">Requested on {formatDateDDMMYYYY(r.created_at)}</p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
