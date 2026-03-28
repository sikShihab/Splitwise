"use client";

import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import { CountryCode, CurrencyCode } from "@/types/domain";

export interface MoneyChartItem {
  id: string;
  name: string;
  amount: number;
  flag: CountryCode;
  avatarUrl?: string | null;
}

export function MoneyChart({
  title,
  currency,
  items,
}: {
  title: string;
  currency: CurrencyCode;
  items: MoneyChartItem[];
}) {
  const incoming = items.filter((item) => item.amount > 0.009).reduce((sum, item) => sum + item.amount, 0);
  const outgoing = items.filter((item) => item.amount < -0.009).reduce((sum, item) => sum + Math.abs(item.amount), 0);
  const peak = Math.max(...items.map((item) => Math.abs(item.amount)), 0);

  return (
    <Card className="border border-[color:var(--border)] bg-[color:var(--card)]">
      <CardContent className="space-y-5 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-lg font-semibold tracking-tight text-[color:var(--foreground)]">{title}</h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">Who owes and who is settled</p>
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            <SummaryPill label="Owed to you" value={formatCurrency(incoming, currency)} tone="owed" />
            <SummaryPill label="You owe" value={formatCurrency(outgoing, currency)} tone="owe" />
          </div>
        </div>

        <div className="space-y-4">
          {items.map((item) => {
            const settled = Math.abs(item.amount) <= 0.009;
            const width = settled || peak === 0 ? 0 : Math.max(14, (Math.abs(item.amount) / peak) * 100);
            const tone = item.amount > 0.009 ? "owed" : item.amount < -0.009 ? "owe" : "settled";
            const label = tone === "owed"
              ? `${item.name} owes you ${formatCurrency(item.amount, currency)}`
              : tone === "owe"
                ? `You owe ${item.name} ${formatCurrency(Math.abs(item.amount), currency)}`
                : "Settled";

            return (
              <div key={item.id} className="space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <PersonAvatar name={item.name} avatarUrl={item.avatarUrl} flag={item.flag} />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-[color:var(--foreground)]">{item.name}</p>
                      <p className="truncate text-sm text-[color:var(--muted-foreground)]">{label}</p>
                    </div>
                  </div>
                  <StatusPill amount={item.amount} currency={currency} />
                </div>

                <div className="h-2.5 overflow-hidden rounded-full bg-[color:var(--secondary)]">
                  <motion.div
                    className={cn(
                      "h-full rounded-full",
                      tone === "owed" && "bg-[color:var(--success)]",
                      tone === "owe" && "bg-[color:var(--danger)]",
                      tone === "settled" && "bg-[color:var(--muted-foreground)]/30",
                    )}
                    initial={{ width: 0 }}
                    animate={{ width: `${width}%` }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function SummaryPill({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "owed" | "owe";
}) {
  return (
    <div
      className={cn(
        "rounded-full px-3 py-2",
        tone === "owed" && "bg-emerald-500/10 text-[color:var(--success)]",
        tone === "owe" && "bg-rose-500/10 text-[color:var(--danger)]",
      )}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] opacity-75">{label}</p>
      <p className="text-sm font-semibold">{value}</p>
    </div>
  );
}

function StatusPill({ amount, currency }: { amount: number; currency: CurrencyCode }) {
  const settled = Math.abs(amount) <= 0.009;
  const positive = amount > 0.009;

  return (
    <div
      className={cn(
        "shrink-0 rounded-full px-3 py-2 text-sm font-semibold",
        positive && "bg-emerald-500/10 text-[color:var(--success)]",
        !positive && !settled && "bg-rose-500/10 text-[color:var(--danger)]",
        settled && "bg-[color:var(--secondary)] text-[color:var(--secondary-foreground)]",
      )}
    >
      {positive ? <ArrowUpRight className="mr-1 inline h-4 w-4" /> : settled ? <Minus className="mr-1 inline h-4 w-4" /> : <ArrowDownRight className="mr-1 inline h-4 w-4" />}
      {settled ? "Settled" : formatCurrency(Math.abs(amount), currency)}
    </div>
  );
}

