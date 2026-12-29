import React from 'react';
import { Printer, MessageCircle, CheckCircle2, X } from 'lucide-react';
import type { Gym, Member, Payment } from '../../types';
import { buildWhatsAppUrl, formatDateDDMMYYYY, formatIndianPhone, formatINR } from '../../utils/format';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  gym: Gym;
  member: Member | null;
  payment: Payment | null;
}

export function ReceiptModal({ open, onClose, gym, member, payment }: ReceiptModalProps) {
  if (!open || !member || !payment) return null;

  const waMessage = `Hi ${member.name}, thank you for your payment at ${gym.gym_name}! 💪\n\nReceipt No: ${payment.receipt_no}\nPlan: ${payment.plan}\nAmount Paid: ${formatINR(payment.amount)}\nMode: ${payment.mode}\nPaid On: ${formatDateDDMMYYYY(payment.paid_at)}\nValid Till: ${formatDateDDMMYYYY(payment.valid_till)}\n\nSee you at the gym!`;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
      <div className="fixed inset-0 no-print" onClick={onClose} />
      <div className="relative z-10 w-full max-w-md bg-[#111111] border border-white/15 rounded-3xl overflow-hidden shadow-2xl print-only-receipt">
        <button
          type="button"
          onClick={onClose}
          className="no-print absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center"
        >
          <X size={16} />
        </button>

        {/* Receipt Header */}
        <div className="bg-gradient-to-br from-[#C6FF00]/20 via-[#161616] to-[#111111] p-6 border-b border-white/10 text-center">
          {gym.logo_url ? (
            <img src={gym.logo_url} alt={gym.gym_name} className="w-14 h-14 rounded-2xl object-cover mx-auto mb-3 border border-white/20" />
          ) : (
            <div className="w-12 h-12 rounded-2xl bg-[#C6FF00] text-[#0A0A0A] font-black text-xl flex items-center justify-center mx-auto mb-3">
              {gym.gym_name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <h2 className="text-xl font-black text-white">{gym.gym_name}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">{gym.city} • {formatIndianPhone(gym.phone)}</p>
          <div className="inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full bg-[#C6FF00]/15 border border-[#C6FF00]/30 text-[#C6FF00] text-xs font-bold">
            <CheckCircle2 size={13} /> Payment Receipt
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between text-xs pb-3 border-b border-dashed border-white/15">
            <span className="text-zinc-400">Receipt No</span>
            <span className="font-mono font-bold text-white">{payment.receipt_no}</span>
          </div>

          <div className="space-y-2.5 text-sm">
            {[
              { label: 'Member Name', value: member.name },
              { label: 'Phone', value: formatIndianPhone(member.phone) },
              { label: 'Membership Plan', value: payment.plan },
              { label: 'Payment Mode', value: payment.mode },
              { label: 'Date Paid', value: formatDateDDMMYYYY(payment.paid_at) },
              { label: 'Valid Till', value: formatDateDDMMYYYY(payment.valid_till), highlight: true },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-4">
                <span className="text-zinc-400 text-xs">{row.label}</span>
                <span className={`font-semibold text-right ${row.highlight ? 'text-[#C6FF00]' : 'text-white'}`}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 p-4 rounded-2xl bg-[#C6FF00]/10 border border-[#C6FF00]/30 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-200">Total Paid</span>
            <span className="text-2xl font-black text-[#C6FF00]">{formatINR(payment.amount)}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 no-print">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white text-xs font-bold transition-colors"
            >
              <Printer size={15} /> Print / PDF
            </button>
            <a
              href={buildWhatsAppUrl(member.phone, waMessage)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 py-3 rounded-xl bg-[#25D366] hover:bg-[#22c35e] text-[#0A0A0A] text-xs font-extrabold transition-colors"
            >
              <MessageCircle size={15} /> Send WhatsApp
            </a>
          </div>

          <p className="text-center text-[10px] text-zinc-500 pt-1">
            Computer-generated receipt by GymDesk • Gym Code: {gym.gym_code}
          </p>
        </div>
      </div>
    </div>
  );
}
