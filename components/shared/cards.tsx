import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Mail, ReceiptText, Users2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency, formatSignedCurrency } from "@/lib/utils";
import { ActivityItem, CurrencyCode, GroupSummary, MemberRelationship, Settlement } from "@/types/domain";

export function BalanceCard({
  amount,
  currency,
  onAddExpense,
  onSettleUp,
}: {
  amount: number;
  currency: CurrencyCode;
  onAddExpense: () => void;
  onSettleUp: () => void;
}) {
  const status = amount > 0.009 ? "owed" : amount < -0.009 ? "owe" : "settled";
  const label = status === "owed" ? "You are owed" : status === "owe" ? "You owe" : "All settled";
  const amountClass = status === "owed" ? "text-[color:var(--success)]" : status === "owe" ? "text-[color:var(--danger)]" : "text-[color:var(--foreground)]";

  return (
    <Card className="overflow-hidden bg-[image:var(--hero-gradient)]">
      <CardContent className="space-y-5 p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[color:var(--muted-foreground)]">{label}</p>
            <h2 className={cn("mt-2 text-4xl font-semibold tracking-tight sm:text-5xl", amountClass)}>
              {status === "settled" ? formatCurrency(0, currency) : formatCurrency(Math.abs(amount), currency)}
            </h2>
            <p className="mt-3 max-w-sm text-sm text-[color:var(--muted-foreground)]">Shared money should feel clear, quick, and emotionally easier to manage.</p>
          </div>
          <Badge className="bg-white/70 text-slate-700 dark:bg-white/10 dark:text-white">Shared money made simple</Badge>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Button onClick={onAddExpense}>Add expense</Button>
          <Button variant="secondary" onClick={onSettleUp}>Settle up</Button>
        </div>
      </CardContent>
    </Card>
  );
}

export function QuickStatCard({ label, value, helper }: { label: string; value: string; helper: string }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-5">
        <p className="text-sm text-[color:var(--muted-foreground)]">{label}</p>
        <strong className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{value}</strong>
        <p className="text-xs text-[color:var(--muted-foreground)]">{helper}</p>
      </CardContent>
    </Card>
  );
}

export function ActivityCard({ item, currency }: { item: ActivityItem; currency: CurrencyCode }) {
  const tone = item.amountImpact && item.amountImpact > 0 ? "positive" : item.amountImpact && item.amountImpact < 0 ? "negative" : "neutral";
  const Icon = item.type === "expense" ? ReceiptText : item.type === "settlement" ? Users2 : Mail;

  return (
    <motion.div layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.24 }}>
      <Card>
        <CardContent className="flex items-start justify-between gap-4 p-4">
          <div className="flex items-start gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-[color:var(--secondary)] text-base">
              <Icon className="h-5 w-5 text-[color:var(--primary)]" />
            </div>
            <div className="space-y-1">
              <p className="font-medium text-[color:var(--foreground)]">{item.title}</p>
              <p className="text-sm text-[color:var(--muted-foreground)]">{item.subtitle}</p>
              <p className="text-xs text-[color:var(--muted-foreground)]">{new Date(item.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>
            </div>
          </div>
          <div className={cn("rounded-full px-3 py-2 text-sm font-semibold", tone === "positive" && "bg-emerald-500/10 text-[color:var(--success)]", tone === "negative" && "bg-rose-500/10 text-[color:var(--danger)]", tone === "neutral" && "bg-[color:var(--secondary)] text-[color:var(--secondary-foreground)]")}>
            {item.amountImpact ? formatSignedCurrency(item.amountImpact, currency) : "Info"}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function GroupCard({ summary, currency, onOpen }: { summary: GroupSummary; currency: CurrencyCode; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="w-full text-left">
      <Card className="transition hover:-translate-y-0.5">
        <CardContent className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 place-items-center rounded-[24px] bg-[image:var(--hero-gradient)] text-2xl">{summary.group.emoji}</div>
            <div>
              <p className="font-medium text-[color:var(--foreground)]">{summary.group.name}</p>
              <p className="text-sm text-[color:var(--muted-foreground)]">{summary.expenseCount} expenses - last active {summary.lastActivityLabel}</p>
            </div>
          </div>
          <AmountBadge amount={summary.userBalance} currency={currency} />
        </CardContent>
      </Card>
    </button>
  );
}

export function MemberCard({ relationship, currency }: { relationship: MemberRelationship; currency: CurrencyCode }) {
  const subtitle = relationship.status === "owed"
    ? `${relationship.member.name} owes you ${formatCurrency(relationship.netBalance, currency)}`
    : relationship.status === "owe"
      ? `You owe ${relationship.member.name} ${formatCurrency(Math.abs(relationship.netBalance), currency)}`
      : "All settled";

  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-4 p-4">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-2xl bg-[color:var(--secondary)] text-lg">
            {relationship.member.avatarUrl ? <img src={relationship.member.avatarUrl} alt={relationship.member.name} className="h-full w-full object-cover" /> : relationship.member.avatar}
          </div>
          <div>
            <p className="font-medium text-[color:var(--foreground)]">{relationship.member.name}</p>
            <p className="text-sm text-[color:var(--muted-foreground)]">{subtitle}</p>
          </div>
        </div>
        <AmountBadge amount={relationship.netBalance} currency={currency} />
      </CardContent>
    </Card>
  );
}

export function SettlementCard({ settlement, members, currency, onMarkSettled }: { settlement: Settlement & { title?: string }; members: Record<string, string>; currency: CurrencyCode; onMarkSettled?: () => void }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between gap-4 p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-4 w-4 text-[color:var(--primary)]" />
            <p className="font-medium text-[color:var(--foreground)]">{settlement.title ?? `${members[settlement.fromMemberId]} pays ${members[settlement.toMemberId]}`}</p>
          </div>
          <p className="text-sm text-[color:var(--muted-foreground)]">{settlement.status === "completed" ? "Completed" : "Pending settlement"}</p>
        </div>
        <div className="flex items-center gap-3">
          <AmountBadge amount={-settlement.amount} currency={currency} />
          {onMarkSettled ? <Button size="sm" onClick={onMarkSettled}>Mark settled</Button> : null}
        </div>
      </CardContent>
    </Card>
  );
}

export function SectionHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: import("react").ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <h3 className="text-lg font-semibold tracking-tight text-[color:var(--foreground)]">{title}</h3>
        {subtitle ? <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: import("react").ReactNode }) {
  return (
    <Card className="border-dashed">
      <CardContent className="grid min-h-[180px] place-items-center gap-3 p-8 text-center">
        <div className="grid h-14 w-14 place-items-center rounded-full bg-[color:var(--secondary)] text-xl">+</div>
        <div>
          <p className="text-base font-medium text-[color:var(--foreground)]">{title}</p>
          <p className="mt-1 max-w-sm text-sm text-[color:var(--muted-foreground)]">{description}</p>
        </div>
        {action ? <div className="pt-1">{action}</div> : null}
      </CardContent>
    </Card>
  );
}

export function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-40 animate-pulse rounded-[28px] bg-[color:var(--secondary)]" />
      <div className="grid gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-[28px] bg-[color:var(--secondary)]" />
        ))}
      </div>
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-[28px] bg-[color:var(--secondary)]" />
        ))}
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
