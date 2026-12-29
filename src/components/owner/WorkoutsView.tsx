import React, { useState } from 'react';
import { Dumbbell, Pencil, Loader2, CalendarDays } from 'lucide-react';
import { supabase } from '../../config/supabase';
import type { WorkoutPlan, WorkoutSchedule } from '../../types';
import { Modal } from '../ui/Common';
import { useToast } from '../ui/Toast';

const DAYS: Array<keyof WorkoutSchedule> = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

interface WorkoutsViewProps {
  workoutPlans: WorkoutPlan[];
  onRefresh: () => Promise<void>;
}

export function WorkoutsView({ workoutPlans, onRefresh }: WorkoutsViewProps) {
  const [editing, setEditing] = useState<WorkoutPlan | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [schedule, setSchedule] = useState<WorkoutSchedule>({
    Monday: '',
    Tuesday: '',
    Wednesday: '',
    Thursday: '',
    Friday: '',
    Saturday: '',
  });
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  const openEdit = (wp: WorkoutPlan) => {
    setEditing(wp);
    setName(wp.name);
    setDescription(wp.description);
    setSchedule({
      Monday: wp.schedule?.Monday || '',
      Tuesday: wp.schedule?.Tuesday || '',
      Wednesday: wp.schedule?.Wednesday || '',
      Thursday: wp.schedule?.Thursday || '',
      Friday: wp.schedule?.Friday || '',
      Saturday: wp.schedule?.Saturday || '',
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('workout_plans')
        .update({ name: name.trim(), description: description.trim(), schedule })
        .eq('id', editing.id);

      if (error) throw error;
      showToast(`${name.trim()} plan updated!`, 'success');
      setEditing(null);
      await onRefresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update plan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-white">Workout Plans</h1>
        <p className="text-xs text-zinc-400">6-day weekly splits shown inside your members' Member App.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {workoutPlans.map((wp) => (
          <div key={wp.id} className="glass-card rounded-3xl p-5 flex flex-col">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#C6FF00]/12 border border-[#C6FF00]/25 text-[#C6FF00] flex items-center justify-center shrink-0">
                  <Dumbbell size={18} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">{wp.name}</h3>
                  <p className="text-[11px] text-[#C6FF00] font-semibold flex items-center gap-1">
                    <CalendarDays size={11} /> 6-Day Weekly Split
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openEdit(wp)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-bold text-white transition-colors"
              >
                <Pencil size={12} /> Edit
              </button>
            </div>

            <p className="text-xs text-zinc-400 mb-4 leading-relaxed">{wp.description}</p>

            <div className="space-y-2 flex-1">
              {DAYS.map((day) => (
                <div key={day} className="p-2.5 rounded-xl bg-black/40 border border-white/6">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#C6FF00]">{day}</p>
                  <p className="text-xs text-zinc-200 mt-0.5 leading-snug">{wp.schedule?.[day] || 'Rest / Active Recovery'}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Edit ${editing?.name || ''} Plan`}
        subtitle="Customize the 6-day weekly split. Updates immediately in the Member App."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Plan Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-sm text-white"
            />
          </div>

          <div className="space-y-2.5 pt-1">
            {DAYS.map((day) => (
              <div key={day}>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#C6FF00] mb-1">{day}</label>
                <textarea
                  rows={2}
                  value={schedule[day]}
                  onChange={(e) => setSchedule((prev) => ({ ...prev, [day]: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/12 focus:border-[#C6FF00] focus:outline-none text-xs text-white"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-[#C6FF00] hover:bg-[#d4ff33] text-[#0A0A0A] font-extrabold text-sm flex items-center justify-center gap-2"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            Save Workout Plan
          </button>
        </form>
      </Modal>
    </div>
  );
}
