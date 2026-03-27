"use client";

import { useEffect, useState } from "react";
import { User as AuthUser } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { isMissingSupabaseTableError } from "@/lib/supabase/errors";
import { CurrencyCode, ThemePreference, User } from "@/types/domain";

type LocalProfileCache = {
  full_name?: string;
  email?: string;
  avatar_url?: string | null;
  currency?: string;
  theme_preference?: string;
};

const LOCAL_PROFILE_STORAGE_PREFIX = "fairshare.profile.v1";

export function useProfile(user?: AuthUser | null) {
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(Boolean(user && isSupabaseConfigured));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      if (!user) {
        if (active) {
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      const localProfile = readLocalProfile(user.id);

      if (!supabase || !isSupabaseConfigured) {
        if (active) {
          setProfile(toDomainUser(user, null, localProfile));
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, avatar_url, currency, theme_preference")
        .eq("id", user.id)
        .maybeSingle();

      if (!active) {
        return;
      }

      if (error) {
        setProfile(toDomainUser(user, null, localProfile));
        setLoading(false);
        return;
      }

      setProfile(toDomainUser(user, data ?? null, localProfile));
      setLoading(false);
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, [user]);

  async function saveProfile(profileInput: {
    id: string;
    full_name: string;
    email: string;
    avatar_url?: string | null;
    currency: string;
    theme_preference: string;
  }) {
    const applyLocalProfile = () => {
      writeLocalProfile(profileInput.id, profileInput);
      setProfile((current) => current ? {
        ...current,
        name: profileInput.full_name,
        email: profileInput.email,
        avatarUrl: profileInput.avatar_url ?? null,
        currency: profileInput.currency as CurrencyCode,
        themePreference: profileInput.theme_preference as ThemePreference,
      } : current);
    };

    const shouldKeepLocalOnly = Boolean(profileInput.avatar_url?.startsWith("data:"));

    if (!supabase || !isSupabaseConfigured || shouldKeepLocalOnly) {
      applyLocalProfile();
      return { error: null };
    }

    setSaving(true);
    try {
      const { error } = await supabase.from("profiles").upsert(profileInput);
      if (error) {
        if (isMissingSupabaseTableError(error.message)) {
          applyLocalProfile();
          return { error: null };
        }
        return { error: error.message };
      }

      applyLocalProfile();
      return { error: null };
    } finally {
      setSaving(false);
    }
  }

  async function ensureProfile(input?: { name?: string; email?: string }, targetUser?: AuthUser | null) {
    const activeUser = targetUser ?? user;
    if (!activeUser) {
      return { error: "No authenticated user." };
    }

    return saveProfile({
      id: activeUser.id,
      full_name: input?.name ?? activeUser.user_metadata?.full_name ?? activeUser.email?.split("@")[0] ?? "Fairshare user",
      email: input?.email ?? activeUser.email ?? "",
      avatar_url: profile?.avatarUrl ?? null,
      currency: profile?.currency ?? "AUD",
      theme_preference: profile?.themePreference ?? "system",
    });
  }

  return { profile, loading, saving, saveProfile, ensureProfile };
}

function getLocalProfileStorageKey(userId: string) {
  return `${LOCAL_PROFILE_STORAGE_PREFIX}:${userId}`;
}

function readLocalProfile(userId: string): LocalProfileCache {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem(getLocalProfileStorageKey(userId));
    return raw ? JSON.parse(raw) as LocalProfileCache : {};
  } catch {
    return {};
  }
}

function writeLocalProfile(userId: string, profile: LocalProfileCache) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(getLocalProfileStorageKey(userId), JSON.stringify(profile));
}

function toDomainUser(user: AuthUser, row: {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  currency: string | null;
  theme_preference: string | null;
} | null, localProfile: LocalProfileCache = {}): User {
  const name = localProfile.full_name ?? row?.full_name ?? user.user_metadata?.full_name ?? user.email?.split("@")[0] ?? "Fairshare user";
  return {
    id: user.id,
    name,
    email: localProfile.email ?? row?.email ?? user.email ?? "",
    avatar: name.trim().charAt(0).toUpperCase() || "F",
    avatarUrl: localProfile.avatar_url ?? row?.avatar_url ?? null,
    flag: "Global",
    currency: (localProfile.currency as CurrencyCode | undefined) ?? (row?.currency as CurrencyCode | null) ?? "AUD",
    themePreference: (localProfile.theme_preference as ThemePreference | undefined) ?? (row?.theme_preference as ThemePreference | null) ?? "system",
    notificationsEnabled: true,
  };
}
