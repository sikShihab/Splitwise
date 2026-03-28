"use client";

import { type ReactNode, useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, Mail, Pencil, Star, Trash2, UserPlus, Users2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { CountryFlag } from "@/components/shared/country-flag";
import { EmptyState, MemberCard, SectionHeader } from "@/components/shared/cards";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { SearchField } from "@/components/shared/selectors";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { cn, countryOptions, formatCurrency } from "@/lib/utils";
import { CurrencyCode, Invite, MemberRelationship, PersonalDebt, PersonalDebtDirection, PersonalPerson } from "@/types/domain";

export function PeopleScreen({
  userId,
  currency,
  currentUserEmail,
  currentGroupId,
  currentGroupName,
  relationships,
  invites,
  personalPeople,
  favoritePersonIds,
  personalDebts,
  onCreateInvite,
  onAcceptInvite,
  onOpenGroups,
  onToggleFavorite,
  onCreatePersonalPerson,
  onUpdatePersonalPerson,
  onDeletePersonalPerson,
  onCreatePersonalDebt,
  onSettlePersonalDebt,
}: {
  userId: string;
  currency: CurrencyCode;
  currentUserEmail: string;
  currentGroupId: string | null;
  currentGroupName: string | null;
  relationships: MemberRelationship[];
  invites: Invite[];
  personalPeople: PersonalPerson[];
  favoritePersonIds: string[];
  personalDebts: PersonalDebt[];
  onCreateInvite: (invite: { groupId: string; email: string; message: string }) => void | Promise<void>;
  onAcceptInvite: (inviteId: string) => void | Promise<void>;
  onOpenGroups: () => void;
  onToggleFavorite: (personId: string) => void | Promise<void>;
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
  const [peopleQuery, setPeopleQuery] = usePersistedState(getPeoplePreferenceKey(userId, "people-query"), "");
  const [reminderQuery, setReminderQuery] = usePersistedState(getPeoplePreferenceKey(userId, "reminder-query"), "");
  const [reminderFilter, setReminderFilter] = usePersistedState<"all" | PersonalDebtDirection>(getPeoplePreferenceKey(userId, "reminder-filter"), "all");
  const [reminderSort, setReminderSort] = usePersistedState<"newest" | "oldest" | "highest">(getPeoplePreferenceKey(userId, "reminder-sort"), "newest");
  const [detailPersonId, setDetailPersonId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editFlag, setEditFlag] = useState<PersonalPerson["flag"]>("BD");
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [direction, setDirection] = useState<PersonalDebtDirection>("you_owe");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [deletePersonId, setDeletePersonId] = useState<string | null>(null);
  const [deletingPerson, setDeletingPerson] = useState(false);

  const favoriteSet = useMemo(() => new Set(favoritePersonIds), [favoritePersonIds]);
  const pendingForYou = useMemo(() => invites.filter((invite) => invite.email.toLowerCase() === currentUserEmail.toLowerCase() && !invite.acceptedAt), [currentUserEmail, invites]);
  const sentInvites = useMemo(() => invites.filter((invite) => invite.email.toLowerCase() !== currentUserEmail.toLowerCase() && !invite.acceptedAt), [currentUserEmail, invites]);
  const activePersonalDebts = useMemo(() => personalDebts.filter((debt) => !debt.settledAt), [personalDebts]);
  const personalPeopleById = useMemo(() => new Map(personalPeople.map((person) => [person.id, person])), [personalPeople]);
  const detailPerson = detailPersonId ? personalPeopleById.get(detailPersonId) ?? null : null;
  const deleteTarget = deletePersonId ? personalPeopleById.get(deletePersonId) ?? null : null;
  const detailReminders = detailPerson ? activePersonalDebts.filter((debt) => debt.personId === detailPerson.id) : [];

  const filteredPeople = useMemo(() => {
    const normalizedQuery = peopleQuery.trim().toLowerCase();
    return personalPeople
      .filter((person) => !normalizedQuery || `${person.name} ${person.email ?? ""}`.toLowerCase().includes(normalizedQuery))
      .sort((left, right) => Number(favoriteSet.has(right.id)) - Number(favoriteSet.has(left.id)));
  }, [favoriteSet, peopleQuery, personalPeople]);

  const filteredReminders = useMemo(() => {
    const normalizedQuery = reminderQuery.trim().toLowerCase();
    return activePersonalDebts.filter((debt) => {
      const person = personalPeopleById.get(debt.personId);
      const matchesQuery = !normalizedQuery || `${person?.name ?? ""} ${debt.note ?? ""}`.toLowerCase().includes(normalizedQuery);
      const matchesFilter = reminderFilter === "all" || debt.direction === reminderFilter;
      return matchesQuery && matchesFilter;
    }).sort((left, right) => {
      if (reminderSort === "highest") {
        return right.amount - left.amount;
      }
      return reminderSort === "newest"
        ? Date.parse(right.createdAt) - Date.parse(left.createdAt)
        : Date.parse(left.createdAt) - Date.parse(right.createdAt);
    });
  }, [activePersonalDebts, personalPeopleById, reminderFilter, reminderQuery, reminderSort]);

  function openPersonDetails(person: PersonalPerson) {
    setDetailPersonId(person.id);
    setEditName(person.name);
    setEditEmail(person.email || "");
    setEditFlag(person.flag);
  }

  async function shareInviteLink(inviteId: string) {
    const link = `${window.location.origin}?invite=${inviteId}`;
    const text = `Join my FairShare group: ${link}`;
    if (navigator.share) {
      await navigator.share({ title: "Join my FairShare group", text, url: link });
      return;
    }
    await navigator.clipboard.writeText(text);
  }

  async function handleDeletePerson() {
    if (!deleteTarget || deletingPerson) {
      return;
    }

    setDeletingPerson(true);
    await onDeletePersonalPerson(deleteTarget.id);
    setDeletingPerson(false);
    setDeletePersonId(null);
    if (detailPersonId === deleteTarget.id) {
      setDetailPersonId(null);
    }
  }

  function handleDeleteSheetChange(open: boolean) {
    if (!open) {
      setDeletePersonId(null);
      setDeletingPerson(false);
    }
  }

  return (
    <>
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
              <Select value={personFlag} onValueChange={(value) => setPersonFlag(value as PersonalPerson["flag"])}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose country" />
                </SelectTrigger>
                <SelectContent>
                  {countryOptions.map((option) => (
                    <SelectItem key={option.code} value={option.code}>
                      <span className="flex items-center gap-2">
                        <CountryFlag code={option.code} />
                        <span>{option.label}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                      <CompactActionButton variant="secondary" icon={<Check className="h-4 w-4" />} label="Join" onClick={() => void onAcceptInvite(invite.id)} ariaLabel="Join invite" />
                    </div>
                  ))}
                  {sentInvites.map((invite) => (
                    <div key={invite.id} className="flex items-center justify-between gap-3 rounded-2xl bg-[color:var(--secondary)] px-4 py-3 text-sm text-[color:var(--secondary-foreground)]">
                      <p className="truncate font-medium">{invite.email}</p>
                      <div className="flex gap-2">
                        <CompactActionButton variant="outline" icon={<Mail className="h-4 w-4" />} label="Share" onClick={() => void shareInviteLink(invite.id)} ariaLabel="Share invite" />
                        <CompactActionButton variant="secondary" icon={<Copy className="h-4 w-4" />} label="Copy" onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}?invite=${invite.id}`); }} ariaLabel="Copy invite link" />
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
          <SectionHeader title="People" subtitle={personalPeople.length ? "Search saved people or pin the ones you use most." : undefined} />
          {personalPeople.length ? <SearchField value={peopleQuery} onChange={setPeopleQuery} placeholder="Search people" /> : null}
          {filteredPeople.length ? (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredPeople.map((person) => {
                const inCurrentGroup = currentGroupId ? person.groupIds.includes(currentGroupId) : false;
                const reminderCount = activePersonalDebts.filter((debt) => debt.personId === person.id).length;
                const isFavorite = favoriteSet.has(person.id);
                return (
                  <Card key={person.id} className="cursor-pointer transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_rgba(28,25,43,0.08)]" onClick={() => openPersonDetails(person)}>
                    <CardContent className="space-y-4 p-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <PersonAvatar name={person.name} flag={person.flag} />
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-[color:var(--foreground)]">{person.name}</p>
                              {isFavorite ? <span className="inline-flex h-6 items-center rounded-full bg-amber-400/12 px-2 text-[11px] font-semibold text-amber-300">Pinned</span> : null}
                            </div>
                            <p className="text-sm text-[color:var(--muted-foreground)]">{person.email || "No email"}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 sm:justify-end" onClick={(event) => event.stopPropagation()}>
                          <CompactActionButton variant={isFavorite ? "secondary" : "outline"} icon={<Star className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />} label={isFavorite ? "Pinned" : "Pin"} onClick={() => void onToggleFavorite(person.id)} ariaLabel={`${isFavorite ? "Unpin" : "Pin"} ${person.name}`} />
                          {!inCurrentGroup && currentGroupId ? <CompactActionButton variant="outline" icon={<UserPlus className="h-4 w-4" />} label="Add" onClick={() => void onUpdatePersonalPerson(person.id, { addGroupId: currentGroupId })} ariaLabel={`Add ${person.name} to group`} /> : null}
                          <CompactActionButton variant="secondary" icon={<Pencil className="h-4 w-4" />} label="Edit" onClick={() => openPersonDetails(person)} ariaLabel={`Edit ${person.name}`} />
                          <CompactActionButton variant="outline" icon={<Trash2 className="h-4 w-4" />} label="Remove" onClick={() => setDeletePersonId(person.id)} ariaLabel={`Remove ${person.name}`} />
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-full bg-[color:var(--secondary)] px-3 py-2 text-xs font-medium text-[color:var(--secondary-foreground)]">{inCurrentGroup ? "In current group" : "Saved"}</span>
                        <span className="rounded-full bg-[color:var(--surface)] px-3 py-2 text-xs font-medium text-[color:var(--muted-foreground)]">{reminderCount} reminder{reminderCount === 1 ? "" : "s"}</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <EmptyState title={personalPeople.length ? "No people found" : "No people yet"} description={personalPeople.length ? "Try a different search." : "Add someone to start splitting."} icon={<UserPlus className="h-6 w-6" />} action={!personalPeople.length && !currentGroupId ? <Button onClick={onOpenGroups}><Users2 className="mr-2 h-4 w-4" />Open groups</Button> : undefined} />
          )}
        </section>

        <section className="space-y-3">
          <SectionHeader title="Reminders" subtitle={activePersonalDebts.length ? "Filter and sort reminders when the list gets longer." : undefined} />
          {activePersonalDebts.length ? (
            <div className="grid gap-3 lg:grid-cols-[1.2fr_0.8fr_0.8fr]">
              <SearchField value={reminderQuery} onChange={setReminderQuery} placeholder="Search reminders" />
              <Select value={reminderFilter} onValueChange={(value) => setReminderFilter(value as typeof reminderFilter)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All reminders</SelectItem>
                  <SelectItem value="you_owe">I owe them</SelectItem>
                  <SelectItem value="owes_you">They owe me</SelectItem>
                </SelectContent>
              </Select>
              <Select value={reminderSort} onValueChange={(value) => setReminderSort(value as typeof reminderSort)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">Newest first</SelectItem>
                  <SelectItem value="oldest">Oldest first</SelectItem>
                  <SelectItem value="highest">Highest amount</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ) : null}

          <Card>
            <CardContent className="space-y-4 p-5">
              <SectionHeader title="Add reminder" />
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <Select value={selectedPersonId || undefined} onValueChange={setSelectedPersonId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a person" />
                  </SelectTrigger>
                  <SelectContent>
                    {filteredPeople.length ? filteredPeople.map((person) => <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>) : personalPeople.map((person) => <SelectItem key={person.id} value={person.id}>{person.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={direction} onValueChange={(value) => setDirection(value as PersonalDebtDirection)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="you_owe">I owe them</SelectItem>
                    <SelectItem value="owes_you">They owe me</SelectItem>
                  </SelectContent>
                </Select>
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
            {filteredReminders.length ? filteredReminders.map((debt) => {
              const person = personalPeopleById.get(debt.personId);
              const label = debt.direction === "owes_you" ? `${person?.name ?? "Someone"} owes you ${formatCurrency(debt.amount, currency)}` : `You owe ${person?.name ?? "someone"} ${formatCurrency(debt.amount, currency)}`;
              return (
                <Card key={debt.id}>
                  <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-[color:var(--foreground)]">{label}</p>
                      <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{debt.note || "No note"}</p>
                    </div>
                    <CompactActionButton variant="outline" icon={<Check className="h-4 w-4" />} label="Settled" onClick={() => void onSettlePersonalDebt(debt.id)} ariaLabel="Mark reminder settled" />
                  </CardContent>
                </Card>
              );
            }) : <EmptyState title={activePersonalDebts.length ? "No reminders found" : "No reminders"} description={activePersonalDebts.length ? "Try a different search or filter." : "Your reminders show up here."} icon={<Users2 className="h-6 w-6" />} />}
          </div>
        </section>
      </div>

      <Sheet open={Boolean(detailPerson)} onOpenChange={(open) => { if (!open) setDetailPersonId(null); }}>
        <SheetContent className="sm:max-w-[32rem]">
          {detailPerson ? (
            <div className="space-y-5">
              <SheetHeader>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Person</p>
                <div className="flex min-w-0 items-center gap-3">
                  <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">{detailPerson.name}</h3>
                  <Button type="button" size="sm" variant={favoriteSet.has(detailPerson.id) ? "secondary" : "outline"} onClick={() => void onToggleFavorite(detailPerson.id)}>
                    <Star className={`mr-2 h-4 w-4 ${favoriteSet.has(detailPerson.id) ? "fill-current" : ""}`} />
                    {favoriteSet.has(detailPerson.id) ? "Pinned" : "Pin"}
                  </Button>
                </div>
                <p className="text-sm text-[color:var(--muted-foreground)]">Keep their details and reminders in one place.</p>
              </SheetHeader>

              <div className="rounded-[30px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
                <div className="flex min-w-0 items-center gap-3">
                  <PersonAvatar name={detailPerson.name} flag={detailPerson.flag} className="h-14 w-14" />
                  <div className="min-w-0">
                    <p className="font-medium text-[color:var(--foreground)]">{detailPerson.name}</p>
                    <p className="truncate text-sm text-[color:var(--muted-foreground)]">{detailPerson.email || "No email saved"}</p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {favoriteSet.has(detailPerson.id) ? <span className="rounded-full bg-amber-400/12 px-3 py-2 text-xs font-medium text-amber-300">Pinned</span> : null}
                  <span className="rounded-full bg-[color:var(--secondary)] px-3 py-2 text-xs font-medium text-[color:var(--secondary-foreground)]">{detailReminders.length} reminder{detailReminders.length === 1 ? "" : "s"}</span>
                  <span className="rounded-full bg-[color:var(--surface-elevated)] px-3 py-2 text-xs font-medium text-[color:var(--muted-foreground)]">{detailPerson.groupIds.length} group{detailPerson.groupIds.length === 1 ? "" : "s"}</span>
                </div>
              </div>

              <div className="space-y-3 rounded-[30px] border border-[color:var(--border)] bg-[color:var(--surface)] p-5">
                <SectionHeader title="Details" />
                <Input value={editName} onChange={(event) => setEditName(event.target.value)} placeholder="Name" />
                <Input value={editEmail} onChange={(event) => setEditEmail(event.target.value)} placeholder="Email" />
                <Select value={editFlag} onValueChange={(value) => setEditFlag(value as PersonalPerson["flag"])}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose country" />
                  </SelectTrigger>
                  <SelectContent>
                    {countryOptions.map((option) => (
                      <SelectItem key={option.code} value={option.code}>
                        <span className="flex items-center gap-2">
                          <CountryFlag code={option.code} />
                          <span>{option.label}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={async () => { await onUpdatePersonalPerson(detailPerson.id, { name: editName, email: editEmail, flag: editFlag }); setDetailPersonId(detailPerson.id); }}><Check className="mr-2 h-4 w-4" />Save changes</Button>
                  {currentGroupId && !detailPerson.groupIds.includes(currentGroupId) ? <Button variant="outline" onClick={() => void onUpdatePersonalPerson(detailPerson.id, { addGroupId: currentGroupId })}><UserPlus className="mr-2 h-4 w-4" />Add to group</Button> : null}
                  <Button variant={favoriteSet.has(detailPerson.id) ? "secondary" : "outline"} onClick={() => void onToggleFavorite(detailPerson.id)}><Star className={`mr-2 h-4 w-4 ${favoriteSet.has(detailPerson.id) ? "fill-current" : ""}`} />{favoriteSet.has(detailPerson.id) ? "Pinned" : "Pin"}</Button>
                  <Button variant="outline" onClick={() => setDeletePersonId(detailPerson.id)}><Trash2 className="mr-2 h-4 w-4" />Remove</Button>
                </div>
              </div>

              {detailReminders.length ? (
                <div className="space-y-3">
                  <SectionHeader title="Reminders" />
                  {detailReminders.map((debt) => {
                    const label = debt.direction === "owes_you" ? `${detailPerson.name} owes you ${formatCurrency(debt.amount, currency)}` : `You owe ${detailPerson.name} ${formatCurrency(debt.amount, currency)}`;
                    return (
                      <Card key={debt.id}>
                        <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <p className="font-medium text-[color:var(--foreground)]">{label}</p>
                            <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{debt.note || "No note"}</p>
                          </div>
                          <CompactActionButton variant="outline" icon={<Check className="h-4 w-4" />} label="Settled" onClick={() => void onSettlePersonalDebt(debt.id)} ariaLabel="Mark reminder settled" />
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}
        </SheetContent>
      </Sheet>

      <Sheet open={Boolean(deletePersonId)} onOpenChange={handleDeleteSheetChange}>
        <SheetContent className="sm:max-w-[29rem]">
          <SheetHeader>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Remove person</p>
            <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Remove {deleteTarget?.name ?? "this person"}?</h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">Their saved reminders will be removed too. You can add them again later.</p>
          </SheetHeader>

          <div className="mt-6 space-y-4">
            <div className="rounded-[30px] border border-[color:var(--border)] bg-[color:var(--surface)] p-4 shadow-[0_18px_40px_rgba(15,23,42,0.08)]">
              <div className="flex min-w-0 items-center gap-3">
                <PersonAvatar name={deleteTarget?.name ?? "Person"} flag={deleteTarget?.flag ?? "BD"} />
                <div className="min-w-0">
                  <p className="font-medium text-[color:var(--foreground)]">{deleteTarget?.name ?? "Person"}</p>
                  <p className="truncate text-sm text-[color:var(--muted-foreground)]">{deleteTarget?.email || "No email saved"}</p>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-[28px] border border-rose-400/18 bg-rose-500/10 p-4 text-sm text-rose-200">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-rose-500/14 text-rose-300">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium text-[color:var(--foreground)]">This removes their saved data</p>
                <p className="mt-1 text-[color:var(--muted-foreground)]">Use this only if you no longer want to track balances with them here.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" disabled={deletingPerson} onClick={() => handleDeleteSheetChange(false)}>Keep person</Button>
              <Button className="flex-1" disabled={deletingPerson} onClick={() => void handleDeletePerson()}>
                <Trash2 className="mr-2 h-4 w-4" />{deletingPerson ? "Removing..." : "Remove person"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function CompactActionButton({
  icon,
  label,
  onClick,
  ariaLabel,
  variant = "outline",
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void | Promise<void>;
  ariaLabel: string;
  variant?: "outline" | "secondary";
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={variant}
      onClick={() => void onClick()}
      aria-label={ariaLabel}
      className={cn("h-10 w-10 px-0 xl:w-auto xl:px-3", variant === "outline" ? "xl:bg-[color:var(--surface)]" : "")}
    >
      <span className="grid place-items-center sm:mr-2">{icon}</span>
      <span className="hidden xl:inline">{label}</span>
    </Button>
  );
}

function getPeoplePreferenceKey(userId: string, field: "people-query" | "reminder-query" | "reminder-filter" | "reminder-sort") {
  return `fairshare.people.${field}:${userId}`;
}

