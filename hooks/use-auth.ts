"use client";

import { useEffect, useMemo, useState } from "react";
import { Provider, User } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => subscription.subscription.unsubscribe();
  }, []);

  async function signUp(payload: { name: string; email: string; password: string }) {
    if (!supabase) {
      return { error: "Supabase is not configured.", user: null };
    }

    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          full_name: payload.name,
        },
      },
    });

    return { error: error?.message ?? null, user: data.user ?? null };
  }

  async function signIn(payload: { email: string; password: string }) {
    if (!supabase) {
      return { error: "Supabase is not configured." };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: payload.email,
      password: payload.password,
    });

    return { error: error?.message ?? null };
  }

  async function signInWithOAuth(provider: Provider) {
    if (!supabase) {
      return { error: "Supabase is not configured." };
    }

    const redirectTo = typeof window !== "undefined" ? window.location.origin : undefined;
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo,
      },
    });

    return { error: error?.message ?? null };
  }

  async function resetPassword(email: string) {
    if (!supabase) {
      return { error: "Supabase is not configured." };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: typeof window !== "undefined" ? window.location.origin : undefined,
    });

    return { error: error?.message ?? null };
  }

  async function signOut(scope: "local" | "global" = "local") {
    if (!supabase) {
      return { error: "Supabase is not configured." };
    }

    const { error } = await supabase.auth.signOut({ scope });
    return { error: error?.message ?? null };
  }

  return useMemo(() => ({
    user,
    loading,
    enabled: isSupabaseConfigured,
    signUp,
    signIn,
    signInWithOAuth,
    resetPassword,
    signOut,
  }), [user, loading]);
}
