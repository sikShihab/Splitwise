"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Bell, BellOff, HandCoins, Mail, ReceiptText } from "lucide-react";
import { cn, formatSignedCurrency, formatRelativeBucket } from "@/lib/utils";
import { CurrencyCode } from "@/types/domain";

export type NotificationItem = {
  id: string;
  title: string;
  subtitle: string;
  timestamp: string;
  amountImpact?: number;
  type: "expense" | "settlement" | "invite" | "reminder";
  unread: boolean;
  onSelect?: () => void;
};

export function NotificationCenter({
  items,
  enabled,
  currency,
  onOpen,
  onMarkAllRead,
  onOpenSettings,
}: {
  items: NotificationItem[];
  enabled: boolean;
  currency: CurrencyCode;
  onOpen: () => void;
  onMarkAllRead: () => void;
  onOpenSettings: () => void;
}) {
  const unreadCount = enabled ? items.filter((item) => item.unread).length : 0;
  const sections = groupNotifications(items);

  return (
    <DropdownMenu.Root onOpenChange={(open) => { if (open) onOpen(); }}>
      <DropdownMenu.Trigger asChild>
        <button
          type="button"
          aria-label="Open notifications"
          className="relative rounded-full border border-[color:var(--border)] bg-[color:var(--card)] p-3 shadow-[var(--card-shadow)] transition hover:border-[color:var(--primary)]"
        >
          {enabled ? <Bell className="h-4 w-4 text-[color:var(--foreground)]" /> : <BellOff className="h-4 w-4 text-[color:var(--muted-foreground)]" />}
          {unreadCount ? (
            <span className="absolute -right-1 -top-1 grid h-5 min-w-[20px] place-items-center rounded-full bg-[color:var(--primary)] px-1 text-[11px] font-semibold text-[color:var(--primary-foreground)]">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content align="end" sideOffset={10} className="z-50 w-[min(24rem,calc(100vw-1.5rem))] rounded-[28px] border border-[color:var(--border)] bg-[color:var(--card)] p-3 shadow-[0_24px_60px_rgba(14,10,18,0.22)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 px-2 py-2">
            <div>
              <p className="text-sm font-semibold text-[color:var(--foreground)]">Notifications</p>
              <p className="text-xs text-[color:var(--muted-foreground)]">{unreadCount ? `${unreadCount} unread` : "All caught up"}</p>
            </div>
            {enabled && unreadCount ? (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="rounded-full px-3 py-1 text-xs font-medium text-[color:var(--primary)] transition hover:bg-[color:var(--secondary)]"
              >
                Mark all read
              </button>
            ) : null}
          </div>

          {!enabled ? (
            <div className="space-y-3 px-2 py-5 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[color:var(--secondary)] text-[color:var(--muted-foreground)]">
                <BellOff className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-[color:var(--foreground)]">Notifications are off</p>
                <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">Turn them back on in settings.</p>
              </div>
              <button type="button" onClick={onOpenSettings} className="text-sm font-medium text-[color:var(--primary)]">
                Open settings
              </button>
            </div>
          ) : items.length ? (
            <div className="max-h-[24rem] space-y-3 overflow-y-auto pr-1">
              {sections.map((section) => (
                <div key={section.title} className="space-y-1.5">
                  <div className="px-2 pt-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">{section.title}</p>
                  </div>
                  {section.items.map((item) => {
                    const Icon = item.type === "expense" ? ReceiptText : item.type === "settlement" || item.type === "reminder" ? HandCoins : Mail;
                    return (
                      <DropdownMenu.Item
                        key={item.id}
                        onSelect={() => item.onSelect?.()}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-[22px] border px-3 py-3 outline-none transition data-[highlighted]:bg-[color:var(--secondary)]",
                          item.unread ? "border-[color:color-mix(in_srgb,var(--primary)_24%,transparent)] bg-[color:color-mix(in_srgb,var(--secondary)_66%,transparent)]" : "border-transparent",
                        )}
                      >
                        <div className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-2xl", item.unread ? "bg-[color:var(--secondary)] text-[color:var(--primary)]" : "bg-[color:var(--surface)] text-[color:var(--muted-foreground)]")}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <p className="line-clamp-2 text-sm font-medium text-[color:var(--foreground)]">{item.title}</p>
                            {item.amountImpact !== undefined ? (
                              <span className={cn("shrink-0 text-xs font-semibold", item.amountImpact > 0 ? "text-[color:var(--success)]" : item.amountImpact < 0 ? "text-[color:var(--danger)]" : "text-[color:var(--muted-foreground)]")}>
                                {formatSignedCurrency(item.amountImpact, currency)}
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-1 line-clamp-2 text-sm text-[color:var(--muted-foreground)]">{item.subtitle}</p>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-[color:var(--muted-foreground)]">{formatRelativeBucket(item.timestamp)}</span>
                            {item.unread ? (
                              <span className="rounded-full bg-[color:var(--primary)]/14 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--primary)]">New</span>
                            ) : (
                              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[color:var(--muted-foreground)]">Read</span>
                            )}
                          </div>
                        </div>
                      </DropdownMenu.Item>
                    );
                  })}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 px-2 py-5 text-center">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[color:var(--secondary)] text-[color:var(--muted-foreground)]">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <p className="font-medium text-[color:var(--foreground)]">Nothing new</p>
                <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">New expenses and settlements will show up here.</p>
              </div>
            </div>
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function groupNotifications(items: NotificationItem[]) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const invites = items.filter((item) => item.type === "invite");
  const today = items.filter((item) => item.type !== "invite" && Date.parse(item.timestamp) >= startOfToday.getTime());
  const earlier = items.filter((item) => item.type !== "invite" && Date.parse(item.timestamp) < startOfToday.getTime());

  return [
    invites.length ? { title: "Invites", items: invites } : null,
    today.length ? { title: "Today", items: today } : null,
    earlier.length ? { title: "Earlier", items: earlier } : null,
  ].filter((section): section is { title: string; items: NotificationItem[] } => Boolean(section));
}
