"use client";

import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Download, Globe2, Languages, LockKeyhole, LogOut, Mail, Phone, ShieldCheck, Smartphone, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AvatarUploader } from "@/components/shared/avatar-uploader";
import { CountryFlag } from "@/components/shared/country-flag";
import { SectionHeader } from "@/components/shared/cards";
import { cn, countryOptions, currencyOptions, getInitials, languageOptions, timeZoneOptions } from "@/lib/utils";
import { useProfile } from "@/hooks/use-profile";
import { ThemePreference, User } from "@/types/domain";

const appearanceOptions: Array<{ value: ThemePreference; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

export function SettingsScreen({
  user,
  canInstall,
  installLabel,
  isInstalled,
  onInstallApp,
  onUpdateUser,
  onLogout,
  onLogoutAll,
  onToast,
}: {
  user: User;
  canInstall: boolean;
  installLabel: string;
  isInstalled: boolean;
  onInstallApp: () => void | Promise<void>;
  onUpdateUser: (nextUser: User) => void;
  onLogout: () => void;
  onLogoutAll: () => void;
  onToast: (message: string) => void;
}) {
  const [draft, setDraft] = useState(user);
  const { saveProfile, saving } = useProfile();
  const { setTheme } = useTheme();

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
      phone_number: nextUser.phoneNumber,
      time_zone: nextUser.timeZone,
      language: nextUser.language,
      friend_discovery_enabled: nextUser.friendDiscoveryEnabled,
      notifications_enabled: nextUser.notificationsEnabled,
      favorite_group_ids: nextUser.favoriteGroupIds,
      favorite_person_ids: nextUser.favoritePersonIds,
    });
    return result.error;
  }

  const hasChanges = useMemo(() => JSON.stringify(draft) !== JSON.stringify(user), [draft, user]);

  async function handleSave() {
    if (!draft.name.trim() || !draft.email.trim()) {
      onToast("Name and email are required.");
      return;
    }

    onUpdateUser(draft);
    setTheme(draft.themePreference);
    const error = await persistProfile(draft);
    onToast(error ?? "Settings saved.");
  }

  return (
    <div className="space-y-6">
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
        <CardContent className="space-y-5 p-5">
          <SectionHeader title="Account" />
          <div className="grid gap-4 md:grid-cols-2">
            <SettingField label="Full name" icon={<UserRound className="h-4 w-4" />}>
              <Input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value, avatar: getInitials(event.target.value) }))} placeholder="Your name" />
            </SettingField>
            <SettingField label="Email" icon={<Mail className="h-4 w-4" />}>
              <Input value={draft.email} onChange={(event) => setDraft((current) => ({ ...current, email: event.target.value }))} placeholder="you@example.com" type="email" />
            </SettingField>
            <SettingField label="Phone" icon={<Phone className="h-4 w-4" />}>
              <Input value={draft.phoneNumber} onChange={(event) => setDraft((current) => ({ ...current, phoneNumber: event.target.value }))} placeholder="Optional" type="tel" />
            </SettingField>
            <SettingField label="Country" icon={<Globe2 className="h-4 w-4" />}>
              <Select value={draft.flag} onValueChange={(value) => setDraft((current) => ({ ...current, flag: value as User["flag"] }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose country" />
                </SelectTrigger>
                <SelectContent>
                  {countryOptions.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      <span className="flex items-center gap-2">
                        <CountryFlag code={option.code} />
                        <span>{option.label}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingField>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-5 p-5">
          <SectionHeader title="Preferences" />
          <div className="grid gap-4 md:grid-cols-2">
            <SettingField label="Time zone">
              <Select value={draft.timeZone} onValueChange={(value) => setDraft((current) => ({ ...current, timeZone: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose time zone" />
                </SelectTrigger>
                <SelectContent>
                  {timeZoneOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingField>
            <SettingField label="Default currency">
              <Select value={draft.currency} onValueChange={(value) => setDraft((current) => ({ ...current, currency: value as User["currency"] }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose currency" />
                </SelectTrigger>
                <SelectContent>
                  {currencyOptions.map((option) => <SelectItem key={option.code} value={option.code}>{option.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingField>
            <SettingField label="Language" helper="Used for emails and reminders" icon={<Languages className="h-4 w-4" />}>
              <Select value={draft.language} onValueChange={(value) => setDraft((current) => ({ ...current, language: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose language" />
                </SelectTrigger>
                <SelectContent>
                  {languageOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </SettingField>
            <SettingField label="Appearance">
              <div className="grid grid-cols-3 gap-2 rounded-[24px] border border-[color:var(--border)] bg-[color:var(--card)] p-1">
                {appearanceOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setDraft((current) => ({ ...current, themePreference: option.value }));
                      setTheme(option.value);
                    }}
                    className={cn(
                      "h-11 rounded-[20px] text-sm font-medium transition duration-200",
                      draft.themePreference === option.value
                        ? "bg-[color:var(--secondary)] text-[color:var(--foreground)] shadow-[0_10px_24px_rgba(15,23,42,0.08)]"
                        : "text-[color:var(--muted-foreground)] hover:bg-[color:var(--accent)]",
                    )}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </SettingField>
          </div>
          <div className="flex justify-start">
            <Button disabled={saving || !hasChanges || !draft.name.trim() || !draft.email.trim()} onClick={() => void handleSave()}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-5">
          <SectionHeader title="Privacy" />
          <ToggleRow
            title="Friend suggestions"
            description="Show invite and contact suggestions when FairShare can help you connect faster."
            checked={draft.friendDiscoveryEnabled}
            onChange={(checked) => setDraft((current) => ({ ...current, friendDiscoveryEnabled: checked }))}
            icon={<ShieldCheck className="h-4 w-4" />}
          />
          <ToggleRow
            title="Notifications"
            description="Show the notification inbox and keep money updates visible in the app."
            checked={draft.notificationsEnabled}
            onChange={(checked) => setDraft((current) => ({ ...current, notificationsEnabled: checked }))}
            icon={<LockKeyhole className="h-4 w-4" />}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-5">
          <SectionHeader title="App" />
          <div className="flex flex-wrap gap-3">
            <Button variant={canInstall && !isInstalled ? "default" : "outline"} onClick={() => void onInstallApp()}>
              {canInstall && !isInstalled ? <Download className="mr-2 h-4 w-4" /> : <Smartphone className="mr-2 h-4 w-4" />}
              {installLabel}
            </Button>
            <Button variant="outline" onClick={onLogoutAll}><LogOut className="mr-2 h-4 w-4" />Log out all devices</Button>
            <Button variant="secondary" onClick={onLogout}><LogOut className="mr-2 h-4 w-4" />Log out</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function SettingField({ label, helper, icon, children }: { label: string; helper?: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div>
        <div className="flex items-center gap-2 text-sm font-medium text-[color:var(--foreground)]">
          {icon ? <span className="text-[color:var(--muted-foreground)]">{icon}</span> : null}
          <span>{label}</span>
        </div>
        {helper ? <p className="mt-1 text-xs text-[color:var(--muted-foreground)]">{helper}</p> : null}
      </div>
      <div>{children}</div>
    </div>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
  icon,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  icon?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[24px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-sm font-medium text-[color:var(--foreground)]">
          {icon ? <span className="text-[color:var(--muted-foreground)]">{icon}</span> : null}
          <span>{title}</span>
        </div>
        <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition duration-200",
          checked ? "bg-[color:var(--primary)] shadow-[0_10px_18px_rgba(213,94,136,0.24)]" : "bg-[color:var(--secondary)]",
        )}
      >
        <span
          className={cn(
            "absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition duration-200",
            checked ? "left-6" : "left-1",
          )}
        />
      </button>
    </div>
  );
}


