import React, { useMemo, useState } from 'react';
import {
  LogOut,
  MessageCircle,
  Dumbbell,
  Calendar,
  Phone,
  Receipt,
  UserCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  QrCode,
  Copy,
} from 'lucide-react';
import type { MemberPortalData, WorkoutSchedule } from '../types';
import { BrandLogo, MemberAvatar, StatusBadge } from './ui/Common';
import { useToast } from './ui/Toast';
import {
  buildWhatsAppUrl,
  formatDateDDMMYYYY,
  formatIndianPhone,
  formatINR,
  formatTime12h,
  getDaysRemaining,
  getMemberStatus,
  getTodayWeekday,
} from '../utils/format';

interface MemberPortalViewProps {
  data: MemberPortalData;
  onLogout: () => void;
}

const WEEK_DAYS: Array<keyof WorkoutSchedule> = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function MemberPortalView({ data, onLogout }: MemberPortalViewProps) {
  const [showFullWeek, setShowFullWeek] = useState(false);
  const { showToast } = useToast();

  const member = data.member!;
  const gym = data.gym!;
  const trainer = data.trainer;
  const workoutPlan = data.workout_plan;
  const payments = data.payments || [];
  const attendance = data.attendance || [];

  const daysLeft = getDaysRemaining(member.expiry_date);
  const status = getMemberStatus(member.expiry_date);
  const isExpired = daysLeft < 0;

  // Big circular progress ring
  const totalRef = member.plan.includes('12') ? 365 : member.plan.includes('6') ? 180 : member.plan.includes('3') ? 90 : 30;
  const progress = isExpired ? 0 : Math.min(1, Math.max(0.05, daysLeft / totalRef));
  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const totalPaid = useMemo(
    () => payments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [payments]
  );

  // Build current month attendance calendar
  const calendar = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayWeekday = new Date(year, month, 1).getDay();
    const checkedDays = new Set<number>();

    for (const a of attendance) {
      const d = new Date(a.checked_in_at);
      if (d.getMonth() === month && d.getFullYear() === year) {
        checkedDays.add(d.getDate());
      }
    }

    return {
      monthLabel: now.toLocaleString('en-IN', { month: 'long', year: 'numeric' }),
      daysInMonth,
      firstDayWeekday,
      today: now.getDate(),
      checkedDays,
    };
  }, [attendance]);

  const isSunday = new Date().getDay() === 0;
  const todayKey = getTodayWeekday();
  const todayWorkout = isSunday
    ? 'Rest Day & Active Recovery: Light walking, stretching, and hydration.'
    : workoutPlan?.schedule?.[todayKey] || 'Rest / Active Recovery';

  const renewMsg = `Hi ${gym.owner_name}, I'm ${member.name} (${formatIndianPhone(member.phone)}). I want to renew my ${member.plan} membership at ${gym.gym_name}. Fee: ${formatINR(member.fee)}. Please share payment details! 💪`;

  return (
    <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern text-white pb-12">
      {/* Mobile-first App Top Bar */}
      <header className="sticky top-0 z-30 h-14 px-4 border-b border-white/8 bg-[#0A0A0A]/90 backdrop-blur-xl">
        <div className="max-w-lg mx-auto h-full flex items-center justify-between">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-red-500/15 hover:text-red-400 text-xs font-bold text-zinc-200 transition-colors"
          >
            <LogOut size={13} /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-4">
        {/* 1. Welcome Card: Photo, Gym Name, Plan, Expiry, Big Circular Days Left Ring */}
        <section className="glass-card rounded-3xl p-6 text-center relative overflow-hidden">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-44 bg-[#C6FF00]/16 blur-3xl pointer-events-none" />
          <div className="relative">
            {/* Gym Header */}
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5 text-left min-w-0">
                {gym.logo_url ? (
                  <img src={gym.logo_url} alt={gym.gym_name} className="w-9 h-9 rounded-xl object-cover border border-white/15 shrink-0" />
                ) : (
                  <div className="w-9 h-9 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-black text-base flex items-center justify-center shrink-0">
                    {gym.gym_name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{gym.gym_name}</p>
                  <p className="text-[10px] text-zinc-400 font-mono">Code: {gym.gym_code}</p>
                </div>
              </div>
              <StatusBadge status={status} />
            </div>

            {/* Member Photo & Welcome */}
            <div className="flex flex-col items-center">
              <MemberAvatar name={member.name} url={member.photo_url} size="xl" />
              <h1 className="text-2xl font-black text-white mt-3">Welcome, {member.name}!</h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {formatIndianPhone(member.phone)} • {member.plan} Plan
              </p>
            </div>

            {/* Big Circular Days Left Ring */}
            <div className="relative w-44 h-44 mx-auto my-5 flex items-center justify-center">
              <svg className="w-44 h-44 -rotate-90" viewBox="0 0 156 156">
                <circle
                  cx="78"
                  cy="78"
                  r={radius}
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="12"
                  fill="none"
                />
                <circle
                  cx="78"
                  cy="78"
                  r={radius}
                  stroke={isExpired ? '#ef4444' : '#C6FF00'}
                  strokeWidth="12"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-5xl font-black leading-none tracking-tight ${isExpired ? 'text-red-400' : 'text-[#C6FF00]'}`}>
                  {isExpired ? Math.abs(daysLeft) : daysLeft}
                </span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-300 mt-1.5">
                  {isExpired ? 'Days Overdue' : 'Days Left'}
                </span>
              </div>
            </div>

            {/* Plan & Expiry Strip */}
            <div className="grid grid-cols-3 gap-2 mb-5">
              <div className="p-2.5 rounded-2xl bg-black/45 border border-white/8">
                <p className="text-[10px] uppercase font-bold text-zinc-500">Plan</p>
                <p className="text-xs font-bold text-white mt-0.5 truncate">{member.plan}</p>
              </div>
              <div className="p-2.5 rounded-2xl bg-black/45 border border-white/8">
                <p className="text-[10px] uppercase font-bold text-zinc-500">Fee</p>
                <p className="text-xs font-bold text-[#C6FF00] mt-0.5">{formatINR(member.fee)}</p>
              </div>
              <div className="p-2.5 rounded-2xl bg-black/45 border border-white/8">
                <p className="text-[10px] uppercase font-bold text-zinc-500">Expiry</p>
                <p className={`text-xs font-bold mt-0.5 ${isExpired ? 'text-red-400' : 'text-white'}`}>
                  {formatDateDDMMYYYY(member.expiry_date)}
                </p>
              </div>
            </div>

            {/* Renew on WhatsApp CTA */}
            <a
              href={buildWhatsAppUrl(gym.phone, renewMsg)}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-[#25D366] hover:bg-[#22c35e] text-[#0A0A0A] font-extrabold text-sm transition-colors shadow-[0_8px_28px_-8px_rgba(37,211,102,0.55)]"
            >
              <MessageCircle size={18} /> Renew on WhatsApp
            </a>
          </div>
        </section>

        {/* 2. Today's Workout (with expandable full 6-day split) */}
        <section className="glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Dumbbell size={16} className="text-[#C6FF00]" /> Today's Workout
            </h2>
            <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#C6FF00]/15 text-[#C6FF00]">
              {isSunday ? 'Sunday' : todayKey}
            </span>
          </div>

          {workoutPlan ? (
            <>
              <p className="text-xs font-semibold text-zinc-400 mb-2">{workoutPlan.name} Plan</p>
              <div className="p-4 rounded-2xl bg-[#C6FF00]/10 border border-[#C6FF00]/35 text-sm text-white leading-relaxed font-medium">
                {todayWorkout}
              </div>

              <button
                type="button"
                onClick={() => setShowFullWeek((v) => !v)}
                className="mt-3 w-full flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-bold text-zinc-300 transition-colors"
              >
                {showFullWeek ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {showFullWeek ? 'Hide 6-Day Plan' : 'View Full 6-Day Plan'}
              </button>

              {showFullWeek && (
                <div className="mt-3 space-y-2">
                  {WEEK_DAYS.map((day) => {
                    const isToday = !isSunday && day === todayKey;
                    return (
                      <div
                        key={day}
                        className={`p-3 rounded-xl border text-xs ${
                          isToday
                            ? 'bg-[#C6FF00]/10 border-[#C6FF00]/40'
                            : 'bg-black/40 border-white/6'
                        }`}
                      >
                        <p className={`text-[10px] font-black uppercase tracking-wider ${isToday ? 'text-[#C6FF00]' : 'text-zinc-400'}`}>
                          {day} {isToday ? '• Today' : ''}
                        </p>
                        <p className="text-zinc-200 mt-0.5 leading-snug">
                          {workoutPlan.schedule?.[day] || 'Rest / Active Recovery'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          ) : (
            <p className="text-xs text-zinc-500">Ask your gym owner to assign a workout plan to your profile.</p>
          )}
        </section>

        {/* 3. Assigned Trainer */}
        <section className="glass-card rounded-3xl p-5">
          <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-3">
            <UserCheck size={16} className="text-[#C6FF00]" /> Your Trainer
          </h2>
          {trainer ? (
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <MemberAvatar name={trainer.name} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate">{trainer.name}</p>
                  <p className="text-[11px] font-semibold text-[#C6FF00] truncate">{trainer.speciality || 'Fitness Coach'}</p>
                  <p className="text-[11px] text-zinc-400">{formatIndianPhone(trainer.phone)}</p>
                </div>
              </div>
              {trainer.phone && (
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={`tel:+91${trainer.phone.replace(/\D/g, '').slice(-10)}`}
                    className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/14 flex items-center justify-center text-white"
                    title="Call Trainer"
                  >
                    <Phone size={15} className="text-[#C6FF00]" />
                  </a>
                  <a
                    href={buildWhatsAppUrl(trainer.phone, `Hi ${trainer.name}, I'm ${member.name} from ${gym.gym_name}.`)}
                    target="_blank"
                    rel="noreferrer"
                    className="w-9 h-9 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/35 flex items-center justify-center text-[#25D366]"
                    title="WhatsApp Trainer"
                  >
                    <MessageCircle size={15} />
                  </a>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">No trainer assigned yet.</p>
          )}
        </section>

        {/* 4. Attendance Calendar for This Month */}
        <section className="glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar size={16} className="text-[#C6FF00]" /> {calendar.monthLabel}
            </h2>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] text-xs font-bold">
              <CheckCircle2 size={12} /> {calendar.checkedDays.size} days
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold text-zinc-500 mb-2">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <div key={i}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: calendar.firstDayWeekday }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: calendar.daysInMonth }).map((_, i) => {
              const day = i + 1;
              const checked = calendar.checkedDays.has(day);
              const isToday = day === calendar.today;
              return (
                <div
                  key={day}
                  className={`aspect-square rounded-xl flex items-center justify-center text-xs font-bold border ${
                    checked
                      ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                      : isToday
                      ? 'bg-white/10 text-white border-[#C6FF00]/60'
                      : 'bg-white/[0.025] text-zinc-500 border-white/5'
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>

          {attendance.length > 0 && (
            <div className="mt-4 pt-3 border-t border-white/8">
              <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 mb-2 flex items-center gap-1">
                <Clock size={11} /> Recent Check-ins
              </p>
              <div className="flex flex-wrap gap-1.5">
                {attendance.slice(0, 5).map((a) => (
                  <span key={a.id} className="px-2 py-1 rounded-lg bg-black/45 border border-white/8 text-[10px] text-zinc-300">
                    {formatDateDDMMYYYY(a.checked_in_at)} • {formatTime12h(a.checked_in_at)}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* 5. Payment History */}
        {(gym.upi_id || gym.qr_code_url) && (
          <section className="glass-card rounded-3xl p-5 text-center space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center justify-center gap-2">
              <QrCode size={16} className="text-[#C6FF00]" /> Pay Fee via UPI / QR
            </h2>
            {gym.qr_code_url && (
              <div className="w-44 h-44 mx-auto rounded-2xl bg-white p-2 shadow-xl">
                <img src={gym.qr_code_url} alt={`${gym.gym_name} UPI QR`} className="w-full h-full object-contain" />
              </div>
            )}
            {gym.upi_id && (
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(gym.upi_id || '');
                    showToast('UPI ID copied!', 'success');
                  } catch {
                    showToast(`UPI ID: ${gym.upi_id}`, 'info');
                  }
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C6FF00]/12 border border-[#C6FF00]/30 text-[#C6FF00] font-mono text-xs font-bold"
              >
                {gym.upi_id} <Copy size={13} />
              </button>
            )}
            {gym.payment_note && (
              <p className="text-[11px] text-zinc-400 leading-relaxed">{gym.payment_note}</p>
            )}
          </section>
        )}

        <section className="glass-card rounded-3xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Receipt size={16} className="text-[#C6FF00]" /> Payment History
            </h2>
            <span className="text-[11px] font-bold text-zinc-400">Total: {formatINR(totalPaid)}</span>
          </div>

          {payments.length === 0 ? (
            <p className="text-xs text-zinc-500">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {payments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-black/45 border border-white/8 text-xs">
                  <div className="min-w-0">
                    <p className="font-bold text-white truncate">{p.plan} • {p.mode}</p>
                    <p className="text-[10px] text-zinc-400 mt-0.5">
                      {formatDateDDMMYYYY(p.paid_at)} • Valid till {formatDateDDMMYYYY(p.valid_till)}
                    </p>
                    <p className="text-[10px] font-mono text-zinc-500">{p.receipt_no}</p>
                  </div>
                  <span className="font-black text-[#C6FF00] text-sm shrink-0">{formatINR(p.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Gym Owner Support Strip */}
        <p className="text-center text-[11px] text-zinc-500 pt-1">
          {gym.gym_name} • Owner: {gym.owner_name} ({formatIndianPhone(gym.phone)})
        </p>
      </main>
    </div>
  );
}
