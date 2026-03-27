"use client";

import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { cn, formatCurrency } from "@/lib/utils";
import { CurrencyCode, Member, SplitMethod, SplitPreview } from "@/types/domain";

export function ChipSelector({
  members,
  selectedIds,
  onToggle,
}: {
  members: Member[];
  selectedIds: string[];
  onToggle: (memberId: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {members.map((member) => {
        const active = selectedIds.includes(member.id);
        return (
          <motion.button
            whileTap={{ scale: 0.97 }}
            key={member.id}
            type="button"
            onClick={() => onToggle(member.id)}
            className={cn(
              "inline-flex min-h-[48px] items-center gap-2 rounded-full border px-4 py-2 text-sm transition",
              active
                ? "border-[color:var(--primary)] bg-[color:var(--secondary)] text-[color:var(--foreground)]"
                : "border-[color:var(--border)] bg-[color:var(--card)] text-[color:var(--muted-foreground)]",
            )}
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/60 text-base dark:bg-white/10">{member.avatar}</span>
            <span>{member.name}</span>
          </motion.button>
        );
      })}
    </div>
  );
}

export function SplitMethodTabs({ value, onChange }: { value: SplitMethod; onChange: (value: SplitMethod) => void }) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as SplitMethod)}>
      <TabsList>
        <TabsTrigger value="equal">Equal</TabsTrigger>
        <TabsTrigger value="exact">Exact</TabsTrigger>
        <TabsTrigger value="percentage">Percentage</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

export function SplitPreviewPanel({ preview, members, currency }: { preview: SplitPreview; members: Record<string, Member>; currency: CurrencyCode }) {
  return (
    <Card className="bg-[color:var(--surface-elevated)]">
      <CardContent className="space-y-4 p-5">
        <div>
          <p className="text-sm font-medium text-[color:var(--foreground)]">{preview.summary}</p>
          {preview.error ? <p className="mt-1 text-sm text-[color:var(--danger)]">{preview.error}</p> : <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">Split among {preview.lines.length} people</p>}
        </div>
        <div className="space-y-2">
          {preview.lines.map((line) => (
            <div key={line.memberId} className="flex items-center justify-between rounded-2xl bg-[color:var(--card)] px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[color:var(--secondary)] text-base">{members[line.memberId]?.avatar}</span>
                <span className="text-sm font-medium text-[color:var(--foreground)]">{members[line.memberId]?.name}</span>
              </div>
              <strong className="text-sm text-[color:var(--foreground)]">{formatCurrency(line.share, currency)}</strong>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export function AvatarStack({ members }: { members: Member[] }) {
  return (
    <div className="flex -space-x-3">
      {members.slice(0, 4).map((member) => (
        <div key={member.id} className="grid h-10 w-10 place-items-center rounded-full border-2 border-[color:var(--background)] bg-[color:var(--secondary)] text-base shadow-sm">
          {member.avatar}
        </div>
      ))}
    </div>
  );
}
