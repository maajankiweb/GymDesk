import React, { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './components/ui/Toast';
import { DatabaseSetupScreen } from './components/DatabaseSetupScreen';
import { LandingPage } from './components/LandingPage';
import { AuthScreen } from './components/AuthScreen';
import { OwnerShell } from './components/owner/OwnerShell';
import { MemberPortalView } from './components/MemberPortalView';
import { SuperAdminPanel } from './components/SuperAdminPanel';
import { supabase } from './config/supabase';
import type { MemberPortalData, PlanTier } from './types';
import { generateGymCode, getSafePlanPrices } from './utils/format';

function GymDeskApp() {
  const { user, gym, isSuperAdmin, loading, dbReady, dbError, checkDatabase, refreshGym, signOut } = useAuth();
  const { showToast } = useToast();

  const isNativeApp = Capacitor.isNativePlatform();

  const checkIsAdminPath = () => {
    const p = window.location.pathname.replace(/\/+$/, '').toLowerCase();
    return p === '/admin';
  };

  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => checkIsAdminPath());
  const [view, setView] = useState<'landing' | 'auth'>(() =>
    isNativeApp || checkIsAdminPath() ? 'auth' : 'landing'
  );
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authTab, setAuthTab] = useState<'owner' | 'member'>('owner');
  const [selectedPlan, setSelectedPlan] = useState<PlanTier>('pro');
  const [checkingDb, setCheckingDb] = useState(false);

  const navigatePath = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    const admin = path.replace(/\/+$/, '').toLowerCase() === '/admin';
    setIsAdminRoute(admin);
    if (admin) {
      setAuthMode('login');
      setAuthTab('owner');
      setView('auth');
    }
  };

  useEffect(() => {
    const onPopState = () => {
      const admin = checkIsAdminPath();
      setIsAdminRoute(admin);
      if (admin) {
        setAuthMode('login');
        setAuthTab('owner');
        setView('auth');
      } else {
        setView('landing');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [memberSession, setMemberSession] = useState<MemberPortalData | null>(() => {
    try {
      const saved = sessionStorage.getItem('gymdesk_member_portal');
      return saved ? (JSON.parse(saved) as MemberPortalData) : null;
    } catch {
      return null;
    }
  });

  // Fallback onboarding form if an authenticated owner somehow has no gym row yet
  const [setupGymName, setSetupGymName] = useState('');
  const [setupOwnerName, setSetupOwnerName] = useState('');
  const [setupCity, setSetupCity] = useState('');
  const [setupPhone, setSetupPhone] = useState('');
  const [creatingGym, setCreatingGym] = useState(false);

  const handleRecheckDb = async () => {
    setCheckingDb(true);
    const ok = await checkDatabase();
    setCheckingDb(false);
    if (ok) {
      showToast('Database connected! Welcome to GymDesk.', 'success');
    } else {
      showToast('Tables still not detected. Make sure you ran the SQL script in Supabase.', 'error');
    }
  };

  const handleCreateMissingGym = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreatingGym(true);
    try {
      const trialEnds = new Date();
      trialEnds.setDate(trialEnds.getDate() + 14);
      const { error } = await supabase.from('gyms').insert({
        owner_id: user.id,
        owner_name: setupOwnerName.trim(),
        gym_name: setupGymName.trim(),
        city: setupCity.trim(),
        phone: setupPhone.replace(/\D/g, '').slice(-10),
        email: user.email || '',
        plan: 'pro',
        status: 'trial',
        trial_ends_at: trialEnds.toISOString(),
        gym_code: generateGymCode(setupGymName),
        plan_prices: getSafePlanPrices(),
      });
      if (error) throw error;
      showToast('Gym profile created!', 'success');
      await refreshGym();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create gym.', 'error');
    } finally {
      setCreatingGym(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center gap-3">
        <Loader2 size={34} className="animate-spin text-[#C6FF00]" />
        <p className="text-xs font-semibold tracking-widest uppercase text-zinc-400">Loading GymDesk</p>
      </div>
    );
  }

  // Show setup screen when Supabase isn't configured or tables are missing
  if (dbReady === false) {
    return (
      <DatabaseSetupScreen
        reason={dbError}
        onRecheck={handleRecheckDb}
        checking={checkingDb}
      />
    );
  }

  // Passwordless member portal session
  if (memberSession && !user) {
    return (
      <MemberPortalView
        data={memberSession}
        onLogout={() => {
          sessionStorage.removeItem('gymdesk_member_portal');
          setMemberSession(null);
          setView(isNativeApp ? 'auth' : 'landing');
        }}
      />
    );
  }

  // Authenticated Super Admin
  if (user && isSuperAdmin) {
    return <SuperAdminPanel />;
  }

  // Authenticated Gym Owner
  if (user) {
    if (gym) {
      return <OwnerShell gym={gym} />;
    }

    // Complete gym setup if user exists in Auth without a gym row
    return (
      <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern flex items-center justify-center p-4">
        <form onSubmit={handleCreateMissingGym} className="glass-card rounded-3xl p-6 sm:p-8 max-w-md w-full space-y-4">
          <h1 className="text-2xl font-black text-white">Finish Setting Up Your <span className="text-[#C6FF00]">Gym</span></h1>
          <p className="text-xs text-zinc-400">Create your gym profile to unlock your 14-day free trial.</p>
          <input
            type="text"
            required
            value={setupOwnerName}
            onChange={(e) => setSetupOwnerName(e.target.value)}
            placeholder="Your Name"
            className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
          />
          <input
            type="text"
            required
            value={setupGymName}
            onChange={(e) => setSetupGymName(e.target.value)}
            placeholder="Gym Name"
            className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
          />
          <input
            type="text"
            required
            value={setupCity}
            onChange={(e) => setSetupCity(e.target.value)}
            placeholder="City"
            className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
          />
          <input
            type="tel"
            required
            maxLength={10}
            value={setupPhone}
            onChange={(e) => setSetupPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder="Phone (+91)"
            className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
          />
          <button
            type="submit"
            disabled={creatingGym}
            className="w-full py-3.5 rounded-xl bg-[#C6FF00] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2"
          >
            {creatingGym && <Loader2 size={16} className="animate-spin" />}
            Create My Gym
          </button>
          <button type="button" onClick={signOut} className="w-full text-xs text-zinc-500 hover:text-white pt-1">
            Sign out
          </button>
        </form>
      </div>
    );
  }

  // Public auth or landing page (APK always opens directly on Login)
  if (view === 'auth' || isAdminRoute || isNativeApp) {
    return (
      <AuthScreen
        initialMode={authMode}
        initialTab={authTab}
        initialPlan={selectedPlan}
        isAdminRoute={isAdminRoute}
        isNativeApp={isNativeApp}
        onBack={() => {
          if (isNativeApp) return;
          navigatePath('/');
          setView('landing');
        }}
        onMemberLoginSuccess={(data) => {
          sessionStorage.setItem('gymdesk_member_portal', JSON.stringify(data));
          setMemberSession(data);
        }}
      />
    );
  }

  return (
    <LandingPage
      onStartTrial={(plan = 'pro') => {
        setSelectedPlan(plan);
        setAuthMode('signup');
        setAuthTab('owner');
        setView('auth');
      }}
      onLogin={(tab = 'owner') => {
        setAuthMode('login');
        setAuthTab(tab);
        setView('auth');
      }}
    />
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <GymDeskApp />
      </AuthProvider>
    </ToastProvider>
  );
}
