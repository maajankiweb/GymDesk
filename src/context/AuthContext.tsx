import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured, SUPER_ADMIN_EMAIL } from '../config/supabase';
import type { Gym, PlanTier } from '../types';
import { generateGymCode, getSafePlanPrices } from '../utils/format';
import { DEFAULT_WORKOUT_TEMPLATES } from '../utils/workoutTemplates';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  gym: Gym | null;
  isSuperAdmin: boolean;
  loading: boolean;
  dbReady: boolean | null;
  dbError: string;
  checkDatabase: () => Promise<boolean>;
  refreshGym: () => Promise<void>;
  signOut: () => Promise<void>;
  signUpOwner: (payload: {
    owner_name: string;
    gym_name: string;
    city: string;
    phone: string;
    email: string;
    password: string;
    plan: PlanTier;
  }) => Promise<void>;
  signInOwner: (email: string, password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [gym, setGym] = useState<Gym | null>(null);
  const [loading, setLoading] = useState(true);
  const [dbReady, setDbReady] = useState<boolean | null>(null);
  const [dbError, setDbError] = useState('');

  const isSuperAdmin = (user?.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase();

  const checkDatabase = useCallback(async (): Promise<boolean> => {
    if (!isSupabaseConfigured()) {
      setDbReady(false);
      setDbError('Supabase URL and Anon Key are not configured yet in src/config/supabase.ts.');
      return false;
    }

    try {
      const { error } = await supabase.from('gyms').select('id').limit(1);
      if (error) {
        const msg = error.message || '';
        const code = (error as { code?: string }).code || '';
        if (
          code === '42P01' ||
          code === 'PGRST205' ||
          msg.toLowerCase().includes('does not exist') ||
          msg.toLowerCase().includes('could not find the table') ||
          msg.toLowerCase().includes('schema cache')
        ) {
          setDbReady(false);
          setDbError(`Required tables are missing in your Supabase project (${msg}).`);
          return false;
        }
        // Network or permission error — still report clearly if it's invalid URL/key
        if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('invalid api key')) {
          setDbReady(false);
          setDbError(`Could not connect to Supabase: ${msg}`);
          return false;
        }
      }
      setDbReady(true);
      setDbError('');
      return true;
    } catch (err) {
      setDbReady(false);
      setDbError(err instanceof Error ? err.message : 'Unable to reach Supabase database.');
      return false;
    }
  }, []);

  const ensureDefaultWorkouts = useCallback(async (gymId: string) => {
    const { count } = await supabase
      .from('workout_plans')
      .select('id', { count: 'exact', head: true })
      .eq('gym_id', gymId);

    if (!count || count === 0) {
      await supabase.from('workout_plans').insert(
        DEFAULT_WORKOUT_TEMPLATES.map((tpl) => ({
          gym_id: gymId,
          name: tpl.name,
          description: tpl.description,
          schedule: tpl.schedule,
        }))
      );
    }
  }, []);

  const fetchGymForUser = useCallback(
    async (u: User | null) => {
      if (!u || (u.email || '').toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase()) {
        setGym(null);
        return;
      }

      const { data, error } = await supabase
        .from('gyms')
        .select('*')
        .eq('owner_id', u.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error loading gym:', error);
        return;
      }

      if (data) {
        const normalized: Gym = {
          ...(data as Gym),
          plan_prices: getSafePlanPrices((data as Gym).plan_prices),
        };
        setGym(normalized);
        await ensureDefaultWorkouts(normalized.id);
      } else {
        setGym(null);
      }
    },
    [ensureDefaultWorkouts]
  );

  const refreshGym = useCallback(async () => {
    if (user) await fetchGymForUser(user);
  }, [user, fetchGymForUser]);

  useEffect(() => {
    let active = true;

    const init = async () => {
      setLoading(true);
      const ready = await checkDatabase();
      if (!active) return;

      if (!ready) {
        setLoading(false);
        return;
      }

      const { data } = await supabase.auth.getSession();
      if (!active) return;

      setSession(data.session);
      setUser(data.session?.user ?? null);
      if (data.session?.user) {
        await fetchGymForUser(data.session.user);
      }
      setLoading(false);
    };

    init();

    if (!isSupabaseConfigured()) return;

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        await fetchGymForUser(nextSession.user);
      } else {
        setGym(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [checkDatabase, fetchGymForUser]);

  const signUpOwner = async (payload: {
    owner_name: string;
    gym_name: string;
    city: string;
    phone: string;
    email: string;
    password: string;
    plan: PlanTier;
  }) => {
    const email = payload.email.trim().toLowerCase();
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password: payload.password,
      options: {
        data: {
          owner_name: payload.owner_name.trim(),
          gym_name: payload.gym_name.trim(),
        },
      },
    });

    if (authError) throw new Error(authError.message);
    if (!authData.user) throw new Error('Account could not be created. Please try again.');

    const trialEnds = new Date();
    trialEnds.setDate(trialEnds.getDate() + 14);

    // Try up to 5 times in the rare case of a gym_code collision
    let createdGym: Gym | null = null;
    let lastError = '';

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = generateGymCode(payload.gym_name);
      const { data: gymRow, error: gymError } = await supabase
        .from('gyms')
        .insert({
          owner_id: authData.user.id,
          owner_name: payload.owner_name.trim(),
          gym_name: payload.gym_name.trim(),
          city: payload.city.trim(),
          phone: payload.phone.trim(),
          email,
          plan: payload.plan,
          status: 'trial',
          trial_ends_at: trialEnds.toISOString(),
          gym_code: code,
          plan_prices: getSafePlanPrices(),
        })
        .select('*')
        .single();

      if (!gymError && gymRow) {
        createdGym = {
          ...(gymRow as Gym),
          plan_prices: getSafePlanPrices((gymRow as Gym).plan_prices),
        };
        break;
      }
      lastError = gymError?.message || 'Could not create gym profile.';
    }

    if (!createdGym) throw new Error(lastError);

    setGym(createdGym);
    await ensureDefaultWorkouts(createdGym.id);
  };

  const signInOwner = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) throw new Error(error.message);
    if (data.user) {
      await fetchGymForUser(data.user);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setGym(null);
    setUser(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        gym,
        isSuperAdmin,
        loading,
        dbReady,
        dbError,
        checkDatabase,
        refreshGym,
        signOut,
        signUpOwner,
        signInOwner,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
