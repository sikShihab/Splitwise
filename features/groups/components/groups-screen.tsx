"use client";

import { useState } from "react";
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
  onSelectGroup,
  onCreateGroup,
}: {
  currency: CurrencyCode;
  groups: GroupSummary[];
  selectedGroupId: string;
  members: Member[];
  groupRelationships: MemberRelationship[];
  groupActivity: ActivityItem[];
  groupSettlements: Array<Settlement & { title?: string }>;
  onSelectGroup: (groupId: string) => void;
  onCreateGroup: (payload: { name: string; description: string; emoji: string }) => void;
}) {
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [groupEmoji, setGroupEmoji] = useState("*");

  const selectedSummary = groups.find((group) => group.group.id === selectedGroupId) ?? groups[0];
  const selectedMembers = members.filter((member) => selectedSummary?.group.memberIds.includes(member.id));
  const memberNameMap = Object.fromEntries(members.map((member) => [member.id, member.name]));

  return (
    <div className="space-y-6">
      <section className="space-y-4">
        <SectionHeader title="Groups" subtitle="Start clean, then build the shared spaces you actually need" />

        <Card>
          <CardContent className="space-y-4 p-5">
            <SectionHeader title="Create a group" subtitle="A flat, a trip, a couple plan, or a team budget" />
            <div className="grid gap-3 sm:grid-cols-[92px_1fr]">
              <Input value={groupEmoji} onChange={(event) => setGroupEmoji(event.target.value)} maxLength={2} placeholder="*" />
              <Input value={groupName} onChange={(event) => setGroupName(event.target.value)} placeholder="Group name" />
            </div>
            <Input value={groupDescription} onChange={(event) => setGroupDescription(event.target.value)} placeholder="Optional short description" />
            {!groupName.trim() ? <p className="text-sm text-[color:var(--muted-foreground)]">Add a group name to enable the button.</p> : null}
            <Button
              disabled={!groupName.trim()}
              onClick={() => {
                if (!groupName.trim()) {
                  return;
                }
                onCreateGroup({
                  name: groupName.trim(),
                  description: groupDescription.trim(),
                  emoji: groupEmoji.trim() || "*",
                });
                setGroupName("");
                setGroupDescription("");
                setGroupEmoji("*");
              }}
            >
              Create group
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {groups.length ? groups.map((group) => <GroupCard key={group.group.id} summary={group} currency={currency} onOpen={() => onSelectGroup(group.group.id)} />) : <EmptyState title="No groups yet. Create your first group." description="Groups keep people, expenses, and settlements organized from the start." />}
        </div>
      </section>

      {selectedSummary ? (
        <section className="space-y-4 rounded-[32px] border border-[color:var(--border)] bg-[color:var(--card)] p-5 shadow-[var(--card-shadow)]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="grid h-14 w-14 place-items-center rounded-[24px] bg-[image:var(--hero-gradient)] text-2xl">{selectedSummary.group.emoji}</span>
                <div>
                  <h2 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{selectedSummary.group.name}</h2>
                  <p className="text-sm text-[color:var(--muted-foreground)]">{selectedSummary.group.description}</p>
                </div>
              </div>
              <AvatarStack members={selectedMembers} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge>{formatCurrency(selectedSummary.group.totalExpenses, currency)} total</Badge>
              <Badge>{selectedSummary.expenseCount} expenses</Badge>
            </div>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
            <div className="space-y-3">
              <SectionHeader title="Balances" subtitle="Plain-language debt summaries" />
              {groupRelationships.length ? groupRelationships.map((relationship) => <MemberCard key={relationship.member.id} relationship={relationship} currency={currency} />) : <EmptyState title="All settled" description="No outstanding balances in this group yet." />}
            </div>
            <div className="space-y-3">
              <SectionHeader title="Suggested settlements" subtitle="The simplest payment path" />
              {groupSettlements.length ? groupSettlements.map((settlement) => <SettlementCard key={settlement.id} settlement={settlement} members={memberNameMap} currency={currency} />) : <EmptyState title="Nothing pending" description="Everything in this group is already balanced." />}
            </div>
          </div>

          <div className="space-y-3">
            <SectionHeader title="Group activity" subtitle="Recent items inside this group" />
            {groupActivity.length ? groupActivity.map((item) => <ActivityCard key={item.id} item={item} currency={currency} />) : <EmptyState title="No activity yet" description="Add the first shared cost and this group history will start here." />}
          </div>
        </section>
      ) : null}
    </div>
  );
}

