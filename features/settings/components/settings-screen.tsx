"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AvatarUploader } from "@/components/shared/avatar-uploader";
import { CountryFlag } from "@/components/shared/country-flag";
import { SectionHeader } from "@/components/shared/cards";
import { ThemeToggle } from "@/components/shared/navigation";
import { countryOptions, currencyOptions, getInitials } from "@/lib/utils";
import { useProfile } from "@/hooks/use-profile";
import { User } from "@/types/domain";

export function SettingsScreen({ user, onUpdateUser, onLogout, onToast }: { user: User; onUpdateUser: (nextUser: User) => void; onLogout: () => void; onToast: (message: string) => void }) {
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
      country_code: nextUser.flag,
    });
    return result.error;
  }

  const selectedCountry = countryOptions.find((option) => option.code === draft.flag);
  const selectedCurrency = currencyOptions.find((option) => option.code === draft.currency);

  return (
    <div className="space-y-6">
      <SectionHeader title="Settings" />

      <AvatarUploader
        userId={draft.id}
        name={draft.name}
        avatarUrl={draft.avatarUrl}
        onUploaded={async (nextUrl) => {
          const nextUser = { ...draft, avatarUrl: nextUrl, avatar: getInitials(draft.name) };
          setDraft(nextUser);
          onUpdateUser(nextUser);
          const error = await persistProfile(nextUser);
          if (error) {
            onToast(error);
          }
        }}
        onSuccess={onToast}
        onError={onToast}
      />

      <Card>
        <CardContent className="space-y-4 p-5">
          <SectionHeader title="Profile" />
          <Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value, avatar: getInitials(event.target.value) }))} placeholder="Full name" />
          <Input value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} placeholder="Email" type="email" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">Country</label>
              <div className="flex items-center gap-2 rounded-2xl bg-[color:var(--secondary)] px-3 py-2 text-sm text-[color:var(--secondary-foreground)]">
                <CountryFlag code={draft.flag} />
                <span>{selectedCountry?.label ?? "Country"}</span>
              </div>
              <select value={draft.flag} onChange={(event) => setDraft((current) => ({ ...current, flag: event.target.value as User["flag"] }))} className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
                {countryOptions.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">Currency</label>
              <div className="rounded-2xl bg-[color:var(--secondary)] px-3 py-2 text-sm text-[color:var(--secondary-foreground)]">
                {selectedCurrency?.label ?? "Currency"}
              </div>
              <select value={draft.currency} onChange={(event) => setDraft((current) => ({ ...current, currency: event.target.value as User["currency"] }))} className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
                {currencyOptions.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
              </select>
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-[color:var(--foreground)]">Appearance</label>
            <ThemeToggle />
          </div>
          <Button
            disabled={saving || !draft.name.trim() || !draft.email.trim()}
            onClick={async () => {
              onUpdateUser(draft);
              const error = await persistProfile(draft);
              onToast(error ?? "Profile saved.");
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
