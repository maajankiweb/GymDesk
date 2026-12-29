import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Phone, Award, Users, Loader2, MessageCircle } from 'lucide-react';
import { supabase } from '../../config/supabase';
import type { Gym, Member, Trainer } from '../../types';
import { MemberAvatar, Modal } from '../ui/Common';
import { useToast } from '../ui/Toast';
import { buildWhatsAppUrl, formatIndianPhone } from '../../utils/format';

interface TrainersViewProps {
  gym: Gym;
  trainers: Trainer[];
  members: Member[];
  onRefresh: () => Promise<void>;
}

export function TrainersView({ gym, trainers, members, onRefresh }: TrainersViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Trainer | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [speciality, setSpeciality] = useState('');
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  const openAdd = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setSpeciality('');
    setModalOpen(true);
  };

  const openEdit = (t: Trainer) => {
    setEditing(t);
    setName(t.name);
    setPhone(t.phone);
    setSpeciality(t.speciality);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        gym_id: gym.id,
        name: name.trim(),
        phone: phone.replace(/\D/g, '').slice(-10),
        speciality: speciality.trim(),
      };

      if (editing) {
        const { error } = await supabase.from('trainers').update(payload).eq('id', editing.id);
        if (error) throw error;
        showToast('Trainer updated!', 'success');
      } else {
        const { error } = await supabase.from('trainers').insert(payload);
        if (error) throw error;
        showToast('Trainer added!', 'success');
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save trainer.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (t: Trainer) => {
    if (!window.confirm(`Remove trainer ${t.name}? Members assigned to them will remain active.`)) return;
    try {
      const { error } = await supabase.from('trainers').delete().eq('id', t.id);
      if (error) throw error;
      showToast('Trainer removed.', 'info');
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete trainer.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-white">Trainers</h1>
          <p className="text-xs text-zinc-400">Manage coaches and view members assigned to each.</p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm lime-glow"
        >
          <Plus size={17} strokeWidth={2.8} /> Add Trainer
        </button>
      </div>

      {trainers.length === 0 ? (
        <div className="glass-card rounded-3xl p-12 text-center">
          <p className="text-sm font-bold text-zinc-300">No trainers added yet.</p>
          <p className="text-xs text-zinc-500 mt-1">Add your gym coaches or load demo data from Settings.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trainers.map((t) => {
            const assigned = members.filter((m) => m.trainer_id === t.id);
            return (
              <div key={t.id} className="glass-card rounded-3xl p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <MemberAvatar name={t.name} size="lg" />
                    <div>
                      <h3 className="text-base font-bold text-white">{t.name}</h3>
                      <p className="text-xs text-[#C6FF00] font-semibold flex items-center gap-1 mt-0.5">
                        <Award size={12} /> {t.speciality || 'General Fitness'}
                      </p>
                      <p className="text-xs text-zinc-400 flex items-center gap-1 mt-1">
                        <Phone size={12} /> {formatIndianPhone(t.phone)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {t.phone && (
                      <a
                        href={buildWhatsAppUrl(t.phone, `Hi ${t.name}, message from ${gym.gym_name}.`)}
                        target="_blank"
                        rel="noreferrer"
                        className="w-8 h-8 rounded-lg bg-[#25D366]/15 text-[#25D366] flex items-center justify-center"
                        title="WhatsApp"
                      >
                        <MessageCircle size={14} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="w-8 h-8 rounded-lg bg-white/8 hover:bg-white/14 text-zinc-200 flex items-center justify-center"
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(t)}
                      className="w-8 h-8 rounded-lg bg-red-500/12 hover:bg-red-500/20 text-red-400 flex items-center justify-center"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/8">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2.5">
                    <Users size={13} className="text-[#C6FF00]" /> Assigned Members ({assigned.length})
                  </p>
                  {assigned.length === 0 ? (
                    <p className="text-xs text-zinc-500">No members assigned yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {assigned.map((m) => (
                        <span key={m.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-200">
                          {m.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Trainer' : 'Add New Trainer'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Trainer Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Vikram Rathore"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Phone (+91)</label>
            <input
              type="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="9876543210"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Speciality</label>
            <input
              type="text"
              value={speciality}
              onChange={(e) => setSpeciality(e.target.value)}
              placeholder="Strength & Fat Loss"
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {editing ? 'Update Trainer' : 'Save Trainer'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
