"use client";

import { Home, Activity, Layers3, UsersRound, Settings2 } from "lucide-react";
import { AppHeader, BottomNav, FloatingAddButton } from "@/components/shared/navigation";
import { FairShareLogo } from "@/components/shared/fairshare-logo";
import { NotificationItem } from "@/components/shared/notification-center";
import { cn } from "@/lib/utils";
import { Group, NavTab, User } from "@/types/domain";

const desktopNav = [
  { id: "home", label: "Home", icon: Home },
  { id: "activity", label: "Activity", icon: Activity },
  { id: "groups", label: "Groups", icon: Layers3 },
  { id: "people", label: "People", icon: UsersRound },
  { id: "settings", label: "Settings", icon: Settings2 },
] as const;

export function AppShell({
  title,
  subtitle,
  user,
  groups,
  selectedGroupId,
  notifications,
  activeTab,
  onTabChange,
  onOpenExpense,
  onOpenSettings,
  onSelectGroup,
  onOpenNotifications,
  onMarkAllNotificationsRead,
  children,
}: {
  title: string;
  subtitle?: string;
  user: User;
  groups: Group[];
  selectedGroupId: string;
  notifications: NotificationItem[];
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  onOpenExpense: () => void;
  onOpenSettings: () => void;
  onSelectGroup: (groupId: string) => void;
  onOpenNotifications: () => void;
  onMarkAllNotificationsRead: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[color:var(--background)] pb-32 xl:pb-10">
      <div className="mx-auto flex min-h-screen max-w-7xl gap-8 px-4 py-6 sm:px-6 xl:px-8">
        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-72 flex-col rounded-[36px] border border-[color:var(--border)] bg-[color:var(--card)] p-5 shadow-[var(--card-shadow)] xl:flex">
          <div className="pb-6">
            <FairShareLogo wordmark />
          </div>
          <nav className="space-y-2">
            {desktopNav.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={cn("flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium transition", active ? "bg-[color:var(--secondary)] text-[color:var(--primary)]" : "text-[color:var(--muted-foreground)] hover:bg-[color:var(--secondary)]")}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1">
          <AppHeader
            title={title}
            subtitle={subtitle}
            userName={user.name}
            avatarUrl={user.avatarUrl}
            flag={user.flag}
            currency={user.currency}
            groups={groups}
            selectedGroupId={selectedGroupId}
            notifications={notifications}
            notificationsEnabled={user.notificationsEnabled}
            showGroupSelector={activeTab === "groups"}
            onSelectGroup={onSelectGroup}
            onOpenSettings={onOpenSettings}
            onOpenNotifications={onOpenNotifications}
            onMarkAllNotificationsRead={onMarkAllNotificationsRead}
          />
          {children}
        </main>
      </div>

      <FloatingAddButton onClick={onOpenExpense} />
      <BottomNav value={activeTab} onChange={onTabChange} />
    </div>
  );
}

