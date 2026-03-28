"use client";

import { motion } from "framer-motion";
import { Home, Activity, UsersRound, Settings2, Layers3, Plus, Sun, Moon, Monitor } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FairShareLogo } from "@/components/shared/fairshare-logo";
import { NotificationCenter, NotificationItem } from "@/components/shared/notification-center";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { cn } from "@/lib/utils";
import { CurrencyCode, Group, NavTab } from "@/types/domain";

const tabIcons = {
  home: Home,
  activity: Activity,
  groups: Layers3,
  people: UsersRound,
  settings: Settings2,
};

const themeIcons = {
  light: Sun,
  dark: Moon,
  system: Monitor,
};

export function AppHeader({
  title,
  subtitle,
  userName,
  avatarUrl,
  flag,
  currency,
  groups,
  selectedGroupId,
  notifications,
  notificationsEnabled,
  showGroupSelector,
  onSelectGroup,
  onOpenSettings,
  onOpenNotifications,
  onMarkAllNotificationsRead,
}: {
  title: string;
  subtitle?: string;
  userName: string;
  avatarUrl?: string | null;
  flag: "AU" | "BD" | "CA" | "EU" | "GB" | "GLOBAL" | "IN" | "SG" | "US";
  currency: CurrencyCode;
  groups: Group[];
  selectedGroupId: string;
  notifications: NotificationItem[];
  notificationsEnabled: boolean;
  showGroupSelector: boolean;
  onSelectGroup: (groupId: string) => void;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
  onMarkAllNotificationsRead: () => void;
}) {
  return (
    <header className="pb-5 pt-1">
      <div className="mb-4 flex items-center justify-between xl:hidden">
        <FairShareLogo size={30} wordmark />
        <HeaderActions
          currency={currency}
          notifications={notifications}
          notificationsEnabled={notificationsEnabled}
          userName={userName}
          avatarUrl={avatarUrl}
          flag={flag}
          onOpenSettings={onOpenSettings}
          onOpenNotifications={onOpenNotifications}
          onMarkAllNotificationsRead={onMarkAllNotificationsRead}
          compactTheme
        />
      </div>

      <div className="rounded-[30px] border border-[color:var(--border)] bg-[color:var(--card)] p-4 shadow-[var(--card-shadow)] sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{title}</h1>
            {subtitle ? <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{subtitle}</p> : null}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {showGroupSelector ? (
              groups.length ? (
                <div className="min-w-0 sm:min-w-[280px]">
                  <Select value={selectedGroupId} onValueChange={onSelectGroup}>
                    <SelectTrigger className="h-12 rounded-2xl border-[color:var(--border)] bg-[color:var(--surface)]">
                      <SelectValue placeholder="Select group" />
                    </SelectTrigger>
                    <SelectContent>
                      {groups.map((group) => <SelectItem key={group.id} value={group.id}>{`${group.emoji} ${group.name}`}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="flex h-12 min-w-[220px] items-center rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--muted-foreground)]">
                  No groups
                </div>
              )
            ) : null}

            <div className="hidden items-center gap-2 xl:flex">
              <HeaderActions
                currency={currency}
                notifications={notifications}
                notificationsEnabled={notificationsEnabled}
                userName={userName}
                avatarUrl={avatarUrl}
                flag={flag}
                onOpenSettings={onOpenSettings}
                onOpenNotifications={onOpenNotifications}
                onMarkAllNotificationsRead={onMarkAllNotificationsRead}
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function HeaderActions({
  currency,
  notifications,
  notificationsEnabled,
  userName,
  avatarUrl,
  flag,
  onOpenSettings,
  onOpenNotifications,
  onMarkAllNotificationsRead,
  compactTheme = false,
}: {
  currency: CurrencyCode;
  notifications: NotificationItem[];
  notificationsEnabled: boolean;
  userName: string;
  avatarUrl?: string | null;
  flag: "AU" | "BD" | "CA" | "EU" | "GB" | "GLOBAL" | "IN" | "SG" | "US";
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
  onMarkAllNotificationsRead: () => void;
  compactTheme?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <ThemeToggle compact={compactTheme} />
      <NotificationCenter
        items={notifications}
        enabled={notificationsEnabled}
        currency={currency}
        onOpen={onOpenNotifications}
        onMarkAllRead={onMarkAllNotificationsRead}
        onOpenSettings={onOpenSettings}
      />
      <ProfileButton userName={userName} avatarUrl={avatarUrl} flag={flag} onOpenSettings={onOpenSettings} />
    </div>
  );
}

function ProfileButton({
  userName,
  avatarUrl,
  flag,
  onOpenSettings,
}: {
  userName: string;
  avatarUrl?: string | null;
  flag: "AU" | "BD" | "CA" | "EU" | "GB" | "GLOBAL" | "IN" | "SG" | "US";
  onOpenSettings: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpenSettings}
      aria-label="Open settings"
      className="rounded-full border border-[color:var(--border)] bg-[color:var(--card)] p-1 shadow-[var(--card-shadow)] transition duration-200 hover:border-[color:var(--primary)]"
    >
      <PersonAvatar name={userName} avatarUrl={avatarUrl} flag={flag} className="h-10 w-10" showFlag={false} initialsClassName="text-base" />
    </button>
  );
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { setTheme, theme } = useTheme();

  return (
    <div className={cn("rounded-full border border-[color:var(--border)] bg-[color:var(--card)] p-1 shadow-[var(--card-shadow)]", compact ? "flex" : "hidden sm:flex")}>
      {(["light", "dark", "system"] as const).map((value) => {
        const Icon = themeIcons[value];
        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            className={cn("grid h-10 w-10 place-items-center rounded-full text-[color:var(--muted-foreground)] transition duration-200", theme === value ? "bg-[color:var(--secondary)] text-[color:var(--foreground)] shadow-[0_10px_24px_rgba(15,23,42,0.08)]" : "hover:bg-[color:var(--accent)]")}
            aria-label={`Switch to ${value} mode`}
          >
            <Icon className="h-4 w-4" />
          </button>
        );
      })}
    </div>
  );
}

export function BottomNav({ value, onChange }: { value: NavTab; onChange: (value: NavTab) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[color:var(--border)] bg-[color:color-mix(in_srgb,var(--background)_84%,white)]/90 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3 backdrop-blur xl:hidden">
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {(["home", "activity", "groups", "people", "settings"] as NavTab[]).map((tab) => {
          const Icon = tabIcons[tab];
          const active = value === tab;
          return (
            <button key={tab} type="button" onClick={() => onChange(tab)} className={cn("flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium transition duration-200", active ? "bg-[color:var(--secondary)] text-[color:var(--primary)] shadow-[0_12px_24px_rgba(15,23,42,0.06)]" : "text-[color:var(--muted-foreground)] hover:bg-[color:var(--surface)]")}>
              <Icon className="h-4 w-4" />
              <span className="capitalize">{tab}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function FloatingAddButton({ onClick }: { onClick: () => void }) {
  return (
    <motion.div animate={{ scale: [1, 1.04, 1] }} transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }} whileTap={{ scale: 0.96 }} className="fixed bottom-24 right-4 z-30 xl:right-8">
      <Button onClick={onClick} size="lg" className="h-14 gap-2 rounded-full px-5 shadow-[0_22px_36px_rgba(215,105,154,0.32)]">
        <Plus className="h-4 w-4" />
        Add expense
      </Button>
    </motion.div>
  );
}

export function DesktopSectionBadge({ text }: { text: string }) {
  return <Badge className="hidden xl:inline-flex">{text}</Badge>;
}

