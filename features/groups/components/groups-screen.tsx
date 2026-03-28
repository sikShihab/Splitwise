"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, HandCoins, Layers3, LogOut, Mail, Plus, Share2, Star, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { ActivityCard, EmptyState, GroupCard, MemberCard, SectionHeader, SettlementCard } from "@/components/shared/cards";
import { MoneyChart } from "@/components/shared/money-chart";
import { AvatarStack, SearchField } from "@/components/shared/selectors";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { ActivityItem, CurrencyCode, GroupSummary, Member, MemberRelationship, Settlement } from "@/types/domain";
import { formatCurrency } from "@/lib/utils";

export function GroupsScreen({
  userId,
  currency,
  groups,
  favoriteGroupIds,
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
  onLeaveGroup,
  onToggleFavorite,
}: {
  userId: string;
  currency: CurrencyCode;
  groups: GroupSummary[];
  favoriteGroupIds: string[];
  selectedGroupId: string;
  members: Member[];
  groupRelationships: MemberRelationship[];
  groupActivity: ActivityItem[];
  groupSettlements: Array<Settlement & { title?: string }>;
  invitePrompt: { name: string; email: string } | null;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: (payload: { name: string; description: string; emoji: string }) => Promise<{ error: string | null; groupId?: string }> | { error: string | null; groupId?: string };
  onOpenPeople: () => void;
  onOpenExpense: () => void;
  onSettle: (settlement: Settlement) => void;
  onSendInvitePrompt: (email: string) => void | Promise<void>;
  onLeaveGroup: (groupId: string) => Promise<{ error: string | null }> | { error: string | null };
  onToggleFavorite: (groupId: string) => void | Promise<void>;
}) {
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupEmoji, setGroupEmoji] = useState("*");
  const [groupQuery, setGroupQuery] = usePersistedState(getGroupsPreferenceKey(userId), "");
  const [createGroupOpen, setCreateGroupOpen] = useState(false);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [sharingSummary, setSharingSummary] = useState(false);
  const [leaveDialogOpen, setLeaveDialogOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [leaveError, setLeaveError] = useState<string | null>(null);

  const favoriteSet = useMemo(() => new Set(favoriteGroupIds), [favoriteGroupIds]);
  const visibleGroups = useMemo(() => {
    const normalizedQuery = groupQuery.trim().toLowerCase();
    return groups
      .filter((group) => !normalizedQuery || `${group.group.name} ${group.group.description ?? ""}`.toLowerCase().includes(normalizedQuery))
      .sort((left, right) => Number(favoriteSet.has(right.group.id)) - Number(favoriteSet.has(left.group.id)));
  }, [favoriteSet, groupQuery, groups]);

  const selectedSummary = groups.find((group) => group.group.id === selectedGroupId) ?? groups[0];
  const selectedMembers = members.filter((member) => selectedSummary?.group.memberIds.includes(member.id));
  const activeAccountMembers = selectedMembers.filter((member) => member.kind === "account");
  const isBalanceSettled = selectedSummary ? Math.abs(selectedSummary.userBalance) < 0.01 : false;
  const hasAnotherAccountMember = activeAccountMembers.length > 1;
  const canLeaveNow = Boolean(selectedSummary) && isBalanceSettled && hasAnotherAccountMember;
  const isSelectedFavorite = selectedSummary ? favoriteSet.has(selectedSummary.group.id) : false;
  const memberNameMap = Object.fromEntries(members.map((member) => [member.id, member.name]));
  const chartItems = useMemo(
    () => groupRelationships.map((relationship) => ({
      id: relationship.member.id,
      name: relationship.member.name,
      amount: relationship.netBalance,
      flag: relationship.member.flag,
      avatarUrl: relationship.member.avatarUrl ?? null,
    })),
    [groupRelationships],
  );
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

  const leaveBalanceCopy = selectedSummary
    ? selectedSummary.userBalance > 0.009
      ? `You're still owed ${formatCurrency(selectedSummary.userBalance, currency)}`
      : selectedSummary.userBalance < -0.009
        ? `You still owe ${formatCurrency(Math.abs(selectedSummary.userBalance), currency)}`
        : "Your balance is settled"
    : "";

  const leaveStatusItems = [
    {
      id: "balance",
      title: isBalanceSettled ? "Balance settled" : "Balance still open",
      detail: leaveBalanceCopy,
      ready: isBalanceSettled,
    },
    {
      id: "members",
      title: hasAnotherAccountMember ? "Another member will stay" : "You're the last account in this group",
      detail: hasAnotherAccountMember ? `${activeAccountMembers.length} account members in group` : "Invite or keep another real member before leaving",
      ready: hasAnotherAccountMember,
    },
  ];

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

  async function handleCreateGroup() {
    if (!groupName.trim() || creatingGroup) {
      return;
    }

    setCreatingGroup(true);
    const result = await onCreateGroup({
      name: groupName.trim(),
      description: groupDescription.trim(),
      emoji: groupEmoji.trim() || "*",
    });
    setCreatingGroup(false);

    if (result.error) {
      return;
    }

    setGroupName("");
    setGroupDescription("");
    setGroupEmoji("*");
    setCreateGroupOpen(false);
    if (result.groupId) {
      onSelectGroup(result.groupId);
      setDetailsOpen(true);
    }
  }

  async function handleLeaveGroup() {
    if (!selectedSummary || leaving || !canLeaveNow) {
      return;
    }

    setLeaveError(null);
    setLeaving(true);
    const result = await onLeaveGroup(selectedSummary.group.id);
    setLeaving(false);

    if (result.error) {
      setLeaveError(result.error);
      return;
    }

    setLeaveDialogOpen(false);
    setDetailsOpen(false);
  }

  function handleLeaveDialogChange(open: boolean) {
    setLeaveDialogOpen(open);
    if (!open) {
      setLeaveError(null);
    }
  }

  function openGroupDetails(groupId: string) {
    onSelectGroup(groupId);
    setDetailsOpen(true);
  }

  return (
    <>
      <div className="space-y-6">
        <SectionHeader
          title="Groups"
          subtitle={groups.length ? "Search groups or pin the ones you open most." : undefined}
          action={<Button onClick={() => setCreateGroupOpen(true)}><Plus className="mr-2 h-4 w-4" />Create group</Button>}
        />

        {groups.length ? <SearchField value={groupQuery} onChange={setGroupQuery} placeholder="Search groups" /> : null}

        <div className="space-y-3">
          {visibleGroups.length ? visibleGroups.map((group) => (
            <GroupCard
              key={group.group.id}
              summary={group}
              currency={currency}
              favorite={favoriteSet.has(group.group.id)}
              onOpen={() => openGroupDetails(group.group.id)}
              onToggleFavorite={() => void onToggleFavorite(group.group.id)}
            />
          )) : <EmptyState title={groups.length ? "No groups found" : "No groups yet"} description={groups.length ? "Try a different search." : "Create your first group."} icon={<Layers3 className="h-6 w-6" />} action={!groups.length ? <Button onClick={() => setCreateGroupOpen(true)}><Plus className="mr-2 h-4 w-4" />Create group</Button> : undefined} />}
        </div>
      </div>

      <Sheet open={createGroupOpen} onOpenChange={setCreateGroupOpen}>
        <SheetContent className="sm:max-w-[30rem]">
          <SheetHeader>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">New group</p>
            <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Create a group</h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">Keep it short and easy to recognize.</p>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-[92px_1fr]">
              <Input value={groupEmoji} onChange={(event) => setGroupEmoji(event.target.value)} maxLength={2} placeholder="*" />
              <Input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Weekend trip" />
            </div>
            <Input value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} placeholder="Note (optional)" />
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setCreateGroupOpen(false)} disabled={creatingGroup}>Cancel</Button>
              <Button className="flex-1" disabled={!groupName.trim() || creatingGroup} onClick={() => void handleCreateGroup()}>
                <Plus className="mr-2 h-4 w-4" />{creatingGroup ? "Creating..." : "Create group"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={detailsOpen && Boolean(selectedSummary)} onOpenChange={setDetailsOpen}>
        <SheetContent className="sm:max-w-[42rem]">
          {selectedSummary ? (
            <div className="space-y-6">
              <SheetHeader>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Group</p>
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{selectedSummary.group.name}</h3>
                  <Button type="button" size="sm" variant={isSelectedFavorite ? "secondary" : "outline"} onClick={() => void onToggleFavorite(selectedSummary.group.id)}>
                    <Star className={`mr-2 h-4 w-4 ${isSelectedFavorite ? "fill-current" : ""}`} />
                    {isSelectedFavorite ? "Pinned" : "Pin"}
                  </Button>
                </div>
                {selectedSummary.group.description ? <p className="text-sm text-[color:var(--muted-foreground)]">{selectedSummary.group.description}</p> : null}
              </SheetHeader>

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

              <div className="space-y-4 rounded-[30px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <span className="grid h-14 w-14 place-items-center rounded-[24px] bg-[image:var(--hero-gradient)] text-2xl">{selectedSummary.group.emoji}</span>
                      <div>
                        <p className="font-medium text-[color:var(--foreground)]">{selectedSummary.group.name}</p>
                        <p className="text-sm text-[color:var(--muted-foreground)]">{selectedSummary.expenseCount} expenses</p>
                      </div>
                    </div>
                    <AvatarStack members={selectedMembers} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge>{formatCurrency(selectedSummary.group.totalExpenses, currency)} total</Badge>
                    <Badge>{selectedMembers.length} people</Badge>
                    <Badge>{selectedSummary.lastActivityLabel}</Badge>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Button className="min-w-[10.75rem]" onClick={onOpenExpense}><Plus className="mr-2 h-4 w-4" />Add expense</Button>
                  <Button variant="secondary" className="min-w-[10.75rem]" onClick={onOpenPeople}><UserPlus className="mr-2 h-4 w-4" />Add people</Button>
                  <Button variant="outline" className="min-w-[10.75rem]" onClick={() => groupSettlements[0] && onSettle(groupSettlements[0])} disabled={!groupSettlements.length}><HandCoins className="mr-2 h-4 w-4" />Settle next</Button>
                  <Button variant="outline" className="min-w-[10.75rem]" onClick={() => void shareBalanceSummary()} disabled={sharingSummary}><Share2 className="mr-2 h-4 w-4" />{sharingSummary ? "Preparing..." : "Share summary"}</Button>
                  <Button variant={isSelectedFavorite ? "secondary" : "outline"} className="min-w-[10.75rem]" onClick={() => void onToggleFavorite(selectedSummary.group.id)}><Star className={`mr-2 h-4 w-4 ${isSelectedFavorite ? "fill-current" : ""}`} />{isSelectedFavorite ? "Pinned" : "Pin group"}</Button>
                </div>

                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={() => handleLeaveDialogChange(true)}>
                    <LogOut className="mr-2 h-4 w-4" />Leave group
                  </Button>
                </div>
              </div>

              {chartItems.length ? <MoneyChart title="Balance chart" currency={currency} items={chartItems} /> : null}

              <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
                <div className="space-y-3">
                  <SectionHeader title="Balances" />
                  {groupRelationships.length ? groupRelationships.map((relationship) => <MemberCard key={relationship.member.id} relationship={relationship} currency={currency} />) : <EmptyState title="Nothing pending" description="Add an expense to see balances." icon={<HandCoins className="h-6 w-6" />} action={<Button className="min-w-[10.75rem]" onClick={onOpenExpense}><Plus className="mr-2 h-4 w-4" />Add expense</Button>} />}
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
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <Sheet open={leaveDialogOpen} onOpenChange={handleLeaveDialogChange}>
        <SheetContent className="sm:max-w-[31rem]">
          <SheetHeader>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Leave group</p>
            <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Leave {selectedSummary?.group.name ?? "group"}?</h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">Leave only when everything is settled. The group will stay for everyone else.</p>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            <div className="rounded-[30px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
              <div className="flex items-center gap-3">
                <div className="grid h-12 w-12 place-items-center rounded-[20px] bg-[image:var(--hero-gradient)] text-xl shadow-[0_12px_30px_rgba(213,94,136,0.18)]">
                  {selectedSummary?.group.emoji ?? "*"}
                </div>
                <div>
                  <p className="font-medium text-[color:var(--foreground)]">{selectedSummary?.group.name ?? "Group"}</p>
                  <p className="text-sm text-[color:var(--muted-foreground)]">{selectedSummary?.expenseCount ?? 0} expenses · {selectedMembers.length} people</p>
                </div>
              </div>
            </div>

            <div className="space-y-3 rounded-[30px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4">
              {leaveStatusItems.map((item) => (
                <div key={item.id} className="flex items-start gap-3 rounded-[24px] bg-[color:var(--surface-elevated)] px-3 py-3">
                  <div className={`mt-0.5 grid h-9 w-9 place-items-center rounded-2xl ${item.ready ? "bg-emerald-500/12 text-emerald-400" : "bg-amber-500/12 text-amber-300"}`}>
                    {item.ready ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-[color:var(--foreground)]">{item.title}</p>
                    <p className="text-sm text-[color:var(--muted-foreground)]">{item.detail}</p>
                  </div>
                </div>
              ))}
            </div>

            {leaveError ? <div className="rounded-[24px] border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{leaveError}</div> : null}

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" disabled={leaving} onClick={() => handleLeaveDialogChange(false)}>Stay here</Button>
              <Button className="flex-1" disabled={leaving || !canLeaveNow} onClick={() => void handleLeaveGroup()}>
                <LogOut className="mr-2 h-4 w-4" />{leaving ? "Leaving..." : canLeaveNow ? "Leave group" : "Settle first"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function getGroupsPreferenceKey(userId: string) {
  return `fairshare.groups.query:${userId}`;
}

