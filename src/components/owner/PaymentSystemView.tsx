import React, { useState } from 'react';
import { QrCode, Upload, Save, Loader2, Copy, Trash2, Smartphone, CheckCircle2 } from 'lucide-react';
import { supabase } from '../../config/supabase';
import type { Gym } from '../../types';
import { useToast } from '../ui/Toast';
import { uploadGymMedia } from '../../utils/storage';

interface PaymentSystemViewProps {
  gym: Gym;
  onGymUpdated: () => Promise<void>;
}

export function PaymentSystemView({ gym, onGymUpdated }: PaymentSystemViewProps) {
  const [upiId, setUpiId] = useState(gym.upi_id || '');
  const [qrCodeUrl, setQrCodeUrl] = useState(gym.qr_code_url || '');
  const [paymentNote, setPaymentNote] = useState(
    gym.payment_note || 'Scan QR or pay to the UPI ID above, then share the screenshot on WhatsApp.'
  );
  const [uploadingQr, setUploadingQr] = useState(false);
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('QR code image must be under 5 MB.', 'error');
      return;
    }

    setUploadingQr(true);
    try {
      const url = await uploadGymMedia(file, 'qrcodes', gym.id);
      setQrCodeUrl(url);
      showToast('QR code uploaded! Click "Save Payment System" to publish.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to upload QR code.', 'error');
    } finally {
      setUploadingQr(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { error } = await supabase
        .from('gyms')
        .update({
          upi_id: upiId.trim() || null,
          qr_code_url: qrCodeUrl || null,
          payment_note: paymentNote.trim() || null,
        })
        .eq('id', gym.id);

      if (error) {
        if (error.message.toLowerCase().includes('column') && error.message.toLowerCase().includes('does not exist')) {
          throw new Error('Please run the ALTER TABLE SQL snippet in Supabase to add upi_id, qr_code_url & payment_note columns.');
        }
        throw error;
      }

      showToast('Payment System saved! Members can now see your UPI & QR code.', 'success');
      await onGymUpdated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save Payment System.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const copyUpi = async () => {
    if (!upiId.trim()) return;
    try {
      await navigator.clipboard.writeText(upiId.trim());
      showToast('UPI ID copied!', 'success');
    } catch {
      showToast(`UPI ID: ${upiId.trim()}`, 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Payment System</h1>
        <p className="text-xs text-zinc-400">
          Save your own UPI ID and QR code so gym members can pay membership fees directly to you.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form */}
        <form onSubmit={handleSave} className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Your UPI ID</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                placeholder="e.g. ironpulse@okaxis or 9876543210@ybl"
                className="flex-1 px-4 py-3 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm font-mono text-white placeholder:text-zinc-600"
              />
              {upiId.trim() && (
                <button
                  type="button"
                  onClick={copyUpi}
                  className="px-3.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-zinc-200 flex items-center justify-center"
                  title="Copy UPI ID"
                >
                  <Copy size={16} />
                </button>
              )}
            </div>
            <p className="text-[11px] text-zinc-500 mt-1">
              Supports Google Pay, PhonePe, Paytm, BHIM & all Indian UPI apps.
            </p>
          </div>

          {/* QR Code Upload */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-2">UPI QR Code Image</label>
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-4 rounded-2xl bg-black/40 border border-dashed border-white/15">
              {qrCodeUrl ? (
                <div className="relative w-32 h-32 rounded-2xl overflow-hidden bg-white p-1.5 shrink-0">
                  <img src={qrCodeUrl} alt="Gym UPI QR Code" className="w-full h-full object-contain" />
                </div>
              ) : (
                <div className="w-32 h-32 rounded-2xl bg-white/[0.04] border border-white/10 flex flex-col items-center justify-center text-zinc-500 shrink-0">
                  <QrCode size={32} className="mb-1 text-zinc-600" />
                  <span className="text-[10px]">No QR yet</span>
                </div>
              )}

              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] text-xs font-extrabold cursor-pointer transition-colors">
                    {uploadingQr ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                    {uploadingQr ? 'Uploading...' : qrCodeUrl ? 'Replace QR Code' : 'Upload QR Code'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleQrUpload}
                      className="hidden"
                      disabled={uploadingQr}
                    />
                  </label>
                  {qrCodeUrl && (
                    <button
                      type="button"
                      onClick={() => setQrCodeUrl('')}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-red-500/12 hover:bg-red-500/20 text-red-400 text-xs font-bold"
                    >
                      <Trash2 size={13} /> Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-zinc-500 leading-relaxed">
                  Upload a clear PNG/JPG screenshot of your GPay, PhonePe, Paytm or bank QR code (stored securely in Supabase Storage).
                </p>
              </div>
            </div>
          </div>

          {/* Payment Instructions */}
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1.5">Instructions for Members</label>
            <textarea
              rows={2}
              value={paymentNote}
              onChange={(e) => setPaymentNote(e.target.value)}
              placeholder="Pay via UPI and share screenshot on WhatsApp."
              className="w-full px-4 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-xs text-white placeholder:text-zinc-600"
            />
          </div>

          <button
            type="submit"
            disabled={saving || uploadingQr}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm lime-glow disabled:opacity-60"
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Payment System
          </button>
        </form>

        {/* Live Member App Preview */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-[#C6FF00] flex items-center gap-1.5">
              <Smartphone size={14} /> Member App Preview
            </p>
            {(upiId.trim() || qrCodeUrl) && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400">
                <CheckCircle2 size={12} /> Ready
              </span>
            )}
          </div>

          <div className="rounded-2xl bg-black/55 border border-white/10 p-5 text-center space-y-3.5">
            <div>
              <p className="text-sm font-black text-white">{gym.gym_name}</p>
              <p className="text-[11px] text-zinc-400">Direct Fee Payment</p>
            </div>

            {qrCodeUrl ? (
              <div className="w-44 h-44 mx-auto rounded-2xl bg-white p-2.5 shadow-xl">
                <img src={qrCodeUrl} alt="Preview QR" className="w-full h-full object-contain" />
              </div>
            ) : (
              <div className="w-44 h-44 mx-auto rounded-2xl bg-white/[0.03] border border-dashed border-white/15 flex flex-col items-center justify-center text-zinc-500">
                <QrCode size={42} className="mb-2 text-zinc-600" />
                <span className="text-xs">Upload QR to preview</span>
              </div>
            )}

            {upiId.trim() ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#C6FF00]/12 border border-[#C6FF00]/30 text-[#C6FF00] font-mono text-xs font-bold">
                {upiId.trim()}
              </div>
            ) : (
              <p className="text-xs text-zinc-500">Enter your UPI ID on the left</p>
            )}

            {paymentNote.trim() && (
              <p className="text-[11px] text-zinc-400 leading-relaxed">{paymentNote.trim()}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
