"use client";

import { useMemo, useState } from "react";
import { Copy, HandCoins, Layers3, Mail, Plus, Share2, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ActivityCard, EmptyState, GroupCard, MemberCard, SectionHeader, SettlementCard } from "@/components/shared/cards";
import { AvatarStack } from "@/components/shared/selectors";
import { ActivityItem, CurrencyCode, GroupSummary, Member, MemberRelationship, Settlement } from "@/types/domain";
import { formatCurrency } from "@/lib/utils";

export function GroupsScreen({
  currency,
  groups,
  selectedGroupId,
  members,
  groupRelationships,
  groupActivity,
  groupSettlements,
  invitePrompt,
  onSelectGroup,
  onCreateGroup,
  onOpenPeople,
  onOpenExpense,
  onSettle,
  onSendInvitePrompt,
}: {
  currency: CurrencyCode;
  groups: GroupSummary[];
  selectedGroupId: string;
  members: Member[];
  groupRelationships: MemberRelationship[];
  groupActivity: ActivityItem[];
  groupSettlements: Array<Settlement & { title?: string }>;
  invitePrompt: { name: string; email: string } | null;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: (payload: { name: string; description: string; emoji: string }) => void;
  onOpenPeople: () => void;
  onOpenExpense: () => void;
  onSettle: (settlement: Settlement) => void;
  onSendInvitePrompt: (email: string) => void | Promise<void>;
}) {
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupEmoji, setGroupEmoji] = useState("*");
  const [sharingSummary, setSharingSummary] = useState(false);

  const selectedSummary = groups.find((group) => group.group.id === selectedGroupId) ?? groups[0];
  const selectedMembers = members.filter((member) => selectedSummary?.group.memberIds.includes(member.id));
  const memberNameMap = Object.fromEntries(members.map((member) => [member.id, member.name]));
  const summaryText = useMemo(() => {
    if (!selectedSummary) {
      return "";
    }
    const lines = groupRelationships.length
      ? groupRelationships.slice(0, 4).map((relationship) => relationship.status === "owed"
        ? `${relationship.member.name} owes you ${formatCurrency(relationship.netBalance, currency)}`
        : relationship.status === "owe"
          ? `You owe ${relationship.member.name} ${formatCurrency(Math.abs(relationship.netBalance), currency)}`
          : `${relationship.member.name}: settled`)
      : ["All settled"];
    return `${selectedSummary.group.name}\n${lines.join("\n")}`;
  }, [currency, groupRelationships, selectedSummary]);

  async function shareBalanceSummary() {
    if (!selectedSummary) {
      return;
    }

    setSharingSummary(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 1200;
      canvas.height = 720;
      const context = canvas.getContext("2d");
      if (!context) {
        return;
      }

      const gradient = context.createLinearGradient(0, 0, 1200, 720);
      gradient.addColorStop(0, "#f6bfd7");
      gradient.addColorStop(0.55, "#ebb0d7");
      gradient.addColorStop(1, "#d7d8ff");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 1200, 720);

      context.fillStyle = "rgba(38, 24, 46, 0.82)";
      context.fillRect(56, 56, 1088, 608);
      context.fillStyle = "#ffffff";
      context.font = "700 28px Segoe UI";
      context.fillText("FairShare", 92, 126);
      context.font = "700 46px Segoe UI";
      context.fillText(selectedSummary.group.name, 92, 196);
      context.font = "500 22px Segoe UI";
      context.fillStyle = "rgba(255,255,255,0.76)";
      context.fillText(`${formatCurrency(selectedSummary.group.totalExpenses, currency)} total`, 92, 240);
      context.fillText(`${selectedMembers.length} people · ${selectedSummary.expenseCount} expenses`, 92, 276);

      const lines = groupRelationships.length
        ? groupRelationships.slice(0, 5).map((relationship) => relationship.status === "owed"
          ? `${relationship.member.name} owes you ${formatCurrency(relationship.netBalance, currency)}`
          : relationship.status === "owe"
            ? `You owe ${relationship.member.name} ${formatCurrency(Math.abs(relationship.netBalance), currency)}`
            : `${relationship.member.name}: settled`)
        : ["All settled"];

      context.fillStyle = "#ffffff";
      context.font = "600 24px Segoe UI";
      context.fillText("Balance summary", 92, 352);
      context.font = "500 22px Segoe UI";
      lines.forEach((line, index) => {
        context.fillText(line, 92, 408 + index * 52);
      });

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png", 1));
      if (!blob) {
        return;
      }

      const file = new File([blob], `${selectedSummary.group.name.toLowerCase().replace(/\s+/g, "-")}-summary.png`, { type: "image/png" });
      if (navigator.share && "canShare" in navigator && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: `${selectedSummary.group.name} summary`, text: summaryText, files: [file] });
        return;
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.name;
      link.click();
      await navigator.clipboard.writeText(summaryText);
      URL.revokeObjectURL(url);
    } finally {
      setSharingSummary(false);
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-[92px_1fr]">
            <Input value={groupEmoji} onChange={(event) => setGroupEmoji(event.target.value)} maxLength={2} placeholder="*" />
            <Input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="New group" />
          </div>
          <Input value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} placeholder="Note (optional)" />
          <Button disabled={!groupName.trim()} onClick={() => { if (!groupName.trim()) return; onCreateGroup({ name: groupName.trim(), description: groupDescription.trim(), emoji: groupEmoji.trim() || "*" }); setGroupName(""); setGroupDescription(""); setGroupEmoji("*"); }}>
            <Plus className="mr-2 h-4 w-4" />Create group
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {groups.length ? groups.map((group) => <GroupCard key={group.group.id} summary={group} currency={currency} onOpen={() => onSelectGroup(group.group.id)} />) : <EmptyState title="No groups yet" description="Create your first group." icon={<Layers3 className="h-6 w-6" />} />}
      </div>

      {selectedSummary ? (
        <section className="space-y-4 rounded-[32px] border border-[color:var(--border)] bg-[color:var(--card)] p-5 shadow-[var(--card-shadow)]">
          {invitePrompt ? (
            <Card className="border border-[color:var(--border)] bg-[color:var(--surface-elevated)]">
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-[color:var(--foreground)]">Invite {invitePrompt.name}</p>
                  <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">Keep this group in sync.</p>
                </div>
                <Button onClick={() => void onSendInvitePrompt(invitePrompt.email)}><Mail className="mr-2 h-4 w-4" />Send invite</Button>
              </CardContent>
            </Card>
          ) : null}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="grid h-14 w-14 place-items-center rounded-[24px] bg-[image:var(--hero-gradient)] text-2xl">{selectedSummary.group.emoji}</span>
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{selectedSummary.group.name}</h2>
                  {selectedSummary.group.description ? <p className="text-sm text-[color:var(--muted-foreground)]">{selectedSummary.group.description}</p> : null}
                </div>
              </div>
              <AvatarStack members={selectedMembers} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>{formatCurrency(selectedSummary.group.totalExpenses, currency)} total</Badge>
              <Badge>{selectedSummary.expenseCount} expenses</Badge>
              <Badge>{selectedMembers.length} people</Badge>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <Button onClick={onOpenExpense}><Plus className="mr-2 h-4 w-4" />Add expense</Button>
            <Button variant="secondary" onClick={onOpenPeople}><UserPlus className="mr-2 h-4 w-4" />Add people</Button>
            <Button variant="outline" onClick={() => groupSettlements[0] && onSettle(groupSettlements[0])} disabled={!groupSettlements.length}><HandCoins className="mr-2 h-4 w-4" />Settle next</Button>
            <Button variant="outline" onClick={() => void shareBalanceSummary()} disabled={sharingSummary}><Share2 className="mr-2 h-4 w-4" />{sharingSummary ? "Preparing..." : "Share summary"}</Button>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
            <div className="space-y-3">
              <SectionHeader title="Balances" />
              {groupRelationships.length ? groupRelationships.map((relationship) => <MemberCard key={relationship.member.id} relationship={relationship} currency={currency} />) : <EmptyState title="Nothing pending" description="Add an expense to see balances." icon={<HandCoins className="h-6 w-6" />} action={<Button onClick={onOpenExpense}><Plus className="mr-2 h-4 w-4" />Add expense</Button>} />}
            </div>
            <div className="space-y-3">
              <SectionHeader title="Suggested settlements" />
              {groupSettlements.length ? groupSettlements.map((settlement) => <SettlementCard key={settlement.id} settlement={settlement} members={memberNameMap} currency={currency} onMarkSettled={() => onSettle(settlement)} />) : <EmptyState title="All settled" description="Nothing pending." icon={<HandCoins className="h-6 w-6" />} />}
            </div>
          </div>

          <div className="space-y-3">
            <SectionHeader title="Recent activity" action={<Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(summaryText); }}><Copy className="h-4 w-4" /></Button>} />
            {groupActivity.length ? groupActivity.map((item) => <ActivityCard key={item.id} item={item} currency={currency} />) : <EmptyState title="No activity yet" description="Add people or expenses to begin." icon={<UserPlus className="h-6 w-6" />} action={<Button onClick={onOpenPeople}><UserPlus className="mr-2 h-4 w-4" />Add people</Button>} />}
          </div>
        </section>
      ) : null}
    </div>
  );
}
