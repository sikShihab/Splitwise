"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AvatarUploader } from "@/components/shared/avatar-uploader";
import { SectionHeader } from "@/components/shared/cards";
import { ThemeToggle } from "@/components/shared/navigation";
import { useProfile } from "@/hooks/use-profile";
import { CurrencyCode, User } from "@/types/domain";

export function SettingsScreen({
  user,
  onUpdateUser,
  onLogout,
  onToast,
}: {
  user: User;
  onUpdateUser: (nextUser: User) => void;
  onLogout: () => void;
  onToast: (message: string) => void;
}) {
  const [draft, setDraft] = useState(user);
  const { saveProfile, saving } = useProfile();

  useEffect(() => {
    setDraft(user);
  }, [user]);

  async function persistProfile(nextUser: User) {
    const result = await saveProfile({
      id: nextUser.id,
      full_name: nextUser.name,
      email: nextUser.email,
      avatar_url: nextUser.avatarUrl ?? null,
      currency: nextUser.currency,
      theme_preference: nextUser.themePreference,
    });
    return result.error;
  }

  return (
    <div className="space-y-6">
      <SectionHeader title="Profile & settings" subtitle="Refined control over identity, theme, and preferences" />

      <AvatarUploader
        userId={draft.id}
        name={draft.name}
        avatarUrl={draft.avatarUrl}
        onUploaded={async (nextUrl) => {
          const nextUser = { ...draft, avatarUrl: nextUrl };
          setDraft(nextUser);
          onUpdateUser(nextUser);
          const error = await persistProfile(nextUser);
          if (error) {
            onToast(error);
            return;
          }
        }}
        onSuccess={onToast}
        onError={onToast}
      />

      <Card>
        <CardContent className="space-y-4 p-5">
          <SectionHeader title="Profile" subtitle="Keep your workspace identity up to date" />
          <Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Full name" />
          <Input value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} placeholder="Email" type="email" />
          <div className="space-y-2">
            <label className="text-sm font-medium text-[color:var(--foreground)]">Default currency</label>
            <select value={draft.currency} onChange={(event) => setDraft((current) => ({ ...current, currency: event.target.value as CurrencyCode }))} className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
              <option value="AUD">AUD</option>
              <option value="USD">USD</option>
              <option value="BDT">BDT</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-[color:var(--foreground)]">Appearance</label>
            <ThemeToggle />
          </div>
          <Button
            disabled={saving}
            onClick={async () => {
              onUpdateUser(draft);
              const error = await persistProfile(draft);
              onToast(error ?? "Profile updated");
            }}
          >
            {saving ? "Saving..." : "Save changes"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap gap-3 p-5">
          <Button variant="outline" onClick={onLogout}>Log out</Button>
        </CardContent>
      </Card>
    </div>
  );
}
