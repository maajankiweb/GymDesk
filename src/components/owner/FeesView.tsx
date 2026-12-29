import React, { useMemo, useState } from 'react';
import { MessageCircle, CheckCircle2, Loader2, IndianRupee, Clock } from 'lucide-react';
import { supabase } from '../../config/supabase';
import { MEMBERSHIP_PLANS, type Gym, type Member, type Payment, type PaymentMode } from '../../types';
import { MemberAvatar, Modal, StatusBadge } from '../ui/Common';
import { useToast } from '../ui/Toast';
import {
  buildWhatsAppUrl,
  calculateExpiryDate,
  formatDateDDMMYYYY,
  formatIndianPhone,
  formatINR,
  generateReceiptNo,
  getDaysRemaining,
  getMemberStatus,
  getPlanPrice,
  toISODateLocal,
} from '../../utils/format';

interface FeesViewProps {
  gym: Gym;
  members: Member[];
  onRefresh: () => Promise<void>;
  onShowReceipt: (member: Member, payment: Payment) => void;
}

export function FeesView({ gym, members, onRefresh, onShowReceipt }: FeesViewProps) {
  const [payingMember, setPayingMember] = useState<Member | null>(null);
  const [renewPlan, setRenewPlan] = useState<string>('1 Month');
  const [amount, setAmount] = useState<string>('1000');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  // Members with fees due (expiring in 3 days) or expired
  const dueList = useMemo(() => {
    return members
      .filter((m) => getDaysRemaining(m.expiry_date) <= 3)
      .sort((a, b) => getDaysRemaining(a.expiry_date) - getDaysRemaining(b.expiry_date));
  }, [members]);

  const totalDueAmount = useMemo(
    () => dueList.reduce((sum, m) => sum + Number(m.fee || 0), 0),
    [dueList]
  );

  const openMarkPaid = (m: Member) => {
    setPayingMember(m);
    const defaultPlan = MEMBERSHIP_PLANS.includes(m.plan as typeof MEMBERSHIP_PLANS[number]) ? m.plan : '1 Month';
    setRenewPlan(defaultPlan);
    setAmount(String(getPlanPrice(defaultPlan, gym.plan_prices)));
    setMode('UPI');
  };

  const handlePlanChange = (p: string) => {
    setRenewPlan(p);
    setAmount(String(getPlanPrice(p, gym.plan_prices)));
  };

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingMember) return;

    setSaving(true);
    try {
      const todayISO = toISODateLocal();
      const baseStart = payingMember.expiry_date > todayISO ? payingMember.expiry_date : todayISO;
      const newExpiry = calculateExpiryDate(baseStart, renewPlan);
      const numericAmount = Number(amount) || getPlanPrice(renewPlan, gym.plan_prices);

      const { data: updatedMember, error: memberErr } = await supabase
        .from('members')
        .update({
          plan: renewPlan,
          fee: numericAmount,
          expiry_date: newExpiry,
        })
        .eq('id', payingMember.id)
        .select('*')
        .single();

      if (memberErr) throw memberErr;

      const { data: paymentRow, error: payErr } = await supabase
        .from('payments')
        .insert({
          gym_id: gym.id,
          member_id: payingMember.id,
          receipt_no: generateReceiptNo(),
          plan: renewPlan,
          amount: numericAmount,
          mode,
          paid_at: new Date().toISOString(),
          valid_till: newExpiry,
        })
        .select('*')
        .single();

      if (payErr) throw payErr;

      showToast(`Payment recorded for ${payingMember.name}!`, 'success');
      setPayingMember(null);
      await onRefresh();
      onShowReceipt((updatedMember || payingMember) as Member, paymentRow as Payment);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to mark paid.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Fees & Reminders</h1>
          <p className="text-xs text-zinc-400">Members expiring within 3 days or already expired.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex items-center gap-2">
            <Clock size={15} className="text-amber-300" />
            <span className="text-xs font-bold text-amber-200">{dueList.length} Due / Expired</span>
          </div>
          <div className="px-4 py-2 rounded-2xl bg-[#C6FF00]/10 border border-[#C6FF00]/25 flex items-center gap-2">
            <IndianRupee size={15} className="text-[#C6FF00]" />
            <span className="text-xs font-bold text-[#C6FF00]">{formatINR(totalDueAmount)} Pending</span>
          </div>
        </div>
      </div>

      {dueList.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <CheckCircle2 size={36} className="text-[#C6FF00] mx-auto mb-3" />
          <p className="text-base font-bold text-white">All fees are up to date!</p>
          <p className="text-xs text-zinc-400 mt-1">No members are expiring within the next 3 days or overdue.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {dueList.map((m) => {
            const days = getDaysRemaining(m.expiry_date);
            const status = getMemberStatus(m.expiry_date);
            const waText = `Hi ${m.name}, your ${m.plan} membership at ${gym.gym_name} expires on ${formatDateDDMMYYYY(m.expiry_date)}. Please renew to continue your workouts. Fee: ${formatINR(m.fee)}. Thank you! 💪`;
            return (
              <div
                key={m.id}
                className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <MemberAvatar name={m.name} url={m.photo_url} size="lg" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm sm:text-base font-bold text-white truncate">{m.name}</p>
                      <StatusBadge status={status} />
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{formatIndianPhone(m.phone)} • {m.plan}</p>
                    <p className={`text-xs font-semibold mt-1 ${days < 0 ? 'text-red-400' : 'text-amber-300'}`}>
                      {days < 0
                        ? `${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'} overdue (Exp: ${formatDateDDMMYYYY(m.expiry_date)})`
                        : days === 0
                        ? `Expires TODAY (${formatDateDDMMYYYY(m.expiry_date)})`
                        : `Expires in ${days} day${days === 1 ? '' : 's'} (${formatDateDDMMYYYY(m.expiry_date)})`}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <div className="sm:text-right mr-1">
                    <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold">Amount Due</p>
                    <p className="text-xl font-black text-white">{formatINR(m.fee)}</p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <a
                      href={buildWhatsAppUrl(m.phone, waText)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/40 text-[#25D366] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      <MessageCircle size={15} /> Send WhatsApp Reminder
                    </a>
                    <button
                      type="button"
                      onClick={() => openMarkPaid(m)}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-xs font-extrabold transition-colors whitespace-nowrap"
                    >
                      <CheckCircle2 size={15} /> Mark Paid
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Mark Paid Modal */}
      <Modal
        open={Boolean(payingMember)}
        onClose={() => setPayingMember(null)}
        title="Collect Renewal Fee"
        subtitle={payingMember ? `Renewing ${payingMember.name}'s membership` : ''}
      >
        {payingMember && (
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Renewal Plan</label>
              <select
                value={renewPlan}
                onChange={(e) => handlePlanChange(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              >
                {MEMBERSHIP_PLANS.map((p) => (
                  <option key={p} value={p}>
                    {p} — {formatINR(getPlanPrice(p, gym.plan_prices))}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Amount Received (₹)</label>
              <input
                type="number"
                required
                min={0}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-base font-bold text-[#C6FF00]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Payment Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {(['UPI', 'Cash', 'Card'] as PaymentMode[]).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => setMode(pm)}
                    className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                      mode === pm
                        ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                        : 'bg-black/40 text-zinc-400 border-white/10'
                    }`}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#C6FF00]/10 border border-[#C6FF00]/25 text-xs flex items-center justify-between">
              <span className="text-zinc-300">New Valid Till Date</span>
              <span className="font-black text-[#C6FF00]">
                {formatDateDDMMYYYY(
                  calculateExpiryDate(
                    payingMember.expiry_date > toISODateLocal() ? payingMember.expiry_date : toISODateLocal(),
                    renewPlan
                  )
                )}
              </span>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {saving && <Loader2 size={16} className="animate-spin" />}
              Confirm Payment & Show Receipt
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
