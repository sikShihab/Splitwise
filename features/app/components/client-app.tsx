"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AppShell } from "@/features/app/components/app-shell";
import { AuthScreen } from "@/features/auth/components/auth-screen";
import { DashboardScreen } from "@/features/dashboard/components/dashboard-screen";
import { ActivityScreen } from "@/features/activity/components/activity-screen";
import { GroupsScreen } from "@/features/groups/components/groups-screen";
import { PeopleScreen } from "@/features/people/components/people-screen";
import { SettingsScreen } from "@/features/settings/components/settings-screen";
import { SettlementsScreen } from "@/features/settlements/components/settlements-screen";
import { ExpenseSheet } from "@/features/expenses/components/expense-sheet";
import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { LoadingSkeleton } from "@/components/shared/cards";
import { buildActivityFeed, buildRelationships, calculateBalances, convertCurrency, getMonthlySpend, getUserNetBalance, groupActivityByDay, simplifyDebts } from "@/lib/expense-logic";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useWorkspace } from "@/hooks/use-workspace";
import { GroupSummary, NavTab, Settlement } from "@/types/domain";
import { formatCurrency } from "@/lib/utils";

const pageTitles: Record<NavTab, string> = {
  home: "Home",
  activity: "Activity",
  groups: "Groups",
  people: "People",
  settings: "Settings",
};

export function ClientApp() {
  const { user: authUser, loading: authLoading, signIn, signInWithOAuth, signOut, signUp, resetPassword } = useAuth();
  const { profile, loading: profileLoading, ensureProfile } = useProfile(authUser);
  const {
    state,
    loading: workspaceLoading,
    error: workspaceError,
    createGroup,
    createExpense,
    createInvite,
    acceptInvite,
    completeSettlement,
    createPersonalPerson,
    updatePersonalPerson,
    deletePersonalPerson,
    createPersonalDebt,
    settlePersonalDebt,
    setLocalUser,
  } = useWorkspace(profile, authUser);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [settlementsOpen, setSettlementsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [incomingInviteId, setIncomingInviteId] = useState<string | null>(null);
  const [dismissedReminderIds, setDismissedReminderIds] = useState<string[]>([]);

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 250);
    const params = new URLSearchParams(window.location.search);
    const invite = params.get("invite");
    if (invite) {
      setIncomingInviteId(invite);
    }
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (workspaceError) {
      setToast(workspaceError);
    }
  }, [workspaceError]);

  useEffect(() => {
    if (!state) {
      setSelectedGroupId("");
      return;
    }
    if (!selectedGroupId || !state.groups.some((group) => group.id === selectedGroupId)) {
      setSelectedGroupId(state.groups[0]?.id ?? "");
    }
  }, [selectedGroupId, state]);

  const derived = useMemo(() => {
    if (!state) {
      return null;
    }

    const completedSettlements = state.settlements.filter((settlement) => settlement.status === "completed");
    const { balances, debtGraph } = calculateBalances(state.expenses, completedSettlements, state.members, state.user.currency);
    const relationships = buildRelationships(state.user.id, state.members, debtGraph);
    const activity = buildActivityFeed(state);
    const groupedActivity = groupActivityByDay(activity);
    const monthlySpend = getMonthlySpend(state.expenses, state.user.currency);
    const totalExpenses = state.expenses.reduce((sum, expense) => sum + convertCurrency(expense.amount, expense.currency, state.user.currency), 0);
    const balance = getUserNetBalance(state.user.id, balances);

    const perGroupSuggestions = state.groups.flatMap((group) => {
      const groupMembers = state.members.filter((member) => group.memberIds.includes(member.id));
      const groupExpenses = state.expenses.filter((expense) => expense.groupId === group.id);
      const groupSettlements = completedSettlements.filter((settlement) => settlement.groupId === group.id);
      const { balances: groupBalances } = calculateBalances(groupExpenses, groupSettlements, groupMembers, state.user.currency);
      return simplifyDebts(groupBalances, groupMembers).map((settlement) => ({ ...settlement, groupId: group.id, title: `${settlement.title} in ${group.name}` }));
    });

    const groupSummaries: GroupSummary[] = state.groups.map((group) => {
      const groupMembers = state.members.filter((member) => group.memberIds.includes(member.id));
      const groupExpenses = state.expenses.filter((expense) => expense.groupId === group.id);
      const groupSettlements = completedSettlements.filter((settlement) => settlement.groupId === group.id);
      const { balances: groupBalances } = calculateBalances(groupExpenses, groupSettlements, groupMembers, state.user.currency);
      return {
        group,
        userBalance: groupBalances[state.user.id] ?? 0,
        expenseCount: groupExpenses.length,
        lastActivityLabel: new Date(group.lastActivityAt).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      };
    });

    const currentGroup = state.groups.find((group) => group.id === selectedGroupId) ?? null;
    const currentGroupMembers = currentGroup ? state.members.filter((member) => currentGroup.memberIds.includes(member.id)) : [];
    const currentGroupExpenses = currentGroup ? state.expenses.filter((expense) => expense.groupId === currentGroup.id) : [];
    const currentGroupSettlements = currentGroup ? completedSettlements.filter((settlement) => settlement.groupId === currentGroup.id) : [];
    const groupDerived = currentGroup ? calculateBalances(currentGroupExpenses, currentGroupSettlements, currentGroupMembers, state.user.currency) : { balances: {}, debtGraph: {} };
    const groupRelationships = currentGroup ? buildRelationships(state.user.id, currentGroupMembers, groupDerived.debtGraph) : [];
    const groupSettlementSuggestions = currentGroup ? simplifyDebts(groupDerived.balances, currentGroupMembers).map((settlement) => ({ ...settlement, groupId: currentGroup.id, title: settlement.title })) : [];
    const expenseIds = new Set(currentGroupExpenses.map((expense) => expense.id));
    const settlementIds = new Set(currentGroupSettlements.map((settlement) => settlement.id));
    const groupActivity = currentGroup ? activity.filter((item) => (!item.relatedExpenseId || expenseIds.has(item.relatedExpenseId)) && (!item.relatedSettlementId || settlementIds.has(item.relatedSettlementId))).slice(0, 4) : [];
    const onboarding = {
      hasGroup: state.groups.length > 0,
      hasPerson: state.groups.some((group) => group.memberIds.length > 1),
      hasExpense: state.expenses.length > 0,
    };
    const invitePrompt = currentGroupMembers.find((member) => member.kind === "person" && member.email && !state.invites.some((invite) => invite.groupId === currentGroup?.id && invite.email.toLowerCase() === member.email.toLowerCase() && !invite.acceptedAt));

    return {
      relationships,
      activity,
      groupedActivity,
      monthlySpend,
      totalExpenses,
      balance,
      allSettlementSuggestions: perGroupSuggestions,
      groupSummaries,
      currentGroup,
      currentGroupMembers,
      groupRelationships,
      groupSettlementSuggestions,
      groupActivity,
      latestActivityAt: activity[0]?.timestamp ?? null,
      invitePrompt: invitePrompt ? { name: invitePrompt.name, email: invitePrompt.email } : null,
      onboarding: { ...onboarding, completed: [onboarding.hasGroup, onboarding.hasPerson, onboarding.hasExpense].filter(Boolean).length, total: 3 },
    };
  }, [selectedGroupId, state]);

  useEffect(() => {
    if (!incomingInviteId || !state) {
      return;
    }

    const invite = state.invites.find((entry) => entry.id === incomingInviteId && !entry.acceptedAt);
    if (!invite) {
      return;
    }

    void (async () => {
      const result = await acceptInvite(incomingInviteId);
      setToast(result.error ?? `Joined ${invite.groupName ?? "group"}.`);
      if (!result.error) {
        setSelectedGroupId(invite.groupId);
        setActiveTab("groups");
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete("invite");
        window.history.replaceState({}, "", nextUrl.toString());
        setIncomingInviteId(null);
      }
    })();
  }, [acceptInvite, incomingInviteId, state]);

  function handleOpenExpense() {
    if (!state?.groups.length) {
      setActiveTab("groups");
      setToast("Create a group first.");
      return;
    }
    setExpenseSheetOpen(true);
  }

  if (booting || authLoading || (authUser && (profileLoading || workspaceLoading))) {
    return <div className="mx-auto max-w-6xl px-4 py-8"><LoadingSkeleton /></div>;
  }

  if (!authUser || !profile || !state || !derived) {
    return (
      <AuthScreen
        onLogin={async ({ email, password }) => {
          const result = await signIn({ email, password });
          return result.error;
        }}
        onSignup={async ({ name, email, password }) => {
          const result = await signUp({ name, email, password });
          if (result.error) {
            return result.error;
          }
          const ensure = await ensureProfile({ name, email }, result.user);
          if (ensure.error) {
            return ensure.error;
          }
          setToast("Account ready.");
          return null;
        }}
        onReset={async ({ email }) => {
          const result = await resetPassword(email);
          if (!result.error) {
            setToast("Reset email sent.");
          }
          return result.error;
        }}
        onOAuth={async (provider) => {
          const result = await signInWithOAuth(provider);
          return result.error;
        }}
      />
    );
  }

  const reminders = [
    derived.balance < -0.009 ? {
      id: "you-owe",
      title: `You owe ${formatCurrency(Math.abs(derived.balance), state.user.currency)}`,
      description: "Settle when you're ready.",
      actionLabel: "Review",
      onAction: () => setSettlementsOpen(true),
      onDismiss: () => setDismissedReminderIds((current) => [...current, "you-owe"]),
    } : null,
    derived.latestActivityAt && (Date.now() - Date.parse(derived.latestActivityAt)) > 1000 * 60 * 60 * 24 * 3 ? {
      id: "stale-activity",
      title: "No activity for a few days",
      description: "Add a quick expense.",
      actionLabel: "Add expense",
      onAction: handleOpenExpense,
      onDismiss: () => setDismissedReminderIds((current) => [...current, "stale-activity"]),
    } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item)).filter((item) => !dismissedReminderIds.includes(item.id));

  return (
    <>
      <AppShell
        title={pageTitles[activeTab]}
        user={state.user}
        groups={state.groups}
        selectedGroupId={selectedGroupId}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenExpense={handleOpenExpense}
        onOpenSettings={() => setActiveTab("settings")}
        onSelectGroup={setSelectedGroupId}
      >
        <AnimatePresence mode="wait">
          <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.18 }}>
            {activeTab === "home" ? (
              <DashboardScreen
                balance={derived.balance}
                currency={state.user.currency}
                monthlySpend={derived.monthlySpend}
                totalExpenses={derived.totalExpenses}
                groups={derived.groupSummaries}
                activity={derived.activity}
                onboarding={derived.onboarding}
                reminders={reminders}
                onOpenExpense={handleOpenExpense}
                onOpenSettlements={() => setSettlementsOpen(true)}
                onOpenGroup={(groupId) => { setSelectedGroupId(groupId); setActiveTab("groups"); }}
                onOpenActivity={() => setActiveTab("activity")}
                onOpenGroups={() => setActiveTab("groups")}
                onOpenPeople={() => setActiveTab("people")}
              />
            ) : null}

            {activeTab === "activity" ? <ActivityScreen groupedActivity={derived.groupedActivity} currency={state.user.currency} /> : null}

            {activeTab === "groups" ? (
              <GroupsScreen
                currency={state.user.currency}
                groups={derived.groupSummaries}
                selectedGroupId={selectedGroupId}
                members={state.members}
                groupRelationships={derived.groupRelationships}
                groupActivity={derived.groupActivity}
                groupSettlements={derived.groupSettlementSuggestions as Array<Settlement & { title?: string }>}
                invitePrompt={derived.invitePrompt}
                onSelectGroup={setSelectedGroupId}
                onCreateGroup={async (payload) => {
                  const result = await createGroup(payload);
                  setToast(result.error ?? `${payload.name} created.`);
                  if (!result.error && result.groupId) {
                    setSelectedGroupId(result.groupId);
                  }
                }}
                onOpenPeople={() => setActiveTab("people")}
                onOpenExpense={handleOpenExpense}
                onSettle={async (settlement) => {
                  const result = await completeSettlement(settlement);
                  setToast(result.error ?? `${formatCurrency(settlement.amount, state.user.currency)} settled.`);
                }}
                onSendInvitePrompt={async (email) => {
                  if (!derived.currentGroup) {
                    return;
                  }
                  const result = await createInvite({ groupId: derived.currentGroup.id, email, message: `Join ${derived.currentGroup.name} on FairShare.` });
                  setToast(result.error ?? `Invite sent to ${email}.`);
                }}
              />
            ) : null}

            {activeTab === "people" ? (
              <PeopleScreen
                currency={state.user.currency}
                currentUserEmail={state.user.email}
                currentGroupId={derived.currentGroup?.id ?? null}
                currentGroupName={derived.currentGroup?.name ?? null}
                relationships={derived.groupRelationships}
                invites={state.invites}
                personalPeople={state.personalPeople}
                personalDebts={state.personalDebts}
                onCreateInvite={async (invite) => {
                  const result = await createInvite(invite);
                  setToast(result.error ?? `Invite sent to ${invite.email}.`);
                }}
                onAcceptInvite={async (inviteId) => {
                  const result = await acceptInvite(inviteId);
                  setToast(result.error ?? "Invite accepted.");
                }}
                onOpenGroups={() => setActiveTab("groups")}
                onCreatePersonalPerson={async (payload) => {
                  const result = await createPersonalPerson(payload);
                  setToast(result.error ?? `${payload.name} saved.`);
                }}
                onUpdatePersonalPerson={async (personId, payload) => {
                  const result = await updatePersonalPerson(personId, payload);
                  setToast(result.error ?? "Person updated.");
                }}
                onDeletePersonalPerson={async (personId) => {
                  const person = state.personalPeople.find((entry) => entry.id === personId);
                  const result = await deletePersonalPerson(personId);
                  setToast(result.error ?? `${person?.name ?? "Person"} removed.`);
                }}
                onCreatePersonalDebt={async (debt) => {
                  const result = await createPersonalDebt(debt);
                  setToast(result.error ?? "Reminder saved.");
                }}
                onSettlePersonalDebt={async (debtId) => {
                  const result = await settlePersonalDebt(debtId);
                  setToast(result.error ?? "Marked settled.");
                }}
              />
            ) : null}

            {activeTab === "settings" ? (
              <SettingsScreen
                user={state.user}
                onUpdateUser={(nextUser) => { setLocalUser(nextUser); }}
                onLogout={async () => {
                  const result = await signOut();
                  setToast(result.error ?? "Logged out.");
                }}
                onToast={setToast}
              />
            ) : null}
          </motion.div>
        </AnimatePresence>
      </AppShell>

      <ExpenseSheet
        open={expenseSheetOpen}
        onOpenChange={setExpenseSheetOpen}
        members={state.members}
        groups={state.groups}
        currency={state.user.currency}
        currentUserId={state.user.id}
        currentGroupId={selectedGroupId}
        onAddExpense={async (expense) => {
          const result = await createExpense(expense);
          setToast(result.error ?? `You added ${expense.description}.`);
          if (!result.error) {
            setExpenseSheetOpen(false);
          }
        }}
      />

      <Sheet open={settlementsOpen} onOpenChange={setSettlementsOpen}>
        <SheetContent>
          <SheetHeader>
            <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Settle up</h3>
          </SheetHeader>
          <div className="mt-6">
            <SettlementsScreen
              settlements={[...derived.allSettlementSuggestions, ...state.settlements] as Array<Settlement & { title?: string }>}
              members={state.members}
              currency={state.user.currency}
              onMarkSettled={async (settlementId) => {
                const existing = state.settlements.find((settlement) => settlement.id === settlementId);
                const suggestion = derived.allSettlementSuggestions.find((settlement) => settlement.id === settlementId);
                const target = existing ?? suggestion;
                if (!target) {
                  setToast("Settlement not found.");
                  return;
                }
                const result = await completeSettlement(target);
                setToast(result.error ?? "Settlement updated.");
              }}
            />
          </div>
        </SheetContent>
      </Sheet>

      <AnimatePresence>
        {toast ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="fixed inset-x-0 bottom-28 z-40 mx-auto w-fit rounded-full bg-[color:var(--foreground)] px-4 py-2 text-sm font-medium text-white shadow-xl xl:bottom-8">
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
