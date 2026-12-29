import React, { useMemo } from 'react';
import {
  LogOut,
  MessageCircle,
  Dumbbell,
  Calendar,
  Phone,
  Receipt,
  UserCheck,
  CheckCircle2,
  MapPin,
  CreditCard,
  Clock,
} from 'lucide-react';
import type { MemberPortalData, WorkoutSchedule } from '../types';
import { BrandLogo, MemberAvatar, StatusBadge } from './ui/Common';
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
  const member = data.member!;
  const gym = data.gym!;
  const trainer = data.trainer;
  const workoutPlan = data.workout_plan;
  const payments = data.payments || [];
  const attendance = data.attendance || [];

  const daysLeft = getDaysRemaining(member.expiry_date);
  const status = getMemberStatus(member.expiry_date);
  const isExpired = daysLeft < 0;

  // Ring progress
  const totalRef = member.plan.includes('12') ? 365 : member.plan.includes('6') ? 180 : member.plan.includes('3') ? 90 : 30;
  const progress = isExpired ? 0 : Math.min(1, Math.max(0.05, daysLeft / totalRef));
  const radius = 54;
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
  const renewMsg = `Hi ${gym.owner_name}, I'm ${member.name} (${formatIndianPhone(member.phone)}). I'd like to renew my ${member.plan} membership at ${gym.gym_name}. Fee: ${formatINR(member.fee)}. Please share payment details! 💪`;

  return (
    <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern text-white pb-12">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 border-b border-white/8 bg-[#0A0A0A]/90 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#C6FF00]/12 border border-[#C6FF00]/25 text-[#C6FF00] text-[10px] font-black uppercase tracking-wider">
              Member Pass
            </span>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-red-500/15 hover:text-red-400 text-xs font-bold text-zinc-200 transition-colors"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* 1. PROFILE & MEMBERSHIP HERO (All Key Details) */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 relative overflow-hidden">
          <div className="absolute -top-24 right-0 w-72 h-52 bg-[#C6FF00]/12 blur-3xl pointer-events-none" />
          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Left: Member Identity & Plan Details */}
            <div className="lg:col-span-8 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <MemberAvatar name={member.name} url={member.photo_url} size="xl" />
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <StatusBadge status={status} />
                    <span className="text-[11px] font-mono text-[#C6FF00] bg-[#C6FF00]/10 border border-[#C6FF00]/25 px-2 py-0.5 rounded-lg">
                      {gym.gym_code}
                    </span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-black text-white">{member.name}</h1>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
                    {formatIndianPhone(member.phone)} • {member.gender}, {member.age} yrs
                  </p>
                  <p className="text-xs text-zinc-300 mt-1 flex items-center gap-1.5">
                    <MapPin size={12} className="text-[#C6FF00]" />
                    <span className="font-semibold text-white">{gym.gym_name}</span>
                    {gym.city ? ` • ${gym.city}` : ''}
                  </p>
                </div>
              </div>

              {/* 4-Card Membership Summary Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-black/45 border border-white/8">
                  <p className="text-[10px] uppercase font-bold text-zinc-500">Current Plan</p>
                  <p className="text-sm font-black text-white mt-0.5">{member.plan}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-black/45 border border-white/8">
                  <p className="text-[10px] uppercase font-bold text-zinc-500">Plan Fee</p>
                  <p className="text-sm font-black text-[#C6FF00] mt-0.5">{formatINR(member.fee)}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-black/45 border border-white/8">
                  <p className="text-[10px] uppercase font-bold text-zinc-500">Start Date</p>
                  <p className="text-sm font-bold text-white mt-0.5">{formatDateDDMMYYYY(member.start_date)}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-black/45 border border-white/8">
                  <p className="text-[10px] uppercase font-bold text-zinc-500">Expiry Date</p>
                  <p className={`text-sm font-bold mt-0.5 ${isExpired ? 'text-red-400' : 'text-white'}`}>
                    {formatDateDDMMYYYY(member.expiry_date)}
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Days Left Circular Ring + Renew CTA */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center lg:border-l lg:border-white/8 lg:pl-6">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 128 128">
                  <circle cx="64" cy="64" r={radius} stroke="rgba(255,255,255,0.08)" strokeWidth="10" fill="none" />
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    stroke={isExpired ? '#ef4444' : '#C6FF00'}
                    strokeWidth="10"
                    fill="none"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className={`text-4xl font-black leading-none ${isExpired ? 'text-red-400' : 'text-[#C6FF00]'}`}>
                    {isExpired ? Math.abs(daysLeft) : daysLeft}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-300 mt-1">
                    {isExpired ? 'Days Overdue' : 'Days Left'}
                  </span>
                </div>
              </div>

              <a
                href={buildWhatsAppUrl(gym.phone, renewMsg)}
                target="_blank"
                rel="noreferrer"
                className="mt-4 w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-[#25D366] hover:bg-[#22c35e] text-[#0A0A0A] font-extrabold text-xs sm:text-sm transition-colors"
              >
                <MessageCircle size={16} /> Renew on WhatsApp
              </a>
            </div>
          </div>
        </div>

        {/* 2. TWO-COLUMN DETAILS GRID: Trainer + Gym Contact | Monthly Attendance */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column */}
          <div className="lg:col-span-5 space-y-5">
            {/* Assigned Trainer */}
            <div className="glass-card rounded-3xl p-5">
              <h2 className="text-sm font-bold text-white flex items-center gap-2 mb-4">
                <UserCheck size={16} className="text-[#C6FF00]" /> Assigned Trainer
              </h2>
              {trainer ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3.5">
                    <MemberAvatar name={trainer.name} size="lg" />
                    <div>
                      <p className="text-base font-bold text-white">{trainer.name}</p>
                      <p className="text-xs font-semibold text-[#C6FF00]">{trainer.speciality || 'Personal Fitness Coach'}</p>
                      <p className="text-xs text-zinc-400 mt-0.5">{formatIndianPhone(trainer.phone)}</p>
                    </div>
                  </div>
                  {trainer.phone && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <a
                        href={`tel:+91${trainer.phone.replace(/\D/g, '').slice(-10)}`}
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-bold text-white"
                      >
                        <Phone size={13} className="text-[#C6FF00]" /> Call Coach
                      </a>
                      <a
                        href={buildWhatsAppUrl(trainer.phone, `Hi ${trainer.name}, I'm ${member.name} from ${gym.gym_name}.`)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/30 text-[#25D366] text-xs font-bold"
                      >
                        <MessageCircle size={13} /> WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-zinc-500">No personal trainer assigned yet. Ask your gym desk to assign one.</p>
              )}
            </div>

            {/* Quick Payment Stats */}
            <div className="glass-card rounded-3xl p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <CreditCard size={12} className="text-[#C6FF00]" /> Total Paid So Far
                </p>
                <p className="text-2xl font-black text-white mt-1">{formatINR(totalPaid)}</p>
                <p className="text-xs text-zinc-400 mt-0.5">{payments.length} receipt{payments.length === 1 ? '' : 's'} recorded</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Gym Owner</p>
                <p className="text-xs font-bold text-white mt-1">{gym.owner_name}</p>
                <a href={`tel:+91${gym.phone.replace(/\D/g, '').slice(-10)}`} className="text-xs text-[#C6FF00] font-semibold hover:underline">
                  {formatIndianPhone(gym.phone)}
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Attendance Calendar */}
          <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Calendar size={16} className="text-[#C6FF00]" /> Attendance — {calendar.monthLabel}
              </h2>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] text-xs font-bold">
                <CheckCircle2 size={13} /> {calendar.checkedDays.size} days present
              </span>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-bold text-zinc-500 mb-2">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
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
              <div className="mt-4 pt-4 border-t border-white/8">
                <p className="text-[10px] uppercase font-bold tracking-wider text-zinc-500 mb-2 flex items-center gap-1">
                  <Clock size={11} /> Latest Check-ins
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {attendance.slice(0, 6).map((a) => (
                    <span key={a.id} className="px-2.5 py-1 rounded-lg bg-black/45 border border-white/8 text-[11px] text-zinc-300">
                      {formatDateDDMMYYYY(a.checked_in_at)} • {formatTime12h(a.checked_in_at)}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 3. FULL 6-DAY WEEKLY WORKOUT PLAN */}
        <div className="glass-card rounded-3xl p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Dumbbell size={17} className="text-[#C6FF00]" />
                Weekly Workout Plan {workoutPlan ? `— ${workoutPlan.name}` : ''}
              </h2>
              {workoutPlan?.description && (
                <p className="text-xs text-zinc-400 mt-0.5">{workoutPlan.description}</p>
              )}
            </div>
            <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] self-start">
              Today: {isSunday ? 'Sunday (Rest Day)' : todayKey}
            </span>
          </div>

          {workoutPlan ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {WEEK_DAYS.map((day) => {
                const isToday = !isSunday && day === todayKey;
                return (
                  <div
                    key={day}
                    className={`p-4 rounded-2xl border transition-all ${
                      isToday
                        ? 'bg-[#C6FF00]/10 border-[#C6FF00]/50 shadow-[0_0_24px_-10px_rgba(198,255,0,0.45)]'
                        : 'bg-black/40 border-white/8'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className={`text-[11px] font-black uppercase tracking-wider ${isToday ? 'text-[#C6FF00]' : 'text-zinc-400'}`}>
                        {day}
                      </span>
                      {isToday && (
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#C6FF00] text-[#0A0A0A]">
                          Today
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-100 leading-relaxed">
                      {workoutPlan.schedule?.[day] || 'Rest / Active Recovery'}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-zinc-500">Ask your gym owner to assign a workout plan to your profile.</p>
          )}
        </div>

        {/* 4. COMPLETE PAYMENT HISTORY */}
        <div className="glass-card rounded-3xl overflow-hidden">
          <div className="p-5 border-b border-white/8 flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Receipt size={17} className="text-[#C6FF00]" /> Complete Payment History
            </h2>
            <span className="text-xs font-bold text-zinc-400">{payments.length} transactions</span>
          </div>

          {payments.length === 0 ? (
            <p className="text-xs text-zinc-500 p-8 text-center">No payments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 bg-white/[0.02] text-[11px] uppercase tracking-wider text-zinc-400">
                    <th className="py-3 px-5 font-semibold">Receipt No</th>
                    <th className="py-3 px-4 font-semibold">Plan</th>
                    <th className="py-3 px-4 font-semibold">Mode</th>
                    <th className="py-3 px-4 font-semibold">Paid On</th>
                    <th className="py-3 px-4 font-semibold">Valid Till</th>
                    <th className="py-3 px-5 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {payments.map((p) => (
                    <tr key={p.id} className="hover:bg-white/[0.025]">
                      <td className="py-3.5 px-5 font-mono text-zinc-300">{p.receipt_no}</td>
                      <td className="py-3.5 px-4 font-bold text-white">{p.plan}</td>
                      <td className="py-3.5 px-4 text-zinc-300">{p.mode}</td>
                      <td className="py-3.5 px-4 text-zinc-400">{formatDateDDMMYYYY(p.paid_at)}</td>
                      <td className="py-3.5 px-4 text-zinc-300">{formatDateDDMMYYYY(p.valid_till)}</td>
                      <td className="py-3.5 px-5 text-right font-black text-[#C6FF00] text-sm">
                        {formatINR(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
