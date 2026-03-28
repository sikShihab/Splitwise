import { ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, HandCoins, Mail, Plus, ReceiptText, Star, Users2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CountryFlag } from "@/components/shared/country-flag";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { cn, formatCurrency, formatSignedCurrency } from "@/lib/utils";
import { ActivityItem, CurrencyCode, GroupSummary, MemberRelationship, Settlement } from "@/types/domain";

export function BalanceCard({ amount, currency, onAddExpense, onSettleUp }: { amount: number; currency: CurrencyCode; onAddExpense: () => void; onSettleUp: () => void }) {
  const status = amount > 0.009 ? "owed" : amount < -0.009 ? "owe" : "settled";
  const label = status === "owed" ? "You are owed" : status === "owe" ? "You owe" : "All settled";
  const amountClass = status === "owed" ? "text-[color:var(--success)]" : status === "owe" ? "text-[color:var(--danger)]" : "text-[color:var(--foreground)]";

  return (
    <Card className="overflow-hidden border border-[color:var(--border)] bg-[image:var(--hero-gradient)] shadow-[0_24px_80px_rgba(176,91,126,0.18)]">
      <CardContent className="space-y-5 p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">{label}</p>
            <h2 className={cn("mt-3 text-4xl font-semibold tracking-tight sm:text-5xl", amountClass)}>{status === "settled" ? formatCurrency(0, currency) : formatCurrency(Math.abs(amount), currency)}</h2>
          </div>
          <Badge className="bg-white/70 text-slate-700 dark:bg-white/10 dark:text-white">Now</Badge>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button onClick={onAddExpense}><Plus className="mr-2 h-4 w-4" />Add expense</Button>
          <Button variant="secondary" onClick={onSettleUp}><HandCoins className="mr-2 h-4 w-4" />Settle up</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function QuickStatCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <Card className="border border-[color:var(--border)] bg-[color:var(--card)]">
      <CardContent className="space-y-1.5 p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--muted-foreground)]">{label}</p>
        <strong className="block text-3xl font-semibold tracking-tight text-[color:var(--foreground)]">{value}</strong>
        <p className="text-sm text-[color:var(--muted-foreground)]">{helper}</p>
      </CardContent>
    </Card>
  );
}

export function ActivityCard({ item, currency }: { item: ActivityItem; currency: CurrencyCode }) {
  const tone = item.amountImpact && item.amountImpact > 0 ? "positive" : item.amountImpact && item.amountImpact < 0 ? "negative" : "neutral";
  const Icon = item.type === "expense" ? ReceiptText : item.type === "settlement" ? Users2 : Mail;

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }}>
      <Card className="border border-[color:var(--border)] bg-[color:var(--card)]">
        <CardContent className="flex items-start justify-between gap-4 p-4">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[color:var(--secondary)] text-base shadow-sm">
              <Icon className="h-5 w-5 text-[color:var(--primary)]" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-[color:var(--foreground)]">{item.title}</p>
              <p className="text-sm text-[color:var(--muted-foreground)]">{item.subtitle}</p>
            </div>
          </div>
          <div className={cn("rounded-full px-3 py-2 text-sm font-semibold", tone === "positive" && "bg-emerald-500/10 text-[color:var(--success)]", tone === "negative" && "bg-rose-500/10 text-[color:var(--danger)]", tone === "neutral" && "bg-[color:var(--secondary)] text-[color:var(--secondary-foreground)]")}>
            {item.amountImpact ? formatSignedCurrency(item.amountImpact, currency) : "New"}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function GroupCard({
  summary,
  currency,
  onOpen,
  favorite = false,
  onToggleFavorite,
}: {
  summary: GroupSummary;
  currency: CurrencyCode;
  onOpen: () => void;
  favorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const expenseLabel = summary.expenseCount === 1 ? "1 expense" : `${summary.expenseCount} expenses`;

  return (
    <Card className="border border-[color:var(--border)] bg-[color:var(--card)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(28,25,43,0.08)]">
      <CardContent className="flex items-center gap-3 p-5">
        <button type="button" onClick={onOpen} className="flex min-w-0 flex-1 items-center justify-between gap-4 text-left">
          <div className="flex min-w-0 items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-[24px] bg-[image:var(--hero-gradient)] text-2xl shadow-sm">{summary.group.emoji}</div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium text-[color:var(--foreground)]">{summary.group.name}</p>
                {favorite ? <span className="inline-flex h-6 items-center rounded-full bg-amber-400/12 px-2 text-[11px] font-semibold text-amber-300">Pinned</span> : null}
              </div>
              <p className="text-sm text-[color:var(--muted-foreground)]">{expenseLabel}</p>
            </div>
          </div>
          <AmountBadge amount={summary.userBalance} currency={currency} />
        </button>
        {onToggleFavorite ? (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            className={cn("shrink-0 rounded-full", favorite ? "text-amber-300 hover:text-amber-200" : "text-[color:var(--muted-foreground)]")}
            aria-label={favorite ? `Unpin ${summary.group.name}` : `Pin ${summary.group.name}`}
            onClick={onToggleFavorite}
          >
            <Star className={cn("h-4 w-4", favorite ? "fill-current" : "")} />
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function MemberCard({ relationship, currency, action }: { relationship: MemberRelationship; currency: CurrencyCode; action?: ReactNode }) {
  const subtitle = relationship.status === "owed"
    ? `${relationship.member.name} owes you ${formatCurrency(relationship.netBalance, currency)}`
    : relationship.status === "owe"
      ? `You owe ${relationship.member.name} ${formatCurrency(Math.abs(relationship.netBalance), currency)}`
      : "All settled";

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <PersonAvatar name={relationship.member.name} avatarUrl={relationship.member.avatarUrl} flag={relationship.member.flag} />
          <div>
            <div className="flex items-center gap-2">
              <p className="font-medium text-[color:var(--foreground)]">{relationship.member.name}</p>
              <CountryFlag code={relationship.member.flag} />
            </div>
            <p className="text-sm text-[color:var(--muted-foreground)]">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <AmountBadge amount={relationship.netBalance} currency={currency} />
          {action}
        </div>
      </CardContent>
    </Card>
  );
}

export function SettlementCard({ settlement, members, currency, onMarkSettled }: { settlement: Settlement & { title?: string }; members: Record<string, string>; currency: CurrencyCode; onMarkSettled?: () => void }) {
  const payer = members[settlement.fromMemberId] ?? "Someone";
  const receiver = members[settlement.toMemberId] ?? "someone";
  const title = settlement.title ?? `${payer} needs to pay ${receiver}`;

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <HandCoins className="h-4 w-4 shrink-0 text-[color:var(--primary)]" />
            <p className="line-clamp-2 text-sm font-medium text-[color:var(--foreground)] sm:text-base">{title}</p>
          </div>
          <p className="text-sm text-[color:var(--muted-foreground)]">{settlement.status === "completed" ? "Done" : `Pending payment to ${receiver}`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <AmountBadge amount={-settlement.amount} currency={currency} />
          {onMarkSettled ? (
            <Button size="sm" className="h-11 min-w-[8.25rem] rounded-full px-4 sm:min-w-[10.5rem]" onClick={onMarkSettled}>
              <HandCoins className="mr-2 h-4 w-4 shrink-0" />
              <span className="sm:hidden">Settle</span>
              <span className="hidden sm:inline">{`Settle with ${receiver}`}</span>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-[color:var(--foreground)]">{title}</h3>
        {subtitle ? <p className="mt-0.5 text-sm text-[color:var(--muted-foreground)]">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, description, action, icon }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <Card className="border-dashed bg-[linear-gradient(180deg,rgba(255,255,255,0.06),transparent)]">
      <CardContent className="grid min-h-[180px] place-items-center gap-3 p-8 text-center">
        <div className="grid h-16 w-16 place-items-center rounded-[24px] bg-[color:var(--secondary)] text-[color:var(--primary)] shadow-inner">{icon ?? <Users2 className="h-6 w-6" />}</div>
        <div>
          <p className="text-base font-medium text-[color:var(--foreground)]">{title}</p>
          {description ? <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{description}</p> : null}
        </div>
        {action ? <div className="pt-1">{action}</div> : null}
      </CardContent>
    </Card>
  );
}

export function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-44 animate-pulse rounded-[28px] bg-[color:var(--secondary)]" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => <div key={index} className="h-28 animate-pulse rounded-[28px] bg-[color:var(--secondary)]" />)}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-24 animate-pulse rounded-[28px] bg-[color:var(--secondary)]" />)}
      </div>
    </div>
  );
}

function AmountBadge({ amount, currency }: { amount: number; currency: CurrencyCode }) {
  const positive = amount > 0.009;
  const negative = amount < -0.009;
  return (
    <div className={cn("rounded-full px-3 py-2 text-sm font-semibold", positive && "bg-emerald-500/10 text-[color:var(--success)]", negative && "bg-rose-500/10 text-[color:var(--danger)]", !positive && !negative && "bg-[color:var(--secondary)] text-[color:var(--secondary-foreground)]")}>
      {positive ? <ArrowUpRight className="mr-1 inline h-4 w-4" /> : negative ? <ArrowDownRight className="mr-1 inline h-4 w-4" /> : null}
      {positive || negative ? formatCurrency(Math.abs(amount), currency) : "Settled"}
    </div>
  );
}



