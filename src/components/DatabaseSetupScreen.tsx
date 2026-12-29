import React, { useState } from 'react';
import { Copy, Check, RefreshCw, Database, ExternalLink, Terminal, AlertTriangle } from 'lucide-react';
import { SETUP_SQL_TEXT } from '../utils/sqlText';
import { isSupabaseConfigured } from '../config/supabase';
import { BrandLogo } from './ui/Common';
import { useToast } from './ui/Toast';

export function DatabaseSetupScreen({
  reason,
  onRecheck,
  checking,
}: {
  reason?: string;
  onRecheck: () => void;
  checking: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const { showToast } = useToast();
  const configured = isSupabaseConfigured();

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SETUP_SQL_TEXT);
      setCopied(true);
      showToast('SQL copied to clipboard! Paste it into Supabase SQL Editor.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Could not copy automatically. Please select and copy the SQL below.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] bg-grid-pattern text-white flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo size="md" showTag />
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-semibold">
            <Database size={13} /> Setup Required
          </span>
        </div>

        <div className="glass-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                Connect your <span className="text-[#C6FF00]">Supabase Database</span>
              </h1>
              <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
                GymDesk uses Supabase Postgres, Auth, and Storage. Run the one-time SQL script below to create all tables, security policies, member portal RPC, and media bucket.
              </p>
            </div>
            <button
              type="button"
              onClick={onRecheck}
              disabled={checking}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-bold text-sm transition-all lime-glow disabled:opacity-60 shrink-0"
            >
              <RefreshCw size={16} className={checking ? 'animate-spin' : ''} />
              {checking ? 'Checking...' : "I've run it — Check again"}
            </button>
          </div>

          {!configured && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
              <AlertTriangle size={18} className="shrink-0 mt-0.5 text-amber-400" />
              <div>
                <p className="font-semibold">Step 0: Add your Supabase credentials</p>
                <p className="text-amber-200/80 text-xs mt-1">
                  Open <code className="px-1.5 py-0.5 rounded bg-black/40 text-[#C6FF00]">src/config/supabase.ts</code> and replace <code className="px-1 py-0.5 rounded bg-black/40">SUPABASE_URL</code> and <code className="px-1 py-0.5 rounded bg-black/40">SUPABASE_ANON_KEY</code> with your project keys from Supabase Settings → API.
                </p>
              </div>
            </div>
          )}

          {reason && configured && (
            <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-200 text-xs">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-red-400" />
              <span>{reason}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
            {[
              { step: '1', title: 'Open Supabase', desc: 'Go to your Supabase Dashboard → SQL Editor → New Query.' },
              { step: '2', title: 'Paste & Run', desc: 'Click Copy SQL below, paste the entire script, and click Run.' },
              { step: '3', title: 'Click Check Again', desc: 'Return here and press "I\'ve run it — Check again" to launch.' },
            ].map((item) => (
              <div key={item.step} className="rounded-2xl bg-white/[0.03] border border-white/8 p-4">
                <div className="w-7 h-7 rounded-lg bg-[#C6FF00] text-[#0A0A0A] font-black text-sm flex items-center justify-center mb-2.5">
                  {item.step}
                </div>
                <p className="font-bold text-sm text-white">{item.title}</p>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#070707] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-white/[0.03] border-b border-white/8">
              <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                <Terminal size={14} className="text-[#C6FF00]" />
                supabase-setup.sql
              </div>
              <div className="flex items-center gap-2">
                <a
                  href="https://supabase.com/dashboard"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs font-semibold text-zinc-200 transition-colors"
                >
                  Open Supabase <ExternalLink size={12} />
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-xs font-bold transition-colors"
                >
                  {copied ? <Check size={13} /> : <Copy size={13} />}
                  {copied ? 'Copied!' : 'Copy SQL'}
                </button>
              </div>
            </div>
            <pre className="p-4 text-[11px] leading-relaxed text-zinc-300 font-mono max-h-[340px] overflow-auto whitespace-pre select-all">
              {SETUP_SQL_TEXT}
            </pre>
          </div>

          <p className="text-xs text-zinc-500 mt-4 text-center">
            Tip: Make sure Email Confirmation is turned <span className="text-zinc-300 font-medium">OFF</span> in Supabase Auth → Providers → Email so new gym owners log in immediately.
          </p>
        </div>
      </div>
    </div>
  );
}
