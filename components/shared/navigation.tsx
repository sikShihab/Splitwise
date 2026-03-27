"use client";

import { motion } from "framer-motion";
import { Home, Activity, UsersRound, Settings2, Layers3, Plus, Sun, Moon, Monitor, ChevronDown } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FairShareLogo } from "@/components/shared/fairshare-logo";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { cn } from "@/lib/utils";
import { Group, NavTab } from "@/types/domain";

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
  groups,
  selectedGroupId,
  onSelectGroup,
  onOpenSettings,
}: {
  title: string;
  subtitle?: string;
  userName: string;
  avatarUrl?: string | null;
  flag: "AU" | "BD" | "CA" | "EU" | "GB" | "GLOBAL" | "IN" | "SG" | "US";
  groups: Group[];
  selectedGroupId: string;
  onSelectGroup: (groupId: string) => void;
  onOpenSettings: () => void;
}) {
  return (
    <header className="flex flex-col gap-4 pb-4 pt-1 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <FairShareLogo size={32} wordmark className="mb-3" />
        <h1 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{subtitle}</p> : null}
        <div className="mt-4 sm:max-w-xs">
          <div className="relative">
            <select
              aria-label="Select group"
              value={selectedGroupId}
              onChange={(event) => onSelectGroup(event.target.value)}
              className="h-12 w-full appearance-none rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-4 pr-10 text-sm text-[color:var(--foreground)] outline-none"
            >
              {!groups.length ? <option value="">No groups</option> : null}
              {groups.map((group) => <option key={group.id} value={group.id}>{`${group.emoji} ${group.name}`}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[color:var(--muted-foreground)]" />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-3 self-end sm:self-start">
        <ThemeToggle />
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          className="rounded-full border border-[color:var(--border)] bg-[color:var(--card)] p-1 shadow-[var(--card-shadow)] transition hover:border-[color:var(--primary)]"
        >
          <PersonAvatar name={userName} avatarUrl={avatarUrl} flag={flag} className="h-10 w-10" showFlag={false} initialsClassName="text-base" />
        </button>
      </div>
    </header>
  );
}

export function ThemeToggle() {
  const { setTheme, theme } = useTheme();

  return (
    <div className="hidden rounded-full border border-[color:var(--border)] bg-[color:var(--card)] p-1 shadow-[var(--card-shadow)] sm:flex">
      {(["light", "dark", "system"] as const).map((value) => {
        const Icon = themeIcons[value];
        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            className={cn("grid h-10 w-10 place-items-center rounded-full text-[color:var(--muted-foreground)] transition", theme === value && "bg-[color:var(--secondary)] text-[color:var(--foreground)]")}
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
            <button key={tab} type="button" onClick={() => onChange(tab)} className={cn("flex min-h-[60px] flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-medium transition", active ? "bg-[color:var(--secondary)] text-[color:var(--primary)]" : "text-[color:var(--muted-foreground)]")}>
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
