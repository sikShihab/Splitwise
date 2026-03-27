"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState, MemberCard, SectionHeader } from "@/components/shared/cards";
import { formatCurrency } from "@/lib/utils";
import { CurrencyCode, Invite, Member, MemberRelationship, PersonalDebt, PersonalDebtDirection, PersonalPerson } from "@/types/domain";

export function PeopleScreen({
  currency,
  currentUserId,
  currentUserEmail,
  currentGroupId,
  relationships,
  members,
  invites,
  personalPeople,
  personalDebts,
  personalRelationships,
  onCreateInvite,
  onAcceptInvite,
  onOpenGroups,
  onCreatePersonalPerson,
  onCreatePersonalDebt,
  onSettlePersonalDebt,
}: {
  currency: CurrencyCode;
  currentUserId: string;
  currentUserEmail: string;
  currentGroupId: string | null;
  relationships: MemberRelationship[];
  members: Member[];
  invites: Invite[];
  personalPeople: PersonalPerson[];
  personalDebts: PersonalDebt[];
  personalRelationships: MemberRelationship[];
  onCreateInvite: (invite: { groupId: string; email: string; message: string }) => void | Promise<void>;
  onAcceptInvite: (inviteId: string) => void | Promise<void>;
  onOpenGroups: () => void;
  onCreatePersonalPerson: (name: string) => void | Promise<void>;
  onCreatePersonalDebt: (debt: { personName: string; amount: number; direction: PersonalDebtDirection; note?: string }) => void | Promise<void>;
  onSettlePersonalDebt: (debtId: string) => void | Promise<void>;
}) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [personName, setPersonName] = useState("");
  const [direction, setDirection] = useState<PersonalDebtDirection>("you_owe");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const pendingForYou = useMemo(
    () => invites.filter((invite) => invite.email.toLowerCase() === currentUserEmail.toLowerCase() && !invite.acceptedAt),
    [currentUserEmail, invites],
  );
  const sentInvites = useMemo(
    () => invites.filter((invite) => invite.email.toLowerCase() !== currentUserEmail.toLowerCase() && !invite.acceptedAt),
    [currentUserEmail, invites],
  );
  const additionalMembers = members.filter((member) => member.id !== currentUserId);
  const activePersonalDebts = useMemo(
    () => personalDebts.filter((debt) => !debt.settledAt).sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)),
    [personalDebts],
  );
  const personalPeopleById = useMemo(() => new Map(personalPeople.map((person) => [person.id, person])), [personalPeople]);

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <SectionHeader title="People" subtitle="Real members, saved names, and debt reminders in one place" />
        <div className="space-y-3">
          {relationships.length ? relationships.map((relationship) => <MemberCard key={relationship.member.id} relationship={relationship} currency={currency} />) : <EmptyState title="No shared balances yet" description="As soon as you split expenses with a real member, their balance will appear here." />}
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeader title="Personal reminders" subtitle="Track who you owe and who owes you, even if they are not in the app" />
        <div className="space-y-3">
          {personalRelationships.length ? personalRelationships.map((relationship) => <MemberCard key={relationship.member.id} relationship={relationship} currency={currency} />) : <EmptyState title="No personal reminders yet" description="Add a name and amount below to keep personal debt notes inside the app." />}
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card>
          <CardContent className="space-y-4 p-5">
            <SectionHeader title="Invite by email" subtitle="Store a real pending invite for a group member" />
            <div className="space-y-3">
              <Input value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="friend@example.com" type="email" />
              <Button
                disabled={Boolean(currentGroupId) && !inviteEmail.trim()}
                onClick={async () => {
                  if (!currentGroupId) {
                    onOpenGroups();
                    return;
                  }
                  if (!inviteEmail.trim()) {
                    return;
                  }
                  await onCreateInvite({
                    groupId: currentGroupId,
                    email: inviteEmail.trim().toLowerCase(),
                    message: "Join my Fairshare group so our shared expenses stay in sync.",
                  });
                  setInviteEmail("");
                }}
              >
                {currentGroupId ? "Create invite" : "Open groups first"}
              </Button>
              {!currentGroupId ? <p className="text-sm text-[color:var(--muted-foreground)]">Create or open a group first to invite people.</p> : null}
            </div>
            <div className="space-y-2">
              {sentInvites.length ? sentInvites.map((invite) => (
                <div key={invite.id} className="rounded-2xl bg-[color:var(--secondary)] px-4 py-3 text-sm text-[color:var(--secondary-foreground)]">
                  <p className="font-medium">{invite.email}</p>
                  <p className="mt-1 text-xs opacity-80">Pending for {invite.groupName ?? "group"}</p>
                </div>
              )) : <EmptyState title="No sent invites yet" description="Invite real people by email and they can join the group from their own account." action={!currentGroupId ? <Button variant="outline" onClick={onOpenGroups}>Create a group first</Button> : undefined} /> }
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            <SectionHeader title="Invites for you" subtitle="Accept a real shared group invitation" />
            <div className="space-y-2">
              {pendingForYou.length ? pendingForYou.map((invite) => (
                <div key={invite.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[color:var(--secondary)] px-4 py-3 text-sm text-[color:var(--secondary-foreground)]">
                  <div>
                    <p className="font-medium">{invite.groupName ?? "Shared group invite"}</p>
                    <p className="mt-1 text-xs opacity-80">Sent to {invite.email}</p>
                  </div>
                  <Button size="sm" onClick={() => void onAcceptInvite(invite.id)}>Join</Button>
                </div>
              )) : <EmptyState title="No pending invites" description="If someone invites you into a group, it will appear here instantly." />}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            <SectionHeader title="Track by name" subtitle="Save a local reminder without needing an email invite" />
            <div className="space-y-3">
              <Input list="saved-people-list" value={personName} onChange={(event) => setPersonName(event.target.value)} placeholder="Person name" />
              <datalist id="saved-people-list">
                {personalPeople.map((person) => <option key={person.id} value={person.name} />)}
              </datalist>
              <select value={direction} onChange={(event) => setDirection(event.target.value as PersonalDebtDirection)} className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
                <option value="you_owe">I owe them</option>
                <option value="owes_you">They owe me</option>
              </select>
              <Input value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Amount" type="number" min="0" step="0.01" />
              <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Optional note" />
              <div className="flex flex-wrap gap-3">
                <Button
                  disabled={!personName.trim() || !amount.trim()}
                  onClick={async () => {
                    if (!personName.trim() || !amount.trim()) {
                      return;
                    }
                    await onCreatePersonalDebt({
                      personName: personName.trim(),
                      amount: Number(amount),
                      direction,
                      note: note.trim() || undefined,
                    });
                    setPersonName("");
                    setAmount("");
                    setNote("");
                    setDirection("you_owe");
                  }}
                >
                  Save reminder
                </Button>
                <Button
                  variant="outline"
                  disabled={!personName.trim()}
                  onClick={async () => {
                    if (!personName.trim()) {
                      return;
                    }
                    await onCreatePersonalPerson(personName.trim());
                    setPersonName("");
                  }}
                >
                  Save name only
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-3">
        <SectionHeader title="Open reminder list" subtitle="Every saved personal debt stays here until you settle it" />
        <div className="space-y-3">
          {activePersonalDebts.length ? activePersonalDebts.map((debt) => {
            const person = personalPeopleById.get(debt.personId);
            const label = debt.direction === "owes_you"
              ? `${person?.name ?? "Someone"} owes you ${formatCurrency(debt.amount, currency)}`
              : `You owe ${person?.name ?? "someone"} ${formatCurrency(debt.amount, currency)}`;

            return (
              <Card key={debt.id}>
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-[color:var(--foreground)]">{label}</p>
                    <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{debt.note || "No note added"}</p>
                    <p className="mt-2 text-xs text-[color:var(--muted-foreground)]">Saved {new Date(debt.createdAt).toLocaleDateString()}</p>
                  </div>
                  <Button variant="outline" onClick={() => void onSettlePersonalDebt(debt.id)}>Settle</Button>
                </CardContent>
              </Card>
            );
          }) : <EmptyState title="Nothing waiting to be settled" description="Personal reminders you save here will stay visible until you mark them as settled." />}
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeader title="Saved people" subtitle="Names you have stored locally for quick reminders" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {personalPeople.length ? personalPeople.map((person) => (
            <Card key={person.id}>
              <CardContent className="space-y-2 p-5">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[color:var(--secondary)] text-lg font-semibold text-[color:var(--foreground)]">
                  {person.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "P"}
                </div>
                <p className="font-medium text-[color:var(--foreground)]">{person.name}</p>
                <p className="text-sm text-[color:var(--muted-foreground)]">Saved locally on this device</p>
              </CardContent>
            </Card>
          )) : <EmptyState title="No saved names yet" description="Use the tracker above to save someone by name, even before you add an amount." />}
        </div>
      </section>

      <section className="space-y-3">
        <SectionHeader title="Shared members" subtitle="The real people you share groups with" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {additionalMembers.length ? additionalMembers.map((member) => (
            <Card key={member.id}>
              <CardContent className="space-y-2 p-5">
                <div className="grid h-12 w-12 place-items-center overflow-hidden rounded-2xl bg-[color:var(--secondary)] text-lg">
                  {member.avatarUrl ? <img src={member.avatarUrl} alt={member.name} className="h-full w-full object-cover" /> : member.avatar}
                </div>
                <p className="font-medium text-[color:var(--foreground)]">{member.name}</p>
                <p className="text-sm text-[color:var(--muted-foreground)]">{member.email || "No email yet"}</p>
              </CardContent>
            </Card>
          )) : <EmptyState title="Only you are here so far" description="Invite someone into a group and they will appear here as a real member." />}
        </div>
      </section>
    </div>
  );
}


