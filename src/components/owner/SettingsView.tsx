import React, { useState } from 'react';
import { Upload, Loader2, Save, Sparkles, Trash2, Copy } from 'lucide-react';
import { supabase } from '../../config/supabase';
import {
  MEMBERSHIP_PLANS,
  type Gym,
  type MembershipPlanName,
  type PaymentMode,
  type PlanPrices,
  type WorkoutPlan,
} from '../../types';
import { useToast } from '../ui/Toast';
import { uploadGymMedia } from '../../utils/storage';
import { calculateExpiryDate, generateReceiptNo, getSafePlanPrices, toISODateLocal } from '../../utils/format';

interface SettingsViewProps {
  gym: Gym;
  workoutPlans: WorkoutPlan[];
  onGymUpdated: () => Promise<void>;
  onRefreshAll: () => Promise<void>;
}

const DEMO_MEMBERS: Array<{
  name: string;
  phone: string;
  gender: 'Male' | 'Female';
  age: number;
  plan: MembershipPlanName;
  offsetDays: number; // negative = expired, 0..3 = due soon, >3 = active
}> = [
  { name: 'Aarav Sharma', phone: '9811011001', gender: 'Male', age: 26, plan: '3 Months', offsetDays: 42 },
  { name: 'Priya Nair', phone: '9811011002', gender: 'Female', age: 24, plan: '1 Month', offsetDays: 2 },
  { name: 'Rohan Kulkarni', phone: '9811011003', gender: 'Male', age: 29, plan: '6 Months', offsetDays: 95 },
  { name: 'Ananya Verma', phone: '9811011004', gender: 'Female', age: 23, plan: '1 Month', offsetDays: -4 },
  { name: 'Vikram Singh', phone: '9811011005', gender: 'Male', age: 31, plan: '12 Months', offsetDays: 210 },
  { name: 'Neha Patel', phone: '9811011006', gender: 'Female', age: 27, plan: '3 Months', offsetDays: 0 },
  { name: 'Kabir Mehta', phone: '9811011007', gender: 'Male', age: 25, plan: '1 Month', offsetDays: 18 },
  { name: 'Simran Kaur', phone: '9811011008', gender: 'Female', age: 28, plan: '3 Months', offsetDays: -9 },
  { name: 'Siddharth Rao', phone: '9811011009', gender: 'Male', age: 33, plan: '6 Months', offsetDays: 68 },
  { name: 'Ishita Joshi', phone: '9811011010', gender: 'Female', age: 22, plan: '1 Month', offsetDays: 1 },
  { name: 'Arjun Deshmukh', phone: '9811011011', gender: 'Male', age: 27, plan: '3 Months', offsetDays: 29 },
  { name: 'Divya Iyer', phone: '9811011012', gender: 'Female', age: 30, plan: '6 Months', offsetDays: -2 },
  { name: 'Manish Tiwari', phone: '9811011013', gender: 'Male', age: 35, plan: '1 Month', offsetDays: 11 },
  { name: 'Riya Malhotra', phone: '9811011014', gender: 'Female', age: 25, plan: '12 Months', offsetDays: 165 },
  { name: 'Karan Kapoor', phone: '9811011015', gender: 'Male', age: 24, plan: '3 Months', offsetDays: 3 },
];

export function SettingsView({ gym, workoutPlans, onGymUpdated, onRefreshAll }: SettingsViewProps) {
  const [ownerName, setOwnerName] = useState(gym.owner_name);
  const [gymName, setGymName] = useState(gym.gym_name);
  const [city, setCity] = useState(gym.city);
  const [phone, setPhone] = useState(gym.phone);
  const [logoUrl, setLogoUrl] = useState(gym.logo_url || '');
  const [prices, setPrices] = useState<PlanPrices>(getSafePlanPrices(gym.plan_prices));

  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [loadingDemo, setLoadingDemo] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);

  const { showToast } = useToast();

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await uploadGymMedia(file, 'logos', gym.id);
      setLogoUrl(url);
      await supabase.from('gyms').update({ logo_url: url }).eq('id', gym.id);
      showToast('Gym logo updated!', 'success');
      await onGymUpdated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Logo upload failed.', 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase
        .from('gyms')
        .update({
          owner_name: ownerName.trim(),
          gym_name: gymName.trim(),
          city: city.trim(),
          phone: phone.replace(/\D/g, '').slice(-10),
          logo_url: logoUrl || null,
          plan_prices: prices,
        })
        .eq('id', gym.id);

      if (error) throw error;
      showToast('Settings saved successfully!', 'success');
      await onGymUpdated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      // 1. Insert 2 demo trainers
      const { data: createdTrainers, error: tErr } = await supabase
        .from('trainers')
        .insert([
          { gym_id: gym.id, name: 'Vikram Rathore', phone: '9822001122', speciality: 'Strength & Hypertrophy', is_demo: true },
          { gym_id: gym.id, name: 'Pooja Deshpande', phone: '9822003344', speciality: 'Fat Loss & Mobility', is_demo: true },
        ])
        .select('*');
      if (tErr) throw tErr;

      const tIds = (createdTrainers || []).map((t) => t.id);
      const wpIds = workoutPlans.map((w) => w.id);

      // 2. Insert 15 demo members
      const memberInserts = DEMO_MEMBERS.map((dm, idx) => {
        const expDate = new Date();
        expDate.setDate(expDate.getDate() + dm.offsetDays);
        const expiryISO = toISODateLocal(expDate);

        const startDate = new Date(expDate);
        const monthsBack = dm.plan === '12 Months' ? 12 : dm.plan === '6 Months' ? 6 : dm.plan === '3 Months' ? 3 : 1;
        startDate.setMonth(startDate.getMonth() - monthsBack);
        const startISO = toISODateLocal(startDate);

        return {
          gym_id: gym.id,
          name: dm.name,
          phone: dm.phone,
          gender: dm.gender,
          age: dm.age,
          plan: dm.plan,
          fee: prices[dm.plan],
          start_date: startISO,
          expiry_date: expiryISO,
          trainer_id: tIds.length ? tIds[idx % tIds.length] : null,
          workout_plan_id: wpIds.length ? wpIds[idx % wpIds.length] : null,
          is_demo: true,
        };
      });

      const { data: createdMembers, error: mErr } = await supabase
        .from('members')
        .insert(memberInserts)
        .select('*');
      if (mErr) throw mErr;

      // 3. Past payments spread over last 6 months
      const modes: PaymentMode[] = ['UPI', 'UPI', 'Cash', 'Card'];
      const paymentInserts: Array<Record<string, unknown>> = [];
      const now = new Date();

      (createdMembers || []).forEach((m, i) => {
        // Add 1 to 2 historical payments per member spread across 0..5 months ago
        const monthsAgo = i % 6;
        const paidDate = new Date(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(25, 3 + (i * 2) % 22));
        paymentInserts.push({
          gym_id: gym.id,
          member_id: m.id,
          receipt_no: `${generateReceiptNo()}-D${i}`,
          plan: m.plan,
          amount: m.fee,
          mode: modes[i % modes.length],
          paid_at: paidDate.toISOString(),
          valid_till: m.expiry_date,
          is_demo: true,
        });

        if (i % 2 === 0) {
          const olderDate = new Date(now.getFullYear(), now.getMonth() - ((i + 2) % 6), 12);
          paymentInserts.push({
            gym_id: gym.id,
            member_id: m.id,
            receipt_no: `${generateReceiptNo()}-P${i}`,
            plan: '1 Month',
            amount: prices['1 Month'],
            mode: modes[(i + 1) % modes.length],
            paid_at: olderDate.toISOString(),
            valid_till: calculateExpiryDate(toISODateLocal(olderDate), '1 Month'),
            is_demo: true,
          });
        }
      });

      const { error: pErr } = await supabase.from('payments').insert(paymentInserts);
      if (pErr) throw pErr;

      // 4. Demo attendance check-ins across the current month
      const attendanceInserts: Array<Record<string, unknown>> = [];
      (createdMembers || []).slice(0, 10).forEach((m, i) => {
        for (let k = 0; k < 3; k++) {
          const d = new Date();
          d.setDate(Math.max(1, d.getDate() - (i % 5) - k * 2));
          d.setHours(6 + (i % 4), 15 + k * 10, 0, 0);
          attendanceInserts.push({
            gym_id: gym.id,
            member_id: m.id,
            checked_in_at: d.toISOString(),
            is_demo: true,
          });
        }
      });

      const { error: aErr } = await supabase.from('attendance').insert(attendanceInserts);
      if (aErr) throw aErr;

      showToast('Demo data loaded! 15 members, 2 trainers, payments & check-ins added.', 'success');
      await onRefreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load demo data.', 'error');
    } finally {
      setLoadingDemo(false);
    }
  };

  const handleClearDemo = async () => {
    if (!window.confirm('Clear all demo records? Your real members and payments will NOT be touched.')) return;
    setClearingDemo(true);
    try {
      const d1 = await supabase.from('attendance').delete().eq('gym_id', gym.id).eq('is_demo', true);
      if (d1.error) throw d1.error;
      const d2 = await supabase.from('payments').delete().eq('gym_id', gym.id).eq('is_demo', true);
      if (d2.error) throw d2.error;
      const d3 = await supabase.from('members').delete().eq('gym_id', gym.id).eq('is_demo', true);
      if (d3.error) throw d3.error;
      const d4 = await supabase.from('trainers').delete().eq('gym_id', gym.id).eq('is_demo', true);
      if (d4.error) throw d4.error;
      showToast('Demo data cleared cleanly!', 'info');
      await onRefreshAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not clear demo data.', 'error');
    } finally {
      setClearingDemo(false);
    }
  };

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(gym.gym_code);
      showToast(`Gym Code ${gym.gym_code} copied!`, 'success');
    } catch {
      showToast(`Gym Code: ${gym.gym_code}`, 'info');
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Settings</h1>
        <p className="text-xs text-zinc-400">Configure your gym profile, logo, membership plan prices, and demo data.</p>
      </div>

      {/* Gym Details & Logo */}
      <form onSubmit={handleSaveSettings} className="glass-card rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/8">
          <div className="flex items-center gap-4">
            {logoUrl ? (
              <img src={logoUrl} alt={gymName} className="w-16 h-16 rounded-2xl object-cover border border-white/15" />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-[#C6FF00] text-[#0A0A0A] font-black text-2xl flex items-center justify-center">
                {gymName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-bold text-white cursor-pointer">
                {uploadingLogo ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} className="text-[#C6FF00]" />}
                {uploadingLogo ? 'Uploading...' : 'Upload Gym Logo'}
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploadingLogo} />
              </label>
              <p className="text-[10px] text-zinc-500 mt-1">Shown on receipts, dashboard & Member App</p>
            </div>
          </div>

          <button
            type="button"
            onClick={copyCode}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#C6FF00]/12 border border-[#C6FF00]/30 text-[#C6FF00] text-xs font-mono font-bold self-start sm:self-center"
          >
            Gym Code: {gym.gym_code} <Copy size={13} />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Gym Name</label>
            <input
              type="text"
              required
              value={gymName}
              onChange={(e) => setGymName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Owner Name</label>
            <input
              type="text"
              required
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Owner Phone (+91)</label>
            <input
              type="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
        </div>

        {/* Plan Prices */}
        <div className="pt-4 border-t border-white/8">
          <h3 className="text-sm font-bold text-white mb-3">Membership Plan Prices (₹)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {MEMBERSHIP_PLANS.map((p) => (
              <div key={p}>
                <label className="block text-[11px] font-semibold text-zinc-400 mb-1">{p}</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-zinc-500">₹</span>
                  <input
                    type="number"
                    min={0}
                    value={prices[p]}
                    onChange={(e) => setPrices((prev) => ({ ...prev, [p]: Number(e.target.value) || 0 }))}
                    className="w-full pl-7 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm font-bold text-[#C6FF00]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm lime-glow disabled:opacity-60"
        >
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Save Settings
        </button>
      </form>

      {/* Demo Data Box */}
      <div className="glass-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles size={17} className="text-[#C6FF00]" /> Demo Data Controls
            </h3>
            <p className="text-xs text-zinc-400 mt-1">
              Load 15 realistic Indian demo members, 2 trainers, 6 months of payments, and check-ins to preview your full dashboard. Clearing deletes only demo rows.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loadingDemo}
              onClick={handleLoadDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-xs font-extrabold disabled:opacity-60"
            >
              {loadingDemo ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              Load Demo Data
            </button>
            <button
              type="button"
              disabled={clearingDemo}
              onClick={handleClearDemo}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-bold disabled:opacity-60"
            >
              {clearingDemo ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Clear Demo Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
