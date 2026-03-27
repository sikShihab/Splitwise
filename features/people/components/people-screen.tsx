"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Mail, Pencil, Trash2, UserPlus, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CountryFlag } from "@/components/shared/country-flag";
import { EmptyState, MemberCard, SectionHeader } from "@/components/shared/cards";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { countryOptions, formatCurrency } from "@/lib/utils";
import { CurrencyCode, Invite, MemberRelationship, PersonalDebt, PersonalDebtDirection, PersonalPerson } from "@/types/domain";

export function PeopleScreen({
  currency,
  currentUserEmail,
  currentGroupId,
  currentGroupName,
  relationships,
  invites,
  personalPeople,
  personalDebts,
  onCreateInvite,
  onAcceptInvite,
  onOpenGroups,
  onCreatePersonalPerson,
  onUpdatePersonalPerson,
  onDeletePersonalPerson,
  onCreatePersonalDebt,
  onSettlePersonalDebt,
}: {
  currency: CurrencyCode;
  currentUserEmail: string;
  currentGroupId: string | null;
  currentGroupName: string | null;
  relationships: MemberRelationship[];
  invites: Invite[];
  personalPeople: PersonalPerson[];
  personalDebts: PersonalDebt[];
  onCreateInvite: (invite: { groupId: string; email: string; message: string }) => void | Promise<void>;
  onAcceptInvite: (inviteId: string) => void | Promise<void>;
  onOpenGroups: () => void;
  onCreatePersonalPerson: (payload: { name: string; email?: string; flag?: PersonalPerson["flag"]; groupId?: string | null }) => void | Promise<void>;
  onUpdatePersonalPerson: (personId: string, payload: { name?: string; email?: string; flag?: PersonalPerson["flag"]; addGroupId?: string | null }) => void | Promise<void>;
  onDeletePersonalPerson: (personId: string) => void | Promise<void>;
  onCreatePersonalDebt: (debt: { personId?: string; personName?: string; amount: number; direction: PersonalDebtDirection; note?: string }) => void | Promise<void>;
  onSettlePersonalDebt: (debtId: string) => void | Promise<void>;
}) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [personName, setPersonName] = useState("");
  const [personEmail, setPersonEmail] = useState("");
  const [personFlag, setPersonFlag] = useState<PersonalPerson["flag"]>("BD");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editFlag, setEditFlag] = useState<PersonalPerson["flag"]>("BD");
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [direction, setDirection] = useState<PersonalDebtDirection>("you_owe");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  const pendingForYou = useMemo(() => invites.filter((invite) => invite.email.toLowerCase() === currentUserEmail.toLowerCase() && !invite.acceptedAt), [currentUserEmail, invites]);
  const sentInvites = useMemo(() => invites.filter((invite) => invite.email.toLowerCase() !== currentUserEmail.toLowerCase() && !invite.acceptedAt), [currentUserEmail, invites]);
  const activePersonalDebts = useMemo(() => personalDebts.filter((debt) => !debt.settledAt).sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt)), [personalDebts]);
  const personalPeopleById = useMemo(() => new Map(personalPeople.map((person) => [person.id, person])), [personalPeople]);
  const selectedCountry = countryOptions.find((option) => option.code === personFlag);
  const selectedEditCountry = countryOptions.find((option) => option.code === editFlag);

  async function shareInviteLink(inviteId: string) {
    const link = `${window.location.origin}?invite=${inviteId}`;
    const text = `Join my FairShare group: ${link}`;
    if (navigator.share) {
      await navigator.share({ title: "Join my FairShare group", text, url: link });
      return;
    }
    await navigator.clipboard.writeText(text);
  }

  return (
    <div className="space-y-6">
      {currentGroupId ? (
        <section className="space-y-3">
          {currentGroupName ? <SectionHeader title={currentGroupName} /> : null}
          <div className="space-y-3">
            {relationships.length ? relationships.map((relationship) => <MemberCard key={relationship.member.id} relationship={relationship} currency={currency} />) : <EmptyState title="No shared balances yet" description="Add someone to this group." icon={<Users2 className="h-6 w-6" />} />}
          </div>
        </section>
      ) : (
        <EmptyState title="No group selected" description="Open a group to see people." icon={<Users2 className="h-6 w-6" />} action={<Button onClick={onOpenGroups}><Users2 className="mr-2 h-4 w-4" />Open groups</Button>} />
      )}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardContent className="space-y-4 p-5">
            <SectionHeader title="Add person" />
            <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
              <Input value={personName} onChange={(event) => setPersonName(event.target.value)} placeholder="Person name" />
              <Input value={personEmail} onChange={(event) => setPersonEmail(event.target.value)} placeholder="Email (optional)" type="email" />
            </div>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
              <div className="flex items-center gap-2 rounded-2xl bg-[color:var(--secondary)] px-3 py-2 text-sm text-[color:var(--secondary-foreground)]">
                <CountryFlag code={personFlag} />
                <span>{selectedCountry?.label ?? "Country"}</span>
              </div>
              <select value={personFlag} onChange={(event) => setPersonFlag(event.target.value as PersonalPerson["flag"])} className="h-12 min-w-[180px] rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
                {countryOptions.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
              </select>
            </div>
            <Button
              disabled={!personName.trim()}
              onClick={async () => {
                await onCreatePersonalPerson({ name: personName.trim(), email: personEmail.trim() || undefined, flag: personFlag, groupId: currentGroupId });
                setPersonName("");
                setPersonEmail("");
                setPersonFlag("BD");
              }}
            >
              <UserPlus className="mr-2 h-4 w-4" />
              {currentGroupId ? "Add to group" : "Save person"}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-4 p-5">
            <SectionHeader title="Invites" />
            <div className="flex gap-3">
              <Input value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="Invite by email" type="email" />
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
                  await onCreateInvite({ groupId: currentGroupId, email: inviteEmail.trim().toLowerCase(), message: "Join my FairShare group." });
                  setInviteEmail("");
                }}
              >
                <Mail className="h-4 w-4" />
              </Button>
            </div>

            {(pendingForYou.length || sentInvites.length) ? (
              <div className="space-y-2">
                {pendingForYou.map((invite) => (
                  <div key={invite.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[color:var(--secondary)] px-4 py-3 text-sm text-[color:var(--secondary-foreground)]">
                    <p className="font-medium">{invite.groupName ?? "Group invite"}</p>
                    <Button size="icon" variant="secondary" onClick={() => void onAcceptInvite(invite.id)} aria-label="Join invite"><Check className="h-4 w-4" /></Button>
                  </div>
                ))}
                {sentInvites.map((invite) => (
                  <div key={invite.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[color:var(--secondary)] px-4 py-3 text-sm text-[color:var(--secondary-foreground)]">
                    <p className="truncate font-medium">{invite.email}</p>
                    <div className="flex gap-2">
                      <Button size="icon" variant="outline" onClick={() => void shareInviteLink(invite.id)} aria-label="Share invite"><Mail className="h-4 w-4" /></Button>
                      <Button size="icon" variant="secondary" onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}?invite=${invite.id}`); }} aria-label="Copy invite link"><Copy className="h-4 w-4" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState title="No invites" description="Send one when you're ready." icon={<Mail className="h-6 w-6" />} />
            )}
          </CardContent>
        </Card>
      </div>

      <section className="space-y-3">
        {personalPeople.length ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {personalPeople.map((person) => {
              const inCurrentGroup = currentGroupId ? person.groupIds.includes(currentGroupId) : false;
              return (
                <Card key={person.id}>
                  <CardContent className="space-y-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <PersonAvatar name={person.name} flag={person.flag} />
                        <div>
                          <p className="font-medium text-[color:var(--foreground)]">{person.name}</p>
                          <p className="text-sm text-[color:var(--muted-foreground)]">{person.email || "No email"}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {!inCurrentGroup && currentGroupId ? <Button size="icon" variant="outline" onClick={() => void onUpdatePersonalPerson(person.id, { addGroupId: currentGroupId })} aria-label={`Add ${person.name} to group`}><UserPlus className="h-4 w-4" /></Button> : null}
                        <Button size="icon" variant="secondary" onClick={() => { setEditingId(person.id); setEditName(person.name); setEditEmail(person.email || ""); setEditFlag(person.flag); }} aria-label={`Edit ${person.name}`}><Pencil className="h-4 w-4" /></Button>
                        <Button size="icon" variant="outline" onClick={async () => { if (window.confirm(`Remove ${person.name}?`)) { await onDeletePersonalPerson(person.id); } }} aria-label={`Remove ${person.name}`}><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>

                    {editingId === person.id ? (
                      <div className="space-y-3">
                        <Input value={editName} onChange={(event) => setEditName(event.target.value)} placeholder="Name" />
                        <Input value={editEmail} onChange={(event) => setEditEmail(event.target.value)} placeholder="Email" />
                        <div className="flex items-center gap-2 rounded-2xl bg-[color:var(--secondary)] px-3 py-2 text-sm text-[color:var(--secondary-foreground)]">
                          <CountryFlag code={editFlag} />
                          <span>{selectedEditCountry?.label ?? "Country"}</span>
                        </div>
                        <select value={editFlag} onChange={(event) => setEditFlag(event.target.value as PersonalPerson["flag"])} className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
                          {countryOptions.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
                        </select>
                        <div className="flex gap-3">
                          <Button size="sm" onClick={async () => { await onUpdatePersonalPerson(person.id, { name: editName, email: editEmail, flag: editFlag }); setEditingId(null); }}><Check className="mr-2 h-4 w-4" />Save</Button>
                          <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>Cancel</Button>
                        </div>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <EmptyState title="No people yet" description="Add someone to start splitting." icon={<UserPlus className="h-6 w-6" />} action={currentGroupId ? undefined : <Button onClick={onOpenGroups}><Users2 className="mr-2 h-4 w-4" />Open groups</Button>} />
        )}
      </section>

      <section className="space-y-3">
        <Card>
          <CardContent className="space-y-4 p-5">
            <SectionHeader title="Reminder" />
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              <select value={selectedPersonId} onChange={(event) => setSelectedPersonId(event.target.value)} className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
                <option value="">Choose a person</option>
                {personalPeople.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}
              </select>
              <select value={direction} onChange={(event) => setDirection(event.target.value as PersonalDebtDirection)} className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]">
                <option value="you_owe">I owe them</option>
                <option value="owes_you">They owe me</option>
              </select>
              <Input value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Amount" type="number" min="0" step="0.01" />
              <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note (optional)" />
            </div>
            <Button
              disabled={!selectedPersonId || !amount.trim()}
              onClick={async () => {
                await onCreatePersonalDebt({ personId: selectedPersonId || undefined, amount: Number(amount), direction, note: note.trim() || undefined });
                setSelectedPersonId("");
                setAmount("");
                setNote("");
                setDirection("you_owe");
              }}
            >
              <Check className="mr-2 h-4 w-4" />Save reminder
            </Button>
          </CardContent>
        </Card>

        <div className="space-y-3">
          {activePersonalDebts.length ? activePersonalDebts.map((debt) => {
            const person = personalPeopleById.get(debt.personId);
            const label = debt.direction === "owes_you" ? `${person?.name ?? "Someone"} owes you ${formatCurrency(debt.amount, currency)}` : `You owe ${person?.name ?? "someone"} ${formatCurrency(debt.amount, currency)}`;
            return (
              <Card key={debt.id}>
                <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-medium text-[color:var(--foreground)]">{label}</p>
                    <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{debt.note || "No note"}</p>
                  </div>
                  <Button variant="outline" size="icon" onClick={() => void onSettlePersonalDebt(debt.id)} aria-label="Mark reminder settled"><Check className="h-4 w-4" /></Button>
                </CardContent>
              </Card>
            );
          }) : <EmptyState title="No reminders" description="Your reminders show up here." icon={<Users2 className="h-6 w-6" />} />}
        </div>
      </section>
    </div>
  );
}
