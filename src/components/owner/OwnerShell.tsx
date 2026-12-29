import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  Users,
  IndianRupee,
  ScanLine,
  UserCheck,
  Dumbbell,
  BarChart3,
  CreditCard,
  QrCode,
  Settings,
  LogOut,
  Loader2,
  Menu,
  X,
} from 'lucide-react';
import { supabase } from '../../config/supabase';
import { useAuth } from '../../context/AuthContext';
import type { Attendance, Gym, Member, OwnerRoute, Payment, Trainer, WorkoutPlan } from '../../types';
import { BrandLogo } from '../ui/Common';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { DashboardView } from './DashboardView';
import { MembersView } from './MembersView';
import { FeesView } from './FeesView';
import { CheckInDesk } from './CheckInDesk';
import { TrainersView } from './TrainersView';
import { WorkoutsView } from './WorkoutsView';
import { PaymentSystemView } from './PaymentSystemView';
import { ReportsView } from './ReportsView';
import { SubscriptionView } from './SubscriptionView';
import { SettingsView } from './SettingsView';
import { ReceiptModal } from './ReceiptModal';
import { useToast } from '../ui/Toast';

const NAV_ITEMS: Array<{ id: OwnerRoute; label: string; icon: React.ComponentType<{ size?: number; className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'fees', label: 'Fees', icon: IndianRupee },
  { id: 'checkin', label: 'Check-in Desk', icon: ScanLine },
  { id: 'trainers', label: 'Trainers', icon: UserCheck },
  { id: 'workouts', label: 'Workout Plans', icon: Dumbbell },
  { id: 'payment_system', label: 'Payment System', icon: QrCode },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'subscription', label: 'Subscription', icon: CreditCard },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function OwnerShell({ gym }: { gym: Gym }) {
  const [route, setRoute] = useState<OwnerRoute>('dashboard');
  const [members, setMembers] = useState<Member[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [workoutPlans, setWorkoutPlans] = useState<WorkoutPlan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  const [receiptState, setReceiptState] = useState<{ open: boolean; member: Member | null; payment: Payment | null }>({
    open: false,
    member: null,
    payment: null,
  });

  const { signOut, refreshGym } = useAuth();
  const { showToast } = useToast();

  const fetchAll = useCallback(async () => {
    try {
      const [mRes, tRes, wpRes, pRes, aRes] = await Promise.all([
        supabase.from('members').select('*').eq('gym_id', gym.id).order('created_at', { ascending: false }),
        supabase.from('trainers').select('*').eq('gym_id', gym.id).order('created_at', { ascending: true }),
        supabase.from('workout_plans').select('*').eq('gym_id', gym.id).order('created_at', { ascending: true }),
        supabase.from('payments').select('*').eq('gym_id', gym.id).order('paid_at', { ascending: false }),
        supabase.from('attendance').select('*').eq('gym_id', gym.id).order('checked_in_at', { ascending: false }).limit(200),
      ]);

      if (mRes.error) throw mRes.error;
      if (tRes.error) throw tRes.error;
      if (wpRes.error) throw wpRes.error;
      if (pRes.error) throw pRes.error;
      if (aRes.error) throw aRes.error;

      setMembers((mRes.data || []) as Member[]);
      setTrainers((tRes.data || []) as Trainer[]);
      setWorkoutPlans((wpRes.data || []) as WorkoutPlan[]);
      setPayments((pRes.data || []) as Payment[]);
      setAttendance((aRes.data || []) as Attendance[]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load gym data.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [gym.id, showToast]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleShowReceipt = (member: Member, payment: Payment) => {
    setReceiptState({ open: true, member, payment });
  };

  if (route === 'checkin') {
    return (
      <CheckInDesk
        gym={gym}
        members={members}
        onRefresh={fetchAll}
        onExit={() => setRoute('dashboard')}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-white/8 bg-[#0D0D0D] z-30 no-print">
        <div className="p-5 border-b border-white/8">
          <BrandLogo size="md" showTag />
        </div>

        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = route === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#C6FF00] text-[#0A0A0A] font-extrabold shadow-[0_0_24px_-8px_rgba(198,255,0,0.6)]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.05]'
                }`}
              >
                <item.icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/8 space-y-2.5">
          <PWAInstallButton />
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/6">
            <p className="text-xs font-bold text-white truncate">{gym.owner_name}</p>
            <p className="text-[11px] text-zinc-400 truncate">{gym.email}</p>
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
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between border-b border-white/8 bg-[#0A0A0A]/90 backdrop-blur-xl no-print">
          <BrandLogo size="sm" />
          <div className="flex items-center gap-2">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setMoreMenuOpen((v) => !v)}
              className="w-9 h-9 rounded-xl bg-white/8 text-white flex items-center justify-center"
              aria-label="Open menu"
            >
              {moreMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </header>

        {/* Mobile More Drawer */}
        {moreMenuOpen && (
          <div className="lg:hidden fixed inset-0 top-14 z-40 bg-[#0A0A0A]/98 backdrop-blur-xl p-5 flex flex-col justify-between no-print">
            <div className="grid grid-cols-2 gap-3">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setRoute(item.id); setMoreMenuOpen(false); }}
                  className={`flex items-center gap-2.5 p-3.5 rounded-2xl text-sm font-bold border ${
                    route === item.id
                      ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00]'
                      : 'bg-white/[0.04] text-zinc-200 border-white/8'
                  }`}
                >
                  <item.icon size={18} />
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={signOut}
              className="w-full py-3.5 rounded-2xl bg-red-500/15 border border-red-500/30 text-red-400 font-bold text-sm flex items-center justify-center gap-2"
            >
              <LogOut size={16} /> Sign Out ({gym.owner_name})
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {loadingData ? (
            <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3">
              <Loader2 size={32} className="animate-spin text-[#C6FF00]" />
              <p className="text-xs text-zinc-400 font-medium">Loading {gym.gym_name}...</p>
            </div>
          ) : (
            <>
              {route === 'dashboard' && (
                <DashboardView
                  gym={gym}
                  members={members}
                  payments={payments}
                  attendance={attendance}
                  onNavigate={setRoute}
                />
              )}
              {route === 'members' && (
                <MembersView
                  gym={gym}
                  members={members}
                  trainers={trainers}
                  workoutPlans={workoutPlans}
                  payments={payments}
                  attendance={attendance}
                  onRefresh={fetchAll}
                  onShowReceipt={handleShowReceipt}
                />
              )}
              {route === 'fees' && (
                <FeesView
                  gym={gym}
                  members={members}
                  onRefresh={fetchAll}
                  onShowReceipt={handleShowReceipt}
                />
              )}
              {route === 'trainers' && (
                <TrainersView gym={gym} trainers={trainers} members={members} onRefresh={fetchAll} />
              )}
              {route === 'workouts' && (
                <WorkoutsView workoutPlans={workoutPlans} onRefresh={fetchAll} />
              )}
              {route === 'payment_system' && (
                <PaymentSystemView gym={gym} onGymUpdated={refreshGym} />
              )}
              {route === 'reports' && (
                <ReportsView members={members} payments={payments} />
              )}
              {route === 'subscription' && (
                <SubscriptionView gym={gym} />
              )}
              {route === 'settings' && (
                <SettingsView
                  gym={gym}
                  workoutPlans={workoutPlans}
                  onGymUpdated={refreshGym}
                  onRefreshAll={fetchAll}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-[#0E0E0E]/95 backdrop-blur-xl border-t border-white/10 grid grid-cols-5 no-print">
        {[
          { id: 'dashboard' as OwnerRoute, label: 'Home', icon: LayoutDashboard },
          { id: 'members' as OwnerRoute, label: 'Members', icon: Users },
          { id: 'fees' as OwnerRoute, label: 'Fees', icon: IndianRupee },
          { id: 'checkin' as OwnerRoute, label: 'Check-in', icon: ScanLine },
          { id: 'settings' as OwnerRoute, label: 'Settings', icon: Settings },
        ].map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setRoute(item.id)}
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

      {/* Receipt Modal */}
      <ReceiptModal
        open={receiptState.open}
        onClose={() => setReceiptState({ open: false, member: null, payment: null })}
        gym={gym}
        member={receiptState.member}
        payment={receiptState.payment}
      />
    </div>
  );
}
