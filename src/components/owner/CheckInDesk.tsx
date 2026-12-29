import React, { useEffect, useRef, useState } from 'react';
import { Delete, CheckCircle2, AlertOctagon, ArrowLeft, UserX, Maximize2, Minimize2 } from 'lucide-react';
import { supabase } from '../../config/supabase';
import type { Gym, Member } from '../../types';
import { MemberAvatar } from '../ui/Common';
import { cleanIndianPhone, formatINR, getDaysRemaining } from '../../utils/format';
import { useToast } from '../ui/Toast';

interface CheckInDeskProps {
  gym: Gym;
  members: Member[];
  onRefresh: () => Promise<void>;
  onExit: () => void;
}

type KioskResult =
  | { type: 'idle' }
  | { type: 'welcome'; member: Member; daysLeft: number }
  | { type: 'expired'; member: Member; daysOverdue: number }
  | { type: 'not_found'; phone: string };

export function CheckInDesk({ gym, members, onRefresh, onExit }: CheckInDeskProps) {
  const [digits, setDigits] = useState('');
  const [result, setResult] = useState<KioskResult>({ type: 'idle' });
  const [checking, setChecking] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const { showToast } = useToast();

  const resetSoon = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setResult({ type: 'idle' });
      setDigits('');
    }, 4000);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen may be blocked in some browsers
    }
  };

  const handleDigit = (d: string) => {
    if (result.type !== 'idle' || checking) return;
    if (digits.length < 10) setDigits((prev) => prev + d);
  };

  const handleBackspace = () => {
    if (result.type !== 'idle' || checking) return;
    setDigits((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setDigits('');
    setResult({ type: 'idle' });
  };

  const handleSubmit = async () => {
    if (digits.length < 10 || checking) return;
    setChecking(true);

    const found = members.find((m) => cleanIndianPhone(m.phone) === digits);
    if (!found) {
      setResult({ type: 'not_found', phone: digits });
      setChecking(false);
      resetSoon();
      return;
    }

    const days = getDaysRemaining(found.expiry_date);
    if (days >= 0) {
      // Save attendance check-in
      const { error: attError } = await supabase.from('attendance').insert({
        gym_id: gym.id,
        member_id: found.id,
        checked_in_at: new Date().toISOString(),
      });
      if (attError) {
        showToast(`Could not save check-in: ${attError.message}`, 'error');
        setChecking(false);
        return;
      }
      setResult({ type: 'welcome', member: found, daysLeft: days });
      onRefresh();
    } else {
      setResult({ type: 'expired', member: found, daysOverdue: Math.abs(days) });
    }

    setChecking(false);
    resetSoon();
  };

  // Result overlay screens
  if (result.type === 'welcome') {
    return (
      <div
        onClick={handleClear}
        className="fixed inset-0 z-[80] bg-[#0B2E13] flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,197,94,0.3),transparent_65%)] pointer-events-none" />
        <div className="relative flex flex-col items-center max-w-md">
          <div className="relative mb-6">
            <div className="absolute inset-0 rounded-full border-4 border-[#4ade80]/50 animate-pulse-ring" />
            <MemberAvatar name={result.member.name} url={result.member.photo_url} size="xl" />
          </div>
          <div className="w-16 h-16 rounded-full bg-green-500 text-black flex items-center justify-center mb-4 shadow-[0_0_40px_rgba(34,197,94,0.7)]">
            <CheckCircle2 size={38} strokeWidth={2.5} />
          </div>
          <h1 className="text-4xl sm:text-5xl font-black text-white tracking-tight">
            Welcome {result.member.name}!
          </h1>
          <p className="text-2xl sm:text-3xl font-bold text-[#86efac] mt-3">
            {result.daysLeft === 0 ? 'Last day today!' : `${result.daysLeft} days left`}
          </p>
          <p className="text-sm text-green-200/80 mt-2">Check-in saved • Have a great workout 💪</p>
          <p className="text-xs text-green-300/60 mt-8">Auto-resetting in 4 seconds (tap anywhere to reset now)</p>
        </div>
      </div>
    );
  }

  if (result.type === 'expired') {
    return (
      <div
        onClick={handleClear}
        className="fixed inset-0 z-[80] bg-[#360A0A] flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.32),transparent_65%)] pointer-events-none" />
        <div className="relative flex flex-col items-center max-w-md">
          <div className="mb-5">
            <MemberAvatar name={result.member.name} url={result.member.photo_url} size="xl" />
          </div>
          <div className="w-16 h-16 rounded-full bg-red-500 text-white flex items-center justify-center mb-4 shadow-[0_0_40px_rgba(239,68,68,0.7)]">
            <AlertOctagon size={38} strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Plan Expired — {result.member.name}
          </h1>
          <p className="text-xl sm:text-2xl font-bold text-red-300 mt-3">
            Please pay {formatINR(result.member.fee)} at the desk
          </p>
          <p className="text-sm text-red-200/80 mt-2">
            Overdue by {result.daysOverdue} day{result.daysOverdue === 1 ? '' : 's'}
          </p>
          <p className="text-xs text-red-300/60 mt-8">Auto-resetting in 4 seconds (tap anywhere to reset now)</p>
        </div>
      </div>
    );
  }

  if (result.type === 'not_found') {
    return (
      <div
        onClick={handleClear}
        className="fixed inset-0 z-[80] bg-[#1C1606] flex flex-col items-center justify-center p-6 text-center cursor-pointer select-none"
      >
        <div className="w-16 h-16 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 flex items-center justify-center mb-4">
          <UserX size={34} />
        </div>
        <h1 className="text-3xl font-black text-white">Member Not Found</h1>
        <p className="text-base text-amber-200/80 mt-2">
          No member registered with +91 {result.phone}
        </p>
        <p className="text-xs text-amber-300/60 mt-8">Auto-resetting in 4 seconds...</p>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] bg-[#0A0A0A] bg-grid-pattern flex flex-col justify-between p-4 sm:p-6">
      {/* Header */}
      <div className="max-w-lg w-full mx-auto flex items-center justify-between">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-bold text-white transition-colors"
        >
          <ArrowLeft size={15} /> Exit Kiosk
        </button>
        <div className="text-center">
          <p className="text-xs font-bold text-[#C6FF00] uppercase tracking-[0.2em]">Check-in Desk</p>
          <p className="text-sm font-black text-white">{gym.gym_name}</p>
        </div>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-2 rounded-xl bg-white/8 hover:bg-white/14 text-zinc-300 hover:text-white"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>
      </div>

      {/* Center Display + Keypad */}
      <div className="w-full max-w-sm mx-auto my-auto space-y-5">
        <div className="text-center">
          <p className="text-xs text-zinc-400 mb-2">Enter your 10-digit mobile number</p>
          <div className="rounded-2xl bg-[#121212] border-2 border-white/15 py-5 px-4 flex items-center justify-center gap-2">
            <span className="text-xl font-bold text-zinc-500">+91</span>
            <span className={`text-3xl sm:text-4xl font-mono font-black tracking-widest ${digits ? 'text-[#C6FF00]' : 'text-zinc-700'}`}>
              {digits || '••••••••••'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigit(num)}
              className="h-16 sm:h-18 rounded-2xl bg-[#161616] hover:bg-[#222222] active:scale-95 border border-white/10 text-2xl sm:text-3xl font-black text-white transition-all"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={handleClear}
            className="h-16 sm:h-18 rounded-2xl bg-red-500/12 hover:bg-red-500/20 border border-red-500/25 text-xs font-extrabold uppercase tracking-wider text-red-400 transition-all"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-16 sm:h-18 rounded-2xl bg-[#161616] hover:bg-[#222222] active:scale-95 border border-white/10 text-2xl sm:text-3xl font-black text-white transition-all"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            className="h-16 sm:h-18 rounded-2xl bg-white/6 hover:bg-white/12 border border-white/10 text-white flex items-center justify-center transition-all"
            aria-label="Backspace"
          >
            <Delete size={24} />
          </button>
        </div>

        <button
          type="button"
          disabled={digits.length < 10 || checking}
          onClick={handleSubmit}
          className="w-full py-4 rounded-2xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-black text-lg uppercase tracking-wider transition-all lime-glow disabled:opacity-35 disabled:shadow-none"
        >
          {checking ? 'Checking...' : 'Check In Now'}
        </button>
      </div>

      <p className="text-center text-[11px] text-zinc-600">
        Gym Code: <span className="text-zinc-400 font-mono">{gym.gym_code}</span> • Tap digits on screen
      </p>
    </div>
  );
}
