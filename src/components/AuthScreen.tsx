import React, { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  ShieldCheck,
  Smartphone,
  Mail,
  Lock,
  KeyRound,
  Phone,
  User,
  Building2,
  MapPin,
  Check,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from './ui/Toast';
import { BrandLogo } from './ui/Common';
import { supabase, SUPER_ADMIN_EMAIL } from '../config/supabase';
import type { MemberPortalData, PlanTier } from '../types';

interface AuthScreenProps {
  initialMode: 'login' | 'signup';
  initialTab?: 'owner' | 'member' | 'admin';
  initialPlan?: PlanTier;
  isAdminRoute?: boolean;
  isNativeApp?: boolean;
  onBack: () => void;
  onMemberLoginSuccess: (data: MemberPortalData, gymCode: string, phone: string) => void;
}

export function AuthScreen({
  initialMode,
  initialTab = 'owner',
  initialPlan = 'pro',
  isAdminRoute = false,
  isNativeApp = false,
  onBack,
  onMemberLoginSuccess,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(isAdminRoute ? 'login' : initialMode);
  const [loginTab, setLoginTab] = useState<'owner' | 'member' | 'admin'>(isAdminRoute ? 'admin' : initialTab);
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Owner / Admin login state
  const [email, setEmail] = useState(isAdminRoute ? SUPER_ADMIN_EMAIL : '');
  const [password, setPassword] = useState('');

  // Owner signup state
  const [ownerName, setOwnerName] = useState('');
  const [gymName, setGymName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [plan, setPlan] = useState<PlanTier>(initialPlan);

  // Member login state
  const [gymCode, setGymCode] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

  const { signInOwner, signUpOwner } = useAuth();
  const { showToast } = useToast();

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const isAdminAttempt = isAdminRoute || loginTab === 'admin';
    if (isAdminAttempt && email.trim().toLowerCase() !== SUPER_ADMIN_EMAIL.toLowerCase()) {
      setError(`Super Admin login is restricted to ${SUPER_ADMIN_EMAIL}.`);
      return;
    }
    setSubmitting(true);
    try {
      await signInOwner(email, password);
      showToast(isAdminAttempt ? 'Welcome to Super Admin Console!' : 'Welcome back to GymDesk!', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOwnerSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid 10-digit Indian phone number.');
      return;
    }
    setSubmitting(true);
    try {
      await signUpOwner({
        owner_name: ownerName,
        gym_name: gymName,
        city,
        phone,
        email,
        password,
        plan,
      });
      showToast('Gym created! Your 14-day free trial has started.', 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMemberLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const code = gymCode.trim().toUpperCase();
    const digits = memberPhone.replace(/\D/g, '').slice(-10);
    if (!code || digits.length < 10) {
      setError('Please enter your 6-character Gym Code and 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: rpcError } = await supabase.rpc('member_portal', {
        p_gym_code: code,
        p_phone: digits,
      });

      if (rpcError) {
        throw new Error(rpcError.message);
      }

      const portal = data as MemberPortalData | null;
      if (!portal || portal.error || !portal.member || !portal.gym) {
        throw new Error(portal?.error || 'Could not find member details.');
      }

      showToast(`Welcome ${portal.member.name}!`, 'success');
      onMemberLoginSuccess(portal, code, digits);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Member login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern flex flex-col justify-between p-4 sm:p-6">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between">
        {isNativeApp ? (
          <div className="w-1" />
        ) : (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={16} /> Back to Home
          </button>
        )}
        <BrandLogo size="sm" />
      </div>

      <div className="w-full max-w-md mx-auto my-8">
        <div className="glass-card rounded-3xl p-6 sm:p-8 shadow-2xl">
          {isAdminRoute ? (
            <>
              <div className="text-center mb-6">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C6FF00]/15 border border-[#C6FF00]/30 text-[#C6FF00] text-[10px] font-black uppercase tracking-wider mb-3">
                  <ShieldCheck size={13} /> Super Admin Login
                </div>
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  GymDesk <span className="text-[#C6FF00]">/admin</span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Sign in with your Super Admin credentials to manage gyms & approvals
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/12 border border-red-500/30 text-red-300 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              <form onSubmit={handleOwnerLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Admin Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ashish@gymdesk.in"
                      className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white placeholder:text-zinc-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter admin password"
                      className="w-full pl-10 pr-11 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white placeholder:text-zinc-600"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                    >
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm transition-all lime-glow flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {submitting && <Loader2 size={16} className="animate-spin" />}
                  {submitting ? 'Signing in...' : 'Open Super Admin Console'}
                </button>
              </form>
            </>
          ) : mode === 'login' ? (
            <>
              <div className="text-center mb-6">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Welcome to <span className="text-[#C6FF00]">GymDesk</span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  Sign in to manage your gym or view your membership
                </p>
              </div>

              {/* Tabs: Gym Owner / Member / (Super Admin in APK) */}
              <div className={`grid ${isNativeApp ? 'grid-cols-3' : 'grid-cols-2'} p-1 rounded-2xl bg-black/50 border border-white/8 mb-6 gap-1`}>
                <button
                  type="button"
                  onClick={() => {
                    setLoginTab('owner');
                    if (email === SUPER_ADMIN_EMAIL) setEmail('');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                    loginTab === 'owner'
                      ? 'bg-[#C6FF00] text-[#0A0A0A]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <ShieldCheck size={14} /> Owner
                </button>
                <button
                  type="button"
                  onClick={() => { setLoginTab('member'); setError(''); }}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                    loginTab === 'member'
                      ? 'bg-[#C6FF00] text-[#0A0A0A]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Smartphone size={14} /> Member
                </button>
                {isNativeApp && (
                  <button
                    type="button"
                    onClick={() => {
                      setLoginTab('admin');
                      setEmail(SUPER_ADMIN_EMAIL);
                      setError('');
                    }}
                    className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all whitespace-nowrap ${
                      loginTab === 'admin'
                        ? 'bg-[#C6FF00] text-[#0A0A0A]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Lock size={13} /> Admin
                  </button>
                )}
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/12 border border-red-500/30 text-red-300 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              {loginTab === 'owner' || loginTab === 'admin' ? (
                <form onSubmit={handleOwnerLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      {loginTab === 'admin' ? 'Super Admin Email' : 'Email Address'}
                    </label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={loginTab === 'admin' ? SUPER_ADMIN_EMAIL : 'you@yourgym.com'}
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white placeholder:text-zinc-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Password</label>
                    <div className="relative">
                      <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-10 pr-11 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white placeholder:text-zinc-600"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                      >
                        {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm transition-all lime-glow flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {submitting && <Loader2 size={16} className="animate-spin" />}
                    {submitting
                      ? 'Signing in...'
                      : loginTab === 'admin'
                      ? 'Open Super Admin Console'
                      : 'Sign In to Dashboard'}
                  </button>

                  {loginTab === 'owner' && (
                    <p className="text-center text-xs text-zinc-400 pt-2">
                      New gym owner?{' '}
                      <button
                        type="button"
                        onClick={() => { setMode('signup'); setError(''); }}
                        className="text-[#C6FF00] font-bold hover:underline"
                      >
                        Start 14-Day Free Trial
                      </button>
                    </p>
                  )}
                </form>
              ) : (
                <form onSubmit={handleMemberLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">6-Character Gym Code</label>
                    <div className="relative">
                      <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        required
                        maxLength={8}
                        value={gymCode}
                        onChange={(e) => setGymCode(e.target.value.toUpperCase())}
                        placeholder="e.g. IRN84K"
                        className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm uppercase tracking-widest font-bold text-[#C6FF00] placeholder:text-zinc-600 placeholder:font-normal placeholder:tracking-normal"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Registered Mobile Number</label>
                    <div className="relative">
                      <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <span className="absolute left-10 top-1/2 -translate-y-1/2 text-sm text-zinc-400 font-semibold">+91</span>
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={memberPhone}
                        onChange={(e) => setMemberPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876543210"
                        className="w-full pl-20 pr-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white placeholder:text-zinc-600"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm transition-all lime-glow flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {submitting && <Loader2 size={16} className="animate-spin" />}
                    {submitting ? 'Opening Member App...' : 'View My Membership'}
                  </button>

                  <p className="text-center text-[11px] text-zinc-500 pt-1">
                    No password required. Ask your gym owner for your 6-character Gym Code.
                  </p>
                </form>
              )}
            </>
          ) : (
            <>
              <div className="text-center mb-5">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                  Start Your <span className="text-[#C6FF00]">Free Trial</span>
                </h1>
                <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                  14 days free • Instant access • No card required
                </p>
              </div>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/12 border border-red-500/30 text-red-300 text-xs leading-relaxed">
                  {error}
                </div>
              )}

              <form onSubmit={handleOwnerSignup} className="space-y-3.5">
                {/* Plan selector */}
                <div className="grid grid-cols-2 gap-2.5">
                  {([
                    { id: 'basic' as PlanTier, label: 'Basic', price: '₹499/mo', note: 'Up to 100 members' },
                    { id: 'pro' as PlanTier, label: 'Pro', price: '₹999/mo', note: 'Unlimited + Reports' },
                  ]).map((p) => {
                    const active = plan === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlan(p.id)}
                        className={`relative p-3 rounded-xl border text-left transition-all ${
                          active
                            ? 'bg-[#C6FF00]/12 border-[#C6FF00] text-white'
                            : 'bg-black/40 border-white/10 text-zinc-400 hover:border-white/25'
                        }`}
                      >
                        {active && (
                          <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#C6FF00] text-[#0A0A0A] flex items-center justify-center">
                            <Check size={11} strokeWidth={3} />
                          </span>
                        )}
                        <p className="text-xs font-bold uppercase tracking-wider">{p.label}</p>
                        <p className="text-base font-black text-white mt-0.5">{p.price}</p>
                        <p className="text-[10px] text-zinc-400">{p.note}</p>
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Owner Name</label>
                    <div className="relative">
                      <User size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        required
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Rahul Mehta"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Gym Name</label>
                    <div className="relative">
                      <Building2 size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        required
                        value={gymName}
                        onChange={(e) => setGymName(e.target.value)}
                        placeholder="Iron Pulse Fitness"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">City</label>
                    <div className="relative">
                      <MapPin size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Mumbai"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Phone (+91)</label>
                    <div className="relative">
                      <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="9876543210"
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Email Address</label>
                  <div className="relative">
                    <Mail size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@ironpulse.in"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Password</label>
                  <div className="relative">
                    <Lock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full pl-9 pr-10 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm transition-all lime-glow flex items-center justify-center gap-2 disabled:opacity-60 mt-2"
                >
                  {submitting && <Loader2 size={16} className="animate-spin" />}
                  {submitting ? 'Creating Your Gym...' : 'Create Gym & Start 14-Day Trial'}
                </button>

                <p className="text-center text-xs text-zinc-400 pt-1">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => { setMode('login'); setLoginTab('owner'); setError(''); }}
                    className="text-[#C6FF00] font-bold hover:underline"
                  >
                    Sign In
                  </button>
                </p>
              </form>
            </>
          )}
        </div>
      </div>

      <p className="text-center text-[11px] text-zinc-600">
        GymDesk SaaS • Securely powered by Supabase
      </p>
    </div>
  );
}
