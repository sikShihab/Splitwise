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
import { buildActivityFeed, buildPersonalRelationships, buildRelationships, calculateBalances, convertCurrency, getMonthlySpend, getUserNetBalance, groupActivityByDay, simplifyDebts } from "@/lib/expense-logic";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";
import { useWorkspace } from "@/hooks/use-workspace";
import { GroupSummary, NavTab, Settlement } from "@/types/domain";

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

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 250);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast(null), 2400);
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
    const personalRelationships = buildPersonalRelationships(state.personalPeople, state.personalDebts);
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
      return simplifyDebts(groupBalances, groupMembers).map((settlement) => ({
        ...settlement,
        groupId: group.id,
        title: `${settlement.title} in ${group.name}`,
      }));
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
    const groupDerived = currentGroup
      ? calculateBalances(currentGroupExpenses, currentGroupSettlements, currentGroupMembers, state.user.currency)
      : { balances: {}, debtGraph: {} };
    const groupRelationships = currentGroup ? buildRelationships(state.user.id, currentGroupMembers, groupDerived.debtGraph) : [];
    const groupSettlementSuggestions = currentGroup ? simplifyDebts(groupDerived.balances, currentGroupMembers).map((settlement) => ({
      ...settlement,
      groupId: currentGroup.id,
      title: settlement.title,
    })) : [];
    const expenseIds = new Set(currentGroupExpenses.map((expense) => expense.id));
    const settlementIds = new Set(currentGroupSettlements.map((settlement) => settlement.id));
    const groupActivity = currentGroup
      ? activity.filter((item) => (!item.relatedExpenseId || expenseIds.has(item.relatedExpenseId)) && (!item.relatedSettlementId || settlementIds.has(item.relatedSettlementId))).slice(0, 4)
      : [];

    return {
      relationships,
      personalRelationships,
      activity,
      groupedActivity,
      monthlySpend,
      totalExpenses,
      balance,
      allSettlementSuggestions: perGroupSuggestions,
      groupSummaries,
      currentGroup,
      groupRelationships,
      groupSettlementSuggestions,
      groupActivity,
    };
  }, [selectedGroupId, state]);

  function handleOpenExpense() {
    if (!state?.groups.length) {
      setActiveTab("groups");
      setToast("Create your first group to add expenses.");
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
          setToast("Account created");
          return null;
        }}
        onReset={async ({ email }) => {
          const result = await resetPassword(email);
          if (!result.error) {
            setToast("Password reset email sent");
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

  return (
    <>
      <AppShell
        title={state.user.name.split(" ")[0] || "Fairshare"}
        subtitle="Shared groups sync live for every real member in the workspace."
        avatar={state.user.avatar}
        avatarUrl={state.user.avatarUrl}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenExpense={handleOpenExpense}
        onOpenSettings={() => setActiveTab("settings")}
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
                onOpenExpense={handleOpenExpense}
                onOpenSettlements={() => setSettlementsOpen(true)}
                onOpenGroup={(groupId) => {
                  setSelectedGroupId(groupId);
                  setActiveTab("groups");
                }}
                onOpenActivity={() => setActiveTab("activity")}
                onOpenGroups={() => setActiveTab("groups")}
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
                onSelectGroup={setSelectedGroupId}
                onCreateGroup={async (payload) => {
                  const result = await createGroup(payload);
                  setToast(result.error ?? "Group created");
                  if (!result.error && result.groupId) {
                    setSelectedGroupId(result.groupId);
                  }
                }}
              />
            ) : null}

            {activeTab === "people" ? (
              <PeopleScreen
                currency={state.user.currency}
                currentUserId={state.user.id}
                currentUserEmail={state.user.email}
                currentGroupId={selectedGroupId || null}
                relationships={derived.relationships}
                members={state.members}
                invites={state.invites}
                personalPeople={state.personalPeople}
                personalDebts={state.personalDebts}
                personalRelationships={derived.personalRelationships}
                onCreateInvite={async (invite) => {
                  const result = await createInvite(invite);
                  setToast(result.error ?? "Invite created");
                }}
                onAcceptInvite={async (inviteId) => {
                  const result = await acceptInvite(inviteId);
                  setToast(result.error ?? "Invite accepted");
                }}
                onOpenGroups={() => setActiveTab("groups")}
                onCreatePersonalPerson={async (name) => {
                  const result = await createPersonalPerson(name);
                  setToast(result.error ?? "Person saved");
                }}
                onCreatePersonalDebt={async (debt) => {
                  const result = await createPersonalDebt(debt);
                  setToast(result.error ?? "Reminder saved");
                }}
                onSettlePersonalDebt={async (debtId) => {
                  const result = await settlePersonalDebt(debtId);
                  setToast(result.error ?? "Reminder settled");
                }}
              />
            ) : null}

            {activeTab === "settings" ? (
              <SettingsScreen
                user={state.user}
                onUpdateUser={(nextUser) => {
                  setLocalUser(nextUser);
                }}
                onLogout={async () => {
                  const result = await signOut();
                  setToast(result.error ?? "Logged out");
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
        onAddExpense={async (expense) => {
          const result = await createExpense(expense);
          setToast(result.error ?? "Expense added");
          if (!result.error) {
            setExpenseSheetOpen(false);
          }
        }}
      />

      <Sheet open={settlementsOpen} onOpenChange={setSettlementsOpen}>
        <SheetContent>
          <SheetHeader>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Settle up</p>
            <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Clear the remaining balances</h3>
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
                  setToast("Settlement not found");
                  return;
                }
                const result = await completeSettlement(target);
                setToast(result.error ?? "Settlement updated");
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




