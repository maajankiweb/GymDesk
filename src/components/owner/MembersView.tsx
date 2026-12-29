import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Upload,
  Loader2,
  Trash2,
  Pencil,
  Phone,
  Calendar,
  Dumbbell,
  UserCheck,
  Receipt,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react';
import { supabase } from '../../config/supabase';
import {
  MEMBERSHIP_PLANS,
  type Attendance,
  type Gym,
  type Member,
  type Payment,
  type PaymentMode,
  type Trainer,
  type WorkoutPlan,
} from '../../types';
import { MemberAvatar, Modal, StatusBadge } from '../ui/Common';
import { useToast } from '../ui/Toast';
import {
  buildWhatsAppUrl,
  calculateExpiryDate,
  formatDateDDMMYYYY,
  formatIndianPhone,
  formatINR,
  formatTime12h,
  generateReceiptNo,
  getDaysRemaining,
  getMemberStatus,
  getPlanPrice,
  toISODateLocal,
} from '../../utils/format';
import { uploadGymMedia } from '../../utils/storage';

interface MembersViewProps {
  gym: Gym;
  members: Member[];
  trainers: Trainer[];
  workoutPlans: WorkoutPlan[];
  payments: Payment[];
  attendance: Attendance[];
  onRefresh: () => Promise<void>;
  onShowReceipt: (member: Member, payment: Payment) => void;
}

type FilterKey = 'all' | 'active' | 'due_soon' | 'expired';

export function MembersView({
  gym,
  members,
  trainers,
  workoutPlans,
  payments,
  attendance,
  onRefresh,
  onShowReceipt,
}: MembersViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [profileMember, setProfileMember] = useState<Member | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Form fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [age, setAge] = useState('25');
  const [plan, setPlan] = useState<string>('1 Month');
  const [fee, setFee] = useState<string>(String(getPlanPrice('1 Month', gym.plan_prices)));
  const [startDate, setStartDate] = useState<string>(toISODateLocal());
  const [feePaidNow, setFeePaidNow] = useState<boolean>(true);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('UPI');
  const [trainerId, setTrainerId] = useState<string>('');
  const [workoutPlanId, setWorkoutPlanId] = useState<string>('');
  const [photoUrl, setPhotoUrl] = useState<string>('');

  const { showToast } = useToast();

  const trainerMap = useMemo(() => new Map(trainers.map((t) => [t.id, t])), [trainers]);
  const workoutMap = useMemo(() => new Map(workoutPlans.map((w) => [w.id, w])), [workoutPlans]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      const status = getMemberStatus(m.expiry_date);
      if (filter !== 'all' && status !== filter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.plan.toLowerCase().includes(q)
      );
    });
  }, [members, search, filter]);

  const expiryPreview = calculateExpiryDate(startDate, plan);

  const openAddModal = () => {
    setEditingMember(null);
    setName('');
    setPhone('');
    setGender('Male');
    setAge('24');
    setPlan('1 Month');
    setFee(String(getPlanPrice('1 Month', gym.plan_prices)));
    setStartDate(toISODateLocal());
    setFeePaidNow(true);
    setPaymentMode('UPI');
    setTrainerId('');
    setWorkoutPlanId(workoutPlans[0]?.id || '');
    setPhotoUrl('');
    setFormOpen(true);
  };

  const openEditModal = (m: Member) => {
    setEditingMember(m);
    setName(m.name);
    setPhone(m.phone);
    setGender(m.gender);
    setAge(String(m.age));
    setPlan(m.plan);
    setFee(String(m.fee));
    setStartDate(m.start_date);
    setFeePaidNow(false);
    setPaymentMode('UPI');
    setTrainerId(m.trainer_id || '');
    setWorkoutPlanId(m.workout_plan_id || '');
    setPhotoUrl(m.photo_url || '');
    setFormOpen(true);
  };

  const handlePlanChange = (nextPlan: string) => {
    setPlan(nextPlan);
    setFee(String(getPlanPrice(nextPlan, gym.plan_prices)));
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Photo must be under 5 MB.', 'error');
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await uploadGymMedia(file, 'members', gym.id);
      setPhotoUrl(url);
      showToast('Photo uploaded!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Photo upload failed.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length < 10) {
      showToast('Please enter a valid 10-digit Indian phone number.', 'error');
      return;
    }

    setSaving(true);
    try {
      const expiryDate = calculateExpiryDate(startDate, plan);
      const payload = {
        gym_id: gym.id,
        name: name.trim(),
        phone: cleanPhone,
        gender,
        age: Math.max(10, Math.min(100, Number(age) || 25)),
        plan,
        fee: Number(fee) || getPlanPrice(plan, gym.plan_prices),
        start_date: startDate,
        expiry_date: expiryDate,
        trainer_id: trainerId || null,
        workout_plan_id: workoutPlanId || null,
        photo_url: photoUrl || null,
      };

      if (editingMember) {
        const { error } = await supabase.from('members').update(payload).eq('id', editingMember.id);
        if (error) throw error;
        showToast('Member updated successfully!', 'success');
        setFormOpen(false);
        setProfileMember(null);
        await onRefresh();
      } else {
        const { data: created, error } = await supabase.from('members').insert(payload).select('*').single();
        if (error || !created) throw error || new Error('Failed to add member.');

        let createdPayment: Payment | null = null;
        if (feePaidNow) {
          const { data: payRow, error: payError } = await supabase
            .from('payments')
            .insert({
              gym_id: gym.id,
              member_id: created.id,
              receipt_no: generateReceiptNo(),
              plan,
              amount: payload.fee,
              mode: paymentMode,
              paid_at: new Date().toISOString(),
              valid_till: expiryDate,
            })
            .select('*')
            .single();

          if (payError) throw payError;
          createdPayment = payRow as Payment;
        }

        showToast(`${name.trim()} added to ${gym.gym_name}!`, 'success');
        setFormOpen(false);
        await onRefresh();

        if (createdPayment) {
          onShowReceipt(created as Member, createdPayment);
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save member.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: Member) => {
    if (!window.confirm(`Delete ${m.name}? This will also remove their payment and attendance history.`)) return;
    try {
      const { error } = await supabase.from('members').delete().eq('id', m.id);
      if (error) throw error;
      showToast(`${m.name} deleted.`, 'info');
      setProfileMember(null);
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete member.', 'error');
    }
  };

  const profilePayments = useMemo(
    () => (profileMember ? payments.filter((p) => p.member_id === profileMember.id) : []),
    [profileMember, payments]
  );

  const profileAttendance = useMemo(
    () => (profileMember ? attendance.filter((a) => a.member_id === profileMember.id).slice(0, 20) : []),
    [profileMember, attendance]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Members</h1>
          <p className="text-xs text-zinc-400">{members.length} total members at {gym.gym_name}</p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm transition-all lime-glow"
        >
          <Plus size={17} strokeWidth={2.8} /> Add Member
        </button>
      </div>

      {/* Search + Filter Pills */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone or plan..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#121212] border border-white/10 focus:border-[#C6FF00] focus:outline-none text-sm text-white placeholder:text-zinc-500"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {([
            { id: 'all', label: 'All' },
            { id: 'active', label: 'Active' },
            { id: 'due_soon', label: 'Due Soon' },
            { id: 'expired', label: 'Expired' },
          ] as Array<{ id: FilterKey; label: string }>).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all border ${
                filter === f.id
                  ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                  : 'bg-[#121212] text-zinc-400 border-white/10 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Member List */}
      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <p className="text-zinc-400 font-semibold text-sm">No members found.</p>
          <p className="text-zinc-500 text-xs mt-1">Add your first member or load demo data from Settings.</p>
          <button
            type="button"
            onClick={openAddModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C6FF00] text-[#0A0A0A] text-xs font-extrabold"
          >
            <Plus size={14} /> Add Member
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block glass-card rounded-3xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-400">
                    <th className="py-3.5 px-5 font-semibold">Member</th>
                    <th className="py-3.5 px-4 font-semibold">Phone</th>
                    <th className="py-3.5 px-4 font-semibold">Plan</th>
                    <th className="py-3.5 px-4 font-semibold">Expiry</th>
                    <th className="py-3.5 px-4 font-semibold">Trainer</th>
                    <th className="py-3.5 px-4 font-semibold">Status</th>
                    <th className="py-3.5 px-5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6">
                  {filtered.map((m) => {
                    const status = getMemberStatus(m.expiry_date);
                    const days = getDaysRemaining(m.expiry_date);
                    return (
                      <tr
                        key={m.id}
                        onClick={() => setProfileMember(m)}
                        className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                      >
                        <td className="py-3 px-5">
                          <div className="flex items-center gap-3">
                            <MemberAvatar name={m.name} url={m.photo_url} size="md" />
                            <div>
                              <p className="text-sm font-bold text-white">{m.name}</p>
                              <p className="text-[11px] text-zinc-500">{m.gender}, {m.age} yrs</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-zinc-300 font-mono">{formatIndianPhone(m.phone)}</td>
                        <td className="py-3 px-4">
                          <p className="text-xs font-semibold text-white">{m.plan}</p>
                          <p className="text-[11px] text-zinc-400">{formatINR(m.fee)}</p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-xs font-semibold text-zinc-200">{formatDateDDMMYYYY(m.expiry_date)}</p>
                          <p className={`text-[10px] ${days < 0 ? 'text-red-400' : days <= 3 ? 'text-amber-300' : 'text-zinc-500'}`}>
                            {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? 'Due today' : `${days}d left`}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-xs text-zinc-400">
                          {m.trainer_id ? trainerMap.get(m.trainer_id)?.name || '—' : '—'}
                        </td>
                        <td className="py-3 px-4"><StatusBadge status={status} /></td>
                        <td className="py-3 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(m)}
                              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/12 text-zinc-300 flex items-center justify-center"
                              title="Edit"
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(m)}
                              className="w-8 h-8 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 flex items-center justify-center"
                              title="Delete"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((m) => {
              const status = getMemberStatus(m.expiry_date);
              const days = getDaysRemaining(m.expiry_date);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setProfileMember(m)}
                  className="glass-card rounded-2xl p-4 flex items-center gap-3.5 text-left"
                >
                  <MemberAvatar name={m.name} url={m.photo_url} size="lg" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-white truncate">{m.name}</p>
                      <StatusBadge status={status} />
                    </div>
                    <p className="text-xs text-zinc-400 mt-0.5">{formatIndianPhone(m.phone)}</p>
                    <div className="flex items-center justify-between mt-2 text-[11px]">
                      <span className="text-zinc-300 font-semibold">{m.plan} • {formatINR(m.fee)}</span>
                      <span className={days < 0 ? 'text-red-400 font-bold' : days <= 3 ? 'text-amber-300 font-bold' : 'text-zinc-400'}>
                        {days < 0 ? `${Math.abs(days)}d overdue` : `Exp ${formatDateDDMMYYYY(m.expiry_date)}`}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* Add / Edit Member Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingMember ? `Edit ${editingMember.name}` : 'Add New Member'}
        subtitle="Expiry date calculates automatically based on the selected plan."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {/* Photo Upload */}
          <div className="flex items-center gap-4">
            <MemberAvatar name={name || 'New'} url={photoUrl} size="lg" />
            <div>
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-xs font-bold text-white cursor-pointer transition-colors">
                {uploadingPhoto ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} className="text-[#C6FF00]" />}
                {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" disabled={uploadingPhoto} />
              </label>
              <p className="text-[10px] text-zinc-500 mt-1">JPG/PNG up to 5MB (stored in Supabase Storage)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Full Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Arjun Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Phone (+91) *</label>
              <input
                type="tel"
                required
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="9876543210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Age</label>
              <input
                type="number"
                min={10}
                max={100}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Plan</label>
              <select
                value={plan}
                onChange={(e) => handlePlanChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              >
                {MEMBERSHIP_PLANS.map((p) => (
                  <option key={p} value={p}>
                    {p} — {formatINR(getPlanPrice(p, gym.plan_prices))}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Fee (₹)</label>
              <input
                type="number"
                min={0}
                value={fee}
                onChange={(e) => setFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              />
            </div>
            <div className="rounded-xl bg-[#C6FF00]/10 border border-[#C6FF00]/25 px-3.5 py-2 flex flex-col justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Auto Expiry Date</span>
              <span className="text-sm font-black text-[#C6FF00]">{formatDateDDMMYYYY(expiryPreview)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Trainer</label>
              <select
                value={trainerId}
                onChange={(e) => setTrainerId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              >
                <option value="">No Trainer</option>
                {trainers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">Workout Plan</label>
              <select
                value={workoutPlanId}
                onChange={(e) => setWorkoutPlanId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
              >
                <option value="">No Plan</option>
                {workoutPlans.map((wp) => (
                  <option key={wp.id} value={wp.id}>{wp.name}</option>
                ))}
              </select>
            </div>
          </div>

          {!editingMember && (
            <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <label className="flex items-center justify-between cursor-pointer">
                <span className="text-xs font-bold text-white">Fee paid right now?</span>
                <input
                  type="checkbox"
                  checked={feePaidNow}
                  onChange={(e) => setFeePaidNow(e.target.checked)}
                  className="w-4 h-4 accent-[#C6FF00]"
                />
              </label>
              {feePaidNow && (
                <div className="grid grid-cols-3 gap-2">
                  {(['UPI', 'Cash', 'Card'] as PaymentMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setPaymentMode(mode)}
                      className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                        paymentMode === mode
                          ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                          : 'bg-black/40 text-zinc-400 border-white/10'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={saving || uploadingPhoto}
            className="w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {editingMember ? 'Save Changes' : feePaidNow ? 'Add Member & Generate Receipt' : 'Add Member'}
          </button>
        </form>
      </Modal>

      {/* Member Profile Modal */}
      <Modal
        open={Boolean(profileMember)}
        onClose={() => setProfileMember(null)}
        title="Member Profile"
        maxWidth="max-w-xl"
      >
        {profileMember && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/8">
              <div className="flex items-center gap-4">
                <MemberAvatar name={profileMember.name} url={profileMember.photo_url} size="xl" />
                <div>
                  <h4 className="text-xl font-black text-white">{profileMember.name}</h4>
                  <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                    <Phone size={12} /> {formatIndianPhone(profileMember.phone)}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <StatusBadge status={getMemberStatus(profileMember.expiry_date)} />
                    <span className="text-xs text-zinc-400">{profileMember.gender}, {profileMember.age} yrs</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={buildWhatsAppUrl(
                    profileMember.phone,
                    `Hi ${profileMember.name}, greetings from ${gym.gym_name}! Your ${profileMember.plan} plan is valid till ${formatDateDDMMYYYY(profileMember.expiry_date)}. 💪`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 rounded-xl bg-[#25D366]/15 border border-[#25D366]/35 text-[#25D366]"
                  title="WhatsApp"
                >
                  <MessageCircle size={17} />
                </a>
                <button
                  type="button"
                  onClick={() => { const m = profileMember; setProfileMember(null); openEditModal(m); }}
                  className="p-2.5 rounded-xl bg-white/8 border border-white/12 text-white"
                  title="Edit"
                >
                  <Pencil size={17} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(profileMember)}
                  className="p-2.5 rounded-xl bg-red-500/12 border border-red-500/30 text-red-400"
                  title="Delete"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/8">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Plan</p>
                <p className="text-xs font-bold text-white mt-0.5">{profileMember.plan}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/8">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Fee</p>
                <p className="text-xs font-bold text-[#C6FF00] mt-0.5">{formatINR(profileMember.fee)}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/8">
                <p className="text-[10px] text-zinc-500 uppercase font-bold flex items-center gap-1"><Calendar size={10} /> Joined</p>
                <p className="text-xs font-bold text-white mt-0.5">{formatDateDDMMYYYY(profileMember.start_date)}</p>
              </div>
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/8">
                <p className="text-[10px] text-zinc-500 uppercase font-bold">Expiry</p>
                <p className="text-xs font-bold text-white mt-0.5">{formatDateDDMMYYYY(profileMember.expiry_date)}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-black/40 border border-white/8 flex items-center gap-2.5">
                <UserCheck size={16} className="text-[#C6FF00]" />
                <div>
                  <p className="text-zinc-500 text-[10px]">Assigned Trainer</p>
                  <p className="font-bold text-white">{profileMember.trainer_id ? trainerMap.get(profileMember.trainer_id)?.name || '—' : 'Not assigned'}</p>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-black/40 border border-white/8 flex items-center gap-2.5">
                <Dumbbell size={16} className="text-[#C6FF00]" />
                <div>
                  <p className="text-zinc-500 text-[10px]">Workout Plan</p>
                  <p className="font-bold text-white">{profileMember.workout_plan_id ? workoutMap.get(profileMember.workout_plan_id)?.name || '—' : 'Not assigned'}</p>
                </div>
              </div>
            </div>

            {/* Payment History */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
                <Receipt size={13} className="text-[#C6FF00]" /> Payment History ({profilePayments.length})
              </h5>
              {profilePayments.length === 0 ? (
                <p className="text-xs text-zinc-500 py-3">No payments recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {profilePayments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/6 text-xs">
                      <div>
                        <p className="font-bold text-white">{p.plan} • {p.mode}</p>
                        <p className="text-[10px] text-zinc-400">{formatDateDDMMYYYY(p.paid_at)} • {p.receipt_no}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-black text-[#C6FF00]">{formatINR(p.amount)}</span>
                        <button
                          type="button"
                          onClick={() => onShowReceipt(profileMember, p)}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg bg-white/8 hover:bg-white/15 text-white"
                        >
                          Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Attendance History */}
            <div>
              <h5 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-2 flex items-center gap-1.5">
                <CheckCircle2 size={13} className="text-[#C6FF00]" /> Recent Attendance ({profileAttendance.length})
              </h5>
              {profileAttendance.length === 0 ? (
                <p className="text-xs text-zinc-500 py-2">No check-ins recorded yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profileAttendance.map((a) => (
                    <span key={a.id} className="px-2.5 py-1 rounded-lg bg-[#C6FF00]/10 border border-[#C6FF00]/20 text-[11px] text-[#C6FF00]">
                      {formatDateDDMMYYYY(a.checked_in_at)} {formatTime12h(a.checked_in_at)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
