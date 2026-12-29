import React, { useState } from 'react';
import {
  Users,
  MessageCircle,
  ScanLine,
  BarChart3,
  Smartphone,
  Dumbbell,
  ArrowRight,
  Check,
  X,
  ChevronDown,
  ShieldCheck,
  Zap,
  Star,
  IndianRupee,
  Clock,
  TrendingUp,
  Play,
  Mail,
  Phone,
  CheckCircle2,
  Sparkles,
  Lock,
  Download,
} from 'lucide-react';
import { BrandLogo, AnimatedCounter } from './ui/Common';
import { PWAInstallButton } from './ui/PWAInstallButton';

interface LandingPageProps {
  onStartTrial: (plan?: 'basic' | 'pro') => void;
  onLogin: (tab?: 'owner' | 'member') => void;
}

type ShowcaseTab = 'dashboard' | 'whatsapp' | 'kiosk' | 'member';

const FEATURES = [
  {
    icon: Users,
    title: 'Member Management',
    desc: 'Member photos, membership plans, start dates, auto-calculated expiry, and instant filters for Active, Due Soon & Expired.',
  },
  {
    icon: MessageCircle,
    title: 'WhatsApp Fee Reminders',
    desc: 'One-tap pre-filled WhatsApp reminders with member name, plan, expiry date, and ₹ fee due — straight from your phone.',
  },
  {
    icon: ScanLine,
    title: 'Check-in Desk Kiosk',
    desc: 'Full-screen keypad check-in mode for your reception tablet. Green welcome for active members, red alert for overdue fees.',
  },
  {
    icon: BarChart3,
    title: 'Income & Mode Reports',
    desc: 'Track monthly collections, Cash vs UPI vs Card split, average receipt value, and new member growth with live charts.',
  },
  {
    icon: Smartphone,
    title: 'White-Label Member App',
    desc: 'No password needed. Members log in with your 6-char Gym Code + phone to see days left, attendance calendar & workouts.',
  },
  {
    icon: Dumbbell,
    title: 'Trainers & 6-Day Splits',
    desc: 'Assign coaches to members and customize ready-made Beginner, Fat Loss, and Muscle Gain 6-day workout plans.',
  },
];

const SHOWCASE_TABS: Array<{ id: ShowcaseTab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
  { id: 'dashboard', label: 'Owner Dashboard', icon: BarChart3 },
  { id: 'whatsapp', label: 'WhatsApp Fees', icon: MessageCircle },
  { id: 'kiosk', label: 'Check-in Kiosk', icon: ScanLine },
  { id: 'member', label: 'Member App', icon: Smartphone },
];

const COMPARISON_ROWS = [
  { feature: 'Automated expiry date calculation', gymdesk: true, traditional: false },
  { feature: '1-tap WhatsApp fee reminders', gymdesk: true, traditional: false },
  { feature: 'Branded PDF / WhatsApp receipts', gymdesk: true, traditional: false },
  { feature: 'Full-screen Check-in Desk kiosk', gymdesk: true, traditional: false },
  { feature: 'Member App with attendance calendar', gymdesk: true, traditional: false },
  { feature: '6-month revenue & UPI/Cash reports', gymdesk: true, traditional: false },
  { feature: 'Manual register entry & lost records', gymdesk: false, traditional: true },
];

const TESTIMONIALS = [
  {
    name: 'Rajesh Verma',
    gym: 'Iron Pulse Fitness',
    city: 'Indore',
    quote: 'Earlier I lost ₹25,000+ every month in late renewals. Now one tap sends WhatsApp reminders and my cashflow is completely predictable.',
    metric: '+38% on-time renewals',
  },
  {
    name: 'Sneha Kulkarni',
    gym: 'CoreFlex Studio',
    city: 'Pune',
    quote: 'Our members love the Member App with their attendance calendar and workout plan. It makes our studio feel like a premium franchise.',
    metric: '240+ active members',
  },
  {
    name: 'Vikramjeet Singh',
    gym: 'Beast Mode Gym',
    city: 'Chandigarh',
    quote: 'The check-in kiosk on a spare tablet stopped unpaid entries on day one. Literally paid for itself in the first week.',
    metric: '100% check-in tracking',
  },
];

const FAQS = [
  {
    q: 'Do I need a laptop or special hardware to use GymDesk?',
    a: 'No! GymDesk is built mobile-first for Indian gym owners. It works smoothly on any Android phone, iPhone, tablet, or desktop. You can install the Android app or add it to your home screen in one tap.',
  },
  {
    q: 'How do WhatsApp fee reminders work?',
    a: 'In the Fees tab, GymDesk automatically lists members expiring within 3 days or already overdue. Clicking "Send WhatsApp Reminder" opens WhatsApp directly to their +91 number with a ready-made message including their plan, expiry date, and ₹ amount.',
  },
  {
    q: 'Do my gym members need to create an email or password?',
    a: 'No. Members simply open the Login page, choose the "Member" tab, and enter your 6-character Gym Code plus their registered 10-digit mobile number to view their plan, days left, attendance, and workout split.',
  },
  {
    q: 'Can I customize membership plan prices like 1, 3, 6, and 12 months?',
    a: 'Yes! Go to Settings → Plan Prices anytime to change your 1 Month, 3 Months, 6 Months, and 12 Months fees. New members and renewals automatically use your updated pricing.',
  },
  {
    q: 'What happens after my 14-day free trial?',
    a: 'All your member data, payments, and attendance remain completely safe. Simply pick Basic (₹499/month) or Pro (₹999/month) inside the Subscription tab to continue uninterrupted.',
  },
];

export function LandingPage({ onStartTrial, onLogin }: LandingPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('dashboard');

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white overflow-x-hidden">
      {/* Sticky SaaS Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/8 bg-[#0A0A0A]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <BrandLogo size="sm" />
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-zinc-300">
            <a href="#product" className="hover:text-[#C6FF00] transition-colors">Product</a>
            <a href="#features" className="hover:text-[#C6FF00] transition-colors">Features</a>
            <a href="#pricing" className="hover:text-[#C6FF00] transition-colors">Pricing</a>
            <a href="#download-app" className="hover:text-[#C6FF00] transition-colors">Android App</a>
            <a href="#faq" className="hover:text-[#C6FF00] transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => onLogin('member')}
              className="hidden md:inline-flex px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 hover:text-[#C6FF00] transition-colors"
            >
              Member App
            </button>
            <button
              type="button"
              onClick={() => onLogin('owner')}
              className="px-3.5 sm:px-4 py-2 rounded-xl border border-white/15 hover:border-white/30 text-xs sm:text-sm font-semibold text-white transition-colors"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => onStartTrial('pro')}
              className="px-3 sm:px-5 py-2 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-[11px] sm:text-sm font-extrabold whitespace-nowrap transition-all shadow-[0_0_24px_-6px_rgba(198,255,0,0.5)]"
            >
              Free Trial
            </button>
          </div>
        </div>
      </header>

      {/* ============================================================
          TWO-PART SPLIT HERO SECTION
      ============================================================ */}
      <section className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 bg-grid-pattern overflow-hidden">
        <div className="absolute -top-10 right-0 w-[560px] h-[520px] bg-[#C6FF00]/10 blur-[140px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[340px] h-[340px] bg-[#C6FF00]/6 blur-[120px] rounded-full pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* LEFT PART: Headline, Copy, Dual CTAs, Trust Strip */}
          <div className="lg:col-span-6 text-left space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C6FF00]/10 border border-[#C6FF00]/30 text-[#C6FF00] text-[11px] font-bold tracking-wide">
              <Sparkles size={13} />
              INDIA'S #1 GYM OPERATING SYSTEM • 14-DAY FREE TRIAL
            </div>

            <h1 className="font-display text-5xl sm:text-6xl xl:text-7xl font-extrabold uppercase tracking-tight leading-[0.95]">
              Run Your Gym <br />
              Like a <span className="text-[#C6FF00]">Pro SaaS</span>
            </h1>

            <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-xl">
              Automate WhatsApp fee reminders, manage members with photos, run a full-screen check-in kiosk, and track every rupee — all from one sleek cloud app built for Indian gym owners.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onStartTrial('pro')}
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm sm:text-base transition-all lime-glow"
              >
                Start 14-Day Free Trial
                <ArrowRight size={18} strokeWidth={2.5} />
              </button>
              <a
                href="#product"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-white font-bold text-sm sm:text-base transition-colors"
              >
                <Play size={15} className="text-[#C6FF00]" fill="currentColor" />
                Explore Live Preview
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-400 pt-1">
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#C6FF00]" /> No credit card needed</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#C6FF00]" /> Ready in 60 seconds</span>
              <span className="inline-flex items-center gap-1.5"><Check size={14} className="text-[#C6FF00]" /> Android & Web included</span>
            </div>

            {/* Social Proof Row */}
            <div className="pt-4 flex flex-wrap items-center gap-4 border-t border-white/8">
              <div className="flex -space-x-2.5">
                {['RV', 'SK', 'VS', 'AM'].map((init, i) => (
                  <div
                    key={init}
                    className={`w-9 h-9 rounded-full border-2 border-[#0A0A0A] flex items-center justify-center text-[11px] font-black ${
                      i % 2 === 0 ? 'bg-[#C6FF00] text-[#0A0A0A]' : 'bg-zinc-800 text-white'
                    }`}
                  >
                    {init}
                  </div>
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1 text-[#C6FF00]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={13} fill="currentColor" />
                  ))}
                  <span className="text-xs font-bold text-white ml-1">4.9/5</span>
                </div>
                <p className="text-xs text-zinc-400">Trusted by <span className="text-white font-semibold">500+ gym owners</span> across India</p>
              </div>
            </div>
          </div>

          {/* RIGHT PART: Interactive SaaS Dashboard Preview + Floating Widgets */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl p-2 sm:p-2.5 bg-gradient-to-br from-[#C6FF00]/30 via-white/10 to-white/0 shadow-[0_35px_90px_-20px_rgba(0,0,0,0.95)]">
              <div className="rounded-2xl bg-[#101010] border border-white/12 overflow-hidden">
                {/* Browser Chrome */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-white/8 bg-[#141414]">
                  <div className="flex items-center gap-2.5">
                    <div className="flex gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C6FF00]" />
                    </div>
                    <span className="text-[11px] font-semibold text-zinc-400">app.gymdesk.in/dashboard</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#C6FF00] bg-[#C6FF00]/12 px-2 py-0.5 rounded-full">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#C6FF00] animate-pulse" />
                    LIVE
                  </span>
                </div>

                {/* Inner Dashboard */}
                <div className="p-4 sm:p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] text-zinc-400 font-medium">Iron Pulse Fitness • Pune</p>
                      <p className="text-base font-black text-white">Overview</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#C6FF00]/12 border border-[#C6FF00]/30 text-[#C6FF00] font-mono text-[11px] font-bold">
                      Code: IRN84K
                    </span>
                  </div>

                  {/* Mini KPI Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-white/[0.03] border border-white/8 p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1.5">
                        <span>Active Members</span>
                        <Users size={14} className="text-[#C6FF00]" />
                      </div>
                      <p className="text-2xl font-black text-white">
                        <AnimatedCounter value={184} />
                      </p>
                      <p className="text-[10px] text-[#C6FF00] font-semibold mt-0.5">+18 this month</p>
                    </div>
                    <div className="rounded-2xl bg-white/[0.03] border border-white/8 p-3.5">
                      <div className="flex items-center justify-between text-[11px] text-zinc-400 mb-1.5">
                        <span>Monthly Revenue</span>
                        <IndianRupee size={14} className="text-[#C6FF00]" />
                      </div>
                      <p className="text-2xl font-black text-white">
                        <AnimatedCounter value={148500} prefix="₹" />
                      </p>
                      <p className="text-[10px] text-[#C6FF00] font-semibold mt-0.5 flex items-center gap-0.5">
                        <TrendingUp size={11} /> +24.8% vs last mo
                      </p>
                    </div>
                  </div>

                  {/* Revenue Chart */}
                  <div className="rounded-2xl bg-white/[0.03] border border-white/8 p-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-xs font-bold text-white">Collections (Last 6 Months)</p>
                      <span className="text-[10px] font-semibold text-zinc-400">₹ INR</span>
                    </div>
                    <div className="flex items-end gap-2.5 h-28 pt-1">
                      {[46, 62, 55, 74, 88, 100].map((h, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <div
                            className={`w-full rounded-t-md transition-all ${
                              i === 5
                                ? 'bg-[#C6FF00] shadow-[0_0_20px_-4px_rgba(198,255,0,0.65)]'
                                : 'bg-[#C6FF00]/25'
                            }`}
                            style={{ height: `${h}%` }}
                          />
                          <span className="text-[10px] text-zinc-500">
                            {['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][i]}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recent Renewal Row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-black/50 border border-white/8">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#C6FF00]/20 text-[#C6FF00] text-xs font-black flex items-center justify-center">
                        RS
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">Rohan Sharma</p>
                        <p className="text-[10px] text-zinc-400">3 Months • Paid via UPI</p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-[#C6FF00]">+₹2,700</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating Notification Card 1 */}
            <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#141414]/95 border border-[#25D366]/40 shadow-2xl absolute -left-6 bottom-12 backdrop-blur-md animate-float">
              <div className="w-8 h-8 rounded-xl bg-[#25D366]/15 text-[#25D366] flex items-center justify-center shrink-0">
                <MessageCircle size={16} />
              </div>
              <div>
                <p className="text-[11px] font-bold text-white">WhatsApp Reminder Sent</p>
                <p className="text-[10px] text-zinc-400">Priya Nair • Due ₹1,000</p>
              </div>
            </div>

            {/* Floating Notification Card 2 */}
            <div className="hidden sm:flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#141414]/95 border-[#C6FF00]/40 border shadow-2xl absolute -right-4 -top-4 backdrop-blur-md">
              <div className="w-8 h-8 rounded-xl bg-[#C6FF00]/15 text-[#C6FF00] flex items-center justify-center shrink-0">
                <CheckCircle2 size={16} />
              </div>
              <div>
                <p className="text-[11px] font-bold text-white">Check-in Verified</p>
                <p className="text-[10px] text-[#C6FF00]">Vikram • 42 days left</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Metrics Trust Strip */}
      <section className="border-y border-white/8 bg-[#0E0E0E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { value: '500+', label: 'Indian Gyms Onboarded' },
            { value: '1.2L+', label: 'Active Members Managed' },
            { value: '₹18 Cr+', label: 'Fees Collected & Tracked' },
            { value: '99.9%', label: 'Cloud Uptime Guarantee' },
          ].map((m) => (
            <div key={m.label}>
              <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#C6FF00]">{m.value}</p>
              <p className="text-xs text-zinc-400 mt-1 font-medium">{m.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================
          INTERACTIVE SAAS PRODUCT TOUR
      ============================================================ */}
      <section id="product" className="py-20 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C6FF00] mb-3">Interactive Tour</p>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
            One Platform. Every Workflow.
          </h2>
          <p className="text-zinc-400 mt-3 text-sm sm:text-base">
            Switch between modules to see how GymDesk powers your entire fitness business.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap justify-center gap-2 mb-8">
          {SHOWCASE_TABS.map((tab) => {
            const active = showcaseTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setShowcaseTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                  active
                    ? 'bg-[#C6FF00] text-[#0A0A0A] border-[#C6FF00] shadow-[0_0_24px_-8px_rgba(198,255,0,0.6)]'
                    : 'bg-white/[0.03] text-zinc-300 border-white/10 hover:border-white/25'
                }`}
              >
                <tab.icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Preview Stage */}
        <div className="glass-card rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          {showcaseTab === 'dashboard' && (
            <>
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] text-xs font-bold">
                  <BarChart3 size={13} /> Owner Command Center
                </span>
                <h3 className="text-2xl sm:text-3xl font-black text-white">Know your gym's health in 3 seconds</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Real-time active member counts, fees due today, expired plans, monthly income charts, and recent check-ins — accessible on your phone anytime.
                </p>
                <ul className="space-y-2.5 text-sm text-zinc-200">
                  {['Animated KPI counters & 6-month charts', 'One-click "Load Demo Data" to test instantly', 'Mobile bottom navigation built for one-hand use'].map((item) => (
                    <li key={item} className="flex items-center gap-2.5"><Check size={16} className="text-[#C6FF00]" /> {item}</li>
                  ))}
                </ul>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { k: 'Active Members', v: '184', c: 'text-[#C6FF00]' },
                  { k: 'Due Today', v: '7', c: 'text-amber-300' },
                  { k: 'Expired', v: '5', c: 'text-red-400' },
                  { k: 'This Month', v: '₹1,48,500', c: 'text-[#C6FF00]' },
                ].map((x) => (
                  <div key={x.k} className="rounded-2xl bg-black/50 border border-white/8 p-5">
                    <p className="text-xs text-zinc-400">{x.k}</p>
                    <p className={`text-2xl font-black mt-1 ${x.c}`}>{x.v}</p>
                  </div>
                ))}
              </div>
            </>
          )}

          {showcaseTab === 'whatsapp' && (
            <>
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#25D366]/15 text-[#25D366] text-xs font-bold">
                  <MessageCircle size={13} /> Fee Recovery Engine
                </span>
                <h3 className="text-2xl sm:text-3xl font-black text-white">Collect overdue fees with one tap</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Stop awkward follow-ups. GymDesk automatically surfaces members expiring in 3 days or overdue, pre-fills their WhatsApp reminder, and issues branded receipts on payment.
                </p>
                <ul className="space-y-2.5 text-sm text-zinc-200">
                  {['Exact ₹ amount, plan & expiry pre-filled', 'Mark Paid with UPI, Cash, or Card', 'Printable PDF receipt + WhatsApp share'].map((item) => (
                    <li key={item} className="flex items-center gap-2.5"><Check size={16} className="text-[#C6FF00]" /> {item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-[#0D1A12] border border-[#25D366]/30 p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#25D366]">WhatsApp Preview</span>
                  <span className="text-zinc-400">+91 98765 43210</span>
                </div>
                <div className="p-4 rounded-2xl rounded-tl-none bg-[#163020] text-sm text-zinc-100 leading-relaxed">
                  Hi Rohan, your 3 Months membership at Iron Pulse Fitness expires on 30/12/2026. Please renew to continue your workouts. Fee: ₹2,700. Thank you!
                </div>
                <div className="flex justify-end">
                  <span className="px-3 py-1.5 rounded-xl bg-[#25D366] text-[#0A0A0A] text-xs font-extrabold">
                    Sent in 1 Tap
                  </span>
                </div>
              </div>
            </>
          )}

          {showcaseTab === 'kiosk' && (
            <>
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] text-xs font-bold">
                  <ScanLine size={13} /> Full-Screen Kiosk
                </span>
                <h3 className="text-2xl sm:text-3xl font-black text-white">Stop unpaid entries instantly</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Turn any spare tablet or phone at your front desk into a modern check-in kiosk. Members enter their phone number on a big keypad and get instant visual verification.
                </p>
                <ul className="space-y-2.5 text-sm text-zinc-200">
                  {['Green welcome screen with photo & days left', 'Red alert showing exact ₹ fee due if expired', 'Auto-resets in 4 seconds for the next member'].map((item) => (
                    <li key={item} className="flex items-center gap-2.5"><Check size={16} className="text-[#C6FF00]" /> {item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-[#0B2E13] border-2 border-green-500/50 p-8 text-center space-y-2">
                <div className="w-14 h-14 rounded-full bg-green-500 text-black mx-auto flex items-center justify-center mb-3">
                  <CheckCircle2 size={32} />
                </div>
                <p className="text-2xl font-black text-white">Welcome Aarav!</p>
                <p className="text-lg font-bold text-green-300">42 days left</p>
                <p className="text-xs text-green-200/70">Attendance logged automatically</p>
              </div>
            </>
          )}

          {showcaseTab === 'member' && (
            <>
              <div className="space-y-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] text-xs font-bold">
                  <Smartphone size={13} /> Passwordless Member Portal
                </span>
                <h3 className="text-2xl sm:text-3xl font-black text-white">Give every member their own app</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  No sign-up friction. Members simply enter your 6-character Gym Code and phone number to view their membership ring, attendance calendar, payment history, and today's workout.
                </p>
                <ul className="space-y-2.5 text-sm text-zinc-200">
                  {['Circular "days left" countdown ring', 'Monthly attendance calendar & today\'s workout', 'Direct "Renew on WhatsApp" button'].map((item) => (
                    <li key={item} className="flex items-center gap-2.5"><Check size={16} className="text-[#C6FF00]" /> {item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-black/60 border border-white/10 p-6 flex flex-col items-center text-center">
                <div className="w-28 h-28 rounded-full border-[8px] border-[#C6FF00] flex flex-col items-center justify-center mb-4">
                  <span className="text-3xl font-black text-[#C6FF00] leading-none">42</span>
                  <span className="text-[10px] font-bold uppercase text-zinc-300 mt-1">Days Left</span>
                </div>
                <p className="text-sm font-bold text-white">Today: Push Day (Chest & Shoulders)</p>
                <p className="text-xs text-zinc-400 mt-1">Trainer: Vikram Rathore • 18 check-ins this month</p>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 sm:py-24 bg-[#0D0D0D] border-y border-white/6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C6FF00] mb-3">Platform Capabilities</p>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
              Built to Stop Leakage & Save Hours
            </h2>
            <p className="text-zinc-400 mt-3 text-sm sm:text-base">
              Everything a modern Indian gym needs in one fast, reliable cloud platform.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => (
              <div key={f.title} className="glass-card glass-card-hover rounded-2xl p-6">
                <div className="w-11 h-11 rounded-xl bg-[#C6FF00]/12 border border-[#C6FF00]/25 text-[#C6FF00] flex items-center justify-center mb-4">
                  <f.icon size={21} />
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing (Monthly Plans Only) */}
      <section id="pricing" className="py-20 sm:py-24 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C6FF00] mb-3">Simple Pricing</p>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
            One Recovered Renewal Pays For The Month
          </h2>
          <p className="text-zinc-400 mt-3 text-sm sm:text-base">
            14-day free trial included. Zero setup charges. Cancel anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {/* Basic */}
          <div className="glass-card rounded-3xl p-7 sm:p-8 flex flex-col">
            <p className="text-sm font-bold text-zinc-300 uppercase tracking-wider">Basic</p>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-5xl font-black text-white">₹499</span>
              <span className="text-zinc-400 text-sm font-medium">/month</span>
            </div>
            <p className="text-xs text-zinc-500 mt-1">Billed monthly</p>
            <ul className="mt-7 space-y-3 text-sm text-zinc-200 flex-1">
              {[
                'Up to 100 active members',
                'WhatsApp fee reminders & receipts',
                'Full-screen Check-in Desk kiosk',
                'Member App (Gym Code + Phone)',
                '3 ready-made 6-day workout plans',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check size={17} className="text-[#C6FF00] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onStartTrial('basic')}
              className="mt-8 w-full py-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white font-bold text-sm transition-colors"
            >
              Start Basic Free Trial
            </button>
          </div>

          {/* Pro */}
          <div className="relative rounded-3xl p-7 sm:p-8 flex flex-col bg-gradient-to-b from-[#C6FF00]/14 via-[#141414] to-[#111111] border-2 border-[#C6FF00] shadow-[0_0_50px_-14px_rgba(198,255,0,0.45)]">
            <span className="absolute -top-3.5 right-6 inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-[#C6FF00] text-[#0A0A0A] text-[11px] font-black uppercase tracking-wider">
              <Star size={12} fill="currentColor" /> Most Popular
            </span>
            <p className="text-sm font-bold text-[#C6FF00] uppercase tracking-wider">Pro</p>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="text-5xl font-black text-white">₹999</span>
              <span className="text-zinc-400 text-sm font-medium">/month</span>
            </div>
            <p className="text-xs text-zinc-400 mt-1">Billed monthly</p>
            <ul className="mt-7 space-y-3 text-sm text-white flex-1">
              {[
                'Unlimited members',
                'Trainers management & member assignment',
                'Full Income Reports & payment mode split',
                'WhatsApp fee reminders & branded receipts',
                'Check-in Desk kiosk + Member App',
                'Priority WhatsApp support',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check size={17} className="text-[#C6FF00] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => onStartTrial('pro')}
              className="mt-8 w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm transition-all lime-glow"
            >
              Start Pro Free Trial
            </button>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section id="compare" className="py-20 bg-[#0D0D0D] border-y border-white/6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C6FF00] mb-3">Why Switch</p>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
              GymDesk vs Paper & Excel
            </h2>
          </div>

          <div className="glass-card rounded-3xl overflow-hidden">
            <div className="grid grid-cols-12 px-5 py-4 bg-white/[0.03] border-b border-white/8 text-xs font-bold uppercase tracking-wider text-zinc-400">
              <div className="col-span-6">Feature</div>
              <div className="col-span-3 text-center text-[#C6FF00]">GymDesk</div>
              <div className="col-span-3 text-center">Register / Excel</div>
            </div>
            {COMPARISON_ROWS.map((row) => (
              <div key={row.feature} className="grid grid-cols-12 px-5 py-3.5 border-b border-white/5 last:border-b-0 items-center text-sm">
                <div className="col-span-6 text-zinc-200 font-medium text-xs sm:text-sm">{row.feature}</div>
                <div className="col-span-3 flex justify-center">
                  {row.gymdesk ? (
                    <span className="w-6 h-6 rounded-full bg-[#C6FF00]/15 text-[#C6FF00] flex items-center justify-center"><Check size={14} strokeWidth={3} /></span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-white/5 text-zinc-500 flex items-center justify-center"><X size={14} /></span>
                  )}
                </div>
                <div className="col-span-3 flex justify-center">
                  {row.traditional ? (
                    <span className="w-6 h-6 rounded-full bg-red-500/15 text-red-400 flex items-center justify-center"><Check size={14} /></span>
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-white/5 text-zinc-600 flex items-center justify-center"><X size={14} /></span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C6FF00] mb-3">Trusted Across India</p>
          <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
            Loved by Real Gym Owners
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="glass-card rounded-2xl p-6 flex flex-col">
              <div className="flex gap-1 text-[#C6FF00] mb-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={15} fill="currentColor" />
                ))}
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed flex-1">"{t.quote}"</p>
              <div className="mt-5 pt-4 border-t border-white/8 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-sm text-white">{t.name}</p>
                  <p className="text-xs text-zinc-400">{t.gym}, {t.city}</p>
                </div>
                <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#C6FF00]/12 text-[#C6FF00] border border-[#C6FF00]/25 whitespace-nowrap">
                  {t.metric}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="py-20 bg-[#0D0D0D] border-t border-white/6">
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#C6FF00] mb-3">FAQ</p>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="glass-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-bold text-sm sm:text-base text-white">{item.q}</span>
                    <ChevronDown
                      size={18}
                      className={`text-[#C6FF00] shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-zinc-400 leading-relaxed border-t border-white/5 pt-3">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Android APK Download Section */}
      <section id="download-app" className="py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="glass-card rounded-3xl p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center border border-[#C6FF00]/20">
          {/* Left: Info + Direct APK Download Button */}
          <div className="lg:col-span-7 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#C6FF00]/12 border border-[#C6FF00]/30 text-[#C6FF00] text-xs font-bold">
              <Smartphone size={14} /> ANDROID APK • v1.0 (4.8 MB)
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight leading-none">
              Download <span className="text-[#C6FF00]">GymDesk</span> Android App
            </h2>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-xl">
              Manage members, send WhatsApp fee reminders, collect UPI payments, and run the Check-in Desk kiosk right from your Android phone — fast, full-screen, and synced with your cloud data.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {[
                { step: '1', title: 'Download APK', desc: 'Tap the button below (4.8 MB).' },
                { step: '2', title: 'Allow Install', desc: 'Permit installs from your browser.' },
                { step: '3', title: 'Open & Login', desc: 'Sign in as Owner or Member.' },
              ].map((s) => (
                <div key={s.step} className="rounded-2xl bg-black/45 border border-white/8 p-3.5">
                  <span className="inline-flex w-6 h-6 rounded-lg bg-[#C6FF00] text-[#0A0A0A] text-xs font-black items-center justify-center mb-2">
                    {s.step}
                  </span>
                  <p className="text-xs font-bold text-white">{s.title}</p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{s.desc}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
              <a
                href="/GymDesk.apk"
                download="GymDesk.apk"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm sm:text-base lime-glow transition-all"
              >
                <Download size={18} strokeWidth={2.6} />
                Download GymDesk.apk
              </a>
              <PWAInstallButton />
            </div>
            <p className="text-[11px] text-zinc-500">
              Works on Android 8.0+ • Same Supabase cloud data as the web app
            </p>
          </div>

          {/* Right: Android Phone Preview Card */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-64 rounded-[2.5rem] p-3 bg-[#161616] border-2 border-white/15 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.9)]">
              <div className="rounded-[2rem] bg-[#0A0A0A] border border-white/10 p-6 text-center space-y-4">
                <div className="w-16 h-1.5 rounded-full bg-white/10 mx-auto" />
                <img
                  src="/icon.svg"
                  alt="GymDesk App Icon"
                  className="w-24 h-24 mx-auto rounded-3xl shadow-[0_0_40px_-8px_rgba(198,255,0,0.5)]"
                />
                <div>
                  <p className="text-xl font-black text-white">
                    Gym<span className="text-[#C6FF00]">Desk</span>
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-0.5">Gym Management App</p>
                </div>
                <div className="space-y-2 pt-2 text-left">
                  {[
                    'Instant Owner Dashboard',
                    'Member Pass & Days Ring',
                    'WhatsApp Fee Reminders',
                    'Full-Screen Check-in Kiosk',
                  ].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-[11px] text-zinc-200 bg-white/[0.03] border border-white/6 px-3 py-2 rounded-xl">
                      <Check size={13} className="text-[#C6FF00] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final SaaS CTA Banner */}
      <section className="py-16 sm:py-20 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#C6FF00]/18 via-[#141414] to-[#0E0E0E] border border-[#C6FF00]/35 p-8 sm:p-14 text-center">
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[500px] h-[260px] bg-[#C6FF00]/18 blur-[110px] pointer-events-none" />
          <div className="relative max-w-2xl mx-auto space-y-5">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#C6FF00]">
              <Zap size={13} fill="currentColor" /> Launch Today
            </p>
            <h2 className="font-display text-4xl sm:text-6xl font-extrabold uppercase tracking-tight leading-none">
              Ready to Grow Your Gym Revenue?
            </h2>
            <p className="text-sm sm:text-base text-zinc-300">
              Start your 14-day free trial in 60 seconds. Load demo data and explore every feature risk-free.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => onStartTrial('pro')}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm sm:text-base lime-glow transition-all"
              >
                Start 14-Day Free Trial <ArrowRight size={18} />
              </button>
              <button
                type="button"
                onClick={() => onLogin('owner')}
                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/15 text-white font-bold text-sm sm:text-base transition-colors"
              >
                Owner Login
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          COMPLETE 4-COLUMN SAAS FOOTER
      ============================================================ */}
      <footer className="border-t border-white/10 bg-[#060606] pt-14 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/8">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <BrandLogo size="md" showTag />
              <p className="text-sm text-zinc-400 leading-relaxed max-w-xs">
                The all-in-one cloud operating system built for Indian gym owners, fitness studios, and personal trainers.
              </p>
              <div className="flex items-center gap-2 pt-1">
                <PWAInstallButton compact />
                <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] font-semibold text-zinc-300">
                  <Lock size={12} className="text-[#C6FF00]" /> Secured by Supabase
                </span>
              </div>
            </div>

            {/* Product */}
            <div className="lg:col-span-2 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-white">Product</p>
              <ul className="space-y-2.5 text-sm text-zinc-400">
                <li><a href="#features" className="hover:text-[#C6FF00] transition-colors">Features</a></li>
                <li><a href="#product" className="hover:text-[#C6FF00] transition-colors">Interactive Tour</a></li>
                <li><a href="#pricing" className="hover:text-[#C6FF00] transition-colors">Pricing</a></li>
                <li><a href="#download-app" className="hover:text-[#C6FF00] transition-colors">Android APK</a></li>
                <li><a href="#faq" className="hover:text-[#C6FF00] transition-colors">FAQ</a></li>
              </ul>
            </div>

            {/* Access / Portals */}
            <div className="lg:col-span-3 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-white">Portals & Access</p>
              <ul className="space-y-2.5 text-sm text-zinc-400">
                <li>
                  <button type="button" onClick={() => onStartTrial('pro')} className="hover:text-[#C6FF00] transition-colors">
                    Start 14-Day Free Trial
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLogin('owner')} className="hover:text-[#C6FF00] transition-colors">
                    Gym Owner Login
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onLogin('member')} className="hover:text-[#C6FF00] transition-colors">
                    Member Portal (Gym Code)
                  </button>
                </li>
                <li>
                  <a
                    href="/admin"
                    onClick={(e) => {
                      e.preventDefault();
                      window.history.pushState({}, '', '/admin');
                      window.dispatchEvent(new PopStateEvent('popstate'));
                    }}
                    className="hover:text-[#C6FF00] transition-colors"
                  >
                    Super Admin Console
                  </a>
                </li>
              </ul>
            </div>

            {/* Contact */}
            <div className="lg:col-span-3 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-white">Contact & Support</p>
              <ul className="space-y-2.5 text-sm text-zinc-400">
                <li className="flex items-center gap-2">
                  <Mail size={14} className="text-[#C6FF00] shrink-0" />
                  <a href="mailto:maajankiwebtech@gmail.com" className="hover:text-[#C6FF00] transition-colors">
                    maajankiwebtech@gmail.com
                  </a>
                </li>
                <li className="flex items-center gap-2">
                  <Phone size={14} className="text-[#C6FF00] shrink-0" />
                  <a href="tel:+919471273041" className="hover:text-[#C6FF00] transition-colors">
                    +91 94712 73041
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
            <p>© {new Date().getFullYear()} GymDesk SaaS. All rights reserved.</p>
            <div className="flex items-center gap-5">
              <span className="inline-flex items-center gap-1.5 text-zinc-400">
                <ShieldCheck size={13} className="text-[#C6FF00]" /> Multi-Tenant RLS Protected
              </span>
              <span className="inline-flex items-center gap-1.5 text-zinc-400">
                <Clock size={13} className="text-[#C6FF00]" /> 99.9% Uptime
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
