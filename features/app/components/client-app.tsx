"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LoadingSkeleton } from "@/components/shared/cards";
import { NotificationItem } from "@/components/shared/notification-center";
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
import { Button } from "@/components/ui/button";
import { SplashScreen } from "@/components/shared/splash-screen";
import { buildActivityFeed, buildRelationships, calculateBalances, convertCurrency, getMonthlySpend, getUserNetBalance, groupActivityByDay, simplifyDebts } from "@/lib/expense-logic";
import { useAuth } from "@/hooks/use-auth";
import { useInstallPrompt } from "@/hooks/use-install-prompt";
import { useProfile } from "@/hooks/use-profile";
import { useWorkspace } from "@/hooks/use-workspace";
import { AppState, GroupSummary, NavTab, Settlement } from "@/types/domain";
import { formatCurrency } from "@/lib/utils";

const pageTitles: Record<NavTab, string> = {
  home: "Home",
  activity: "Activity",
  groups: "Groups",
  people: "People",
  settings: "Settings",
};

type ToastState = {
  id: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
};

export function ClientApp() {
  const { user: authUser, loading: authLoading, signIn, signInWithOAuth, signOut, signUp, resetPassword } = useAuth();
  const { profile, loading: profileLoading, saveProfile, ensureProfile } = useProfile(authUser);
  const installPrompt = useInstallPrompt();
  const {
    state,
    loading: workspaceLoading,
    error: workspaceError,
    createGroup,
    createExpense,
    createInvite,
    acceptInvite,
    leaveGroup,
    undoLeaveGroup,
    completeSettlement,
    undoCompleteSettlement,
    createPersonalPerson,
    updatePersonalPerson,
    deletePersonalPerson,
    undoDeletePersonalPerson,
    createPersonalDebt,
    settlePersonalDebt,
    setLocalUser,
  } = useWorkspace(profile, authUser);
  const [booting, setBooting] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [tabLoading, setTabLoading] = useState(false);
  const [selectedGroupId, setSelectedGroupId] = useState<string>("");
  const [expenseSheetOpen, setExpenseSheetOpen] = useState(false);
  const [settlementsOpen, setSettlementsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [incomingInviteId, setIncomingInviteId] = useState<string | null>(null);
  const [dismissedReminderIds, setDismissedReminderIds] = useState<string[]>([]);
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([]);
  const tabLoadingTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setBooting(false), 1150);
    const params = new URLSearchParams(window.location.search);
    const invite = params.get("invite");
    if (invite) {
      setIncomingInviteId(invite);
    }
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (tabLoadingTimerRef.current) {
        window.clearTimeout(tabLoadingTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!profile) {
      setReadNotificationIds([]);
      return;
    }

    try {
      const saved = window.localStorage.getItem(getNotificationsReadKey(profile.id));
      const parsed = saved ? JSON.parse(saved) : [];
      setReadNotificationIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      setReadNotificationIds([]);
    }
  }, [profile]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = window.setTimeout(() => setToast((current) => current?.id === toast.id ? null : current), toast.onAction ? 5200 : 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (workspaceError) {
      showToast(workspaceError);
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

  function showToast(message: string, action?: { label: string; onClick: () => void | Promise<void> }) {
    setToast({
      id: crypto.randomUUID(),
      message,
      actionLabel: action?.label,
      onAction: action?.onClick,
    });
  }

  function navigateToTab(nextTab: NavTab) {
    if (nextTab === activeTab) {
      return;
    }
    setActiveTab(nextTab);
    setTabLoading(true);
    if (tabLoadingTimerRef.current) {
      window.clearTimeout(tabLoadingTimerRef.current);
    }
    tabLoadingTimerRef.current = window.setTimeout(() => setTabLoading(false), 220);
  }

  async function persistUserPreferences(nextUser: AppState["user"]) {
    setLocalUser(nextUser);
    const result = await saveProfile({
      id: nextUser.id,
      full_name: nextUser.name,
      email: nextUser.email,
      avatar_url: nextUser.avatarUrl ?? null,
      currency: nextUser.currency,
      theme_preference: nextUser.themePreference,
      country_code: nextUser.flag,
      phone_number: nextUser.phoneNumber,
      time_zone: nextUser.timeZone,
      language: nextUser.language,
      friend_discovery_enabled: nextUser.friendDiscoveryEnabled,
      notifications_enabled: nextUser.notificationsEnabled,
      favorite_group_ids: nextUser.favoriteGroupIds,
      favorite_person_ids: nextUser.favoritePersonIds,
    });

    if (result.error) {
      showToast(result.error);
    }

    return result;
  }

  async function toggleFavoriteGroup(groupId: string) {
    if (!state) {
      return;
    }

    const favoriteGroupIds = state.user.favoriteGroupIds;
    const nextUser = {
      ...state.user,
      favoriteGroupIds: favoriteGroupIds.includes(groupId)
        ? favoriteGroupIds.filter((entry) => entry !== groupId)
        : [groupId, ...favoriteGroupIds],
    };

    await persistUserPreferences(nextUser);
  }

  async function toggleFavoritePerson(personId: string) {
    if (!state) {
      return;
    }

    const favoritePersonIds = state.user.favoritePersonIds;
    const nextUser = {
      ...state.user,
      favoritePersonIds: favoritePersonIds.includes(personId)
        ? favoritePersonIds.filter((entry) => entry !== personId)
        : [personId, ...favoritePersonIds],
    };

    await persistUserPreferences(nextUser);
  }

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

    const groupOrder = new Map(state.groups.map((group, index) => [group.id, index]));
    const favoriteGroupSet = new Set(state.user.favoriteGroupIds);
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
    }).sort((left, right) => (Number(favoriteGroupSet.has(right.group.id)) - Number(favoriteGroupSet.has(left.group.id))) || ((groupOrder.get(left.group.id) ?? 0) - (groupOrder.get(right.group.id) ?? 0)));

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
    const invitePrompt = state.user.friendDiscoveryEnabled
      ? currentGroupMembers.find((member) => member.kind === "person" && member.email && !state.invites.some((invite) => invite.groupId === currentGroup?.id && invite.email.toLowerCase() === member.email.toLowerCase() && !invite.acceptedAt))
      : null;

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
      showToast(result.error ?? `Joined ${invite.groupName ?? "group"}.`);
      if (!result.error) {
        setSelectedGroupId(invite.groupId);
        navigateToTab("groups");
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete("invite");
        window.history.replaceState({}, "", nextUrl.toString());
        setIncomingInviteId(null);
      }
    })();
  }, [acceptInvite, incomingInviteId, state]);

  function handleOpenExpense() {
    if (!state?.groups.length) {
      navigateToTab("groups");
      showToast("Create a group first.");
      return;
    }
    setExpenseSheetOpen(true);
  }

  function persistReadNotifications(nextIds: string[]) {
    if (!profile) {
      return;
    }

    setReadNotificationIds(nextIds);
    try {
      window.localStorage.setItem(getNotificationsReadKey(profile.id), JSON.stringify(nextIds));
    } catch {
      // ignore storage errors
    }
  }

  function markNotificationRead(notificationId: string) {
    if (readNotificationIds.includes(notificationId)) {
      return;
    }
    persistReadNotifications([...readNotificationIds, notificationId]);
  }

  function markAllNotificationsRead() {
    if (!derived) {
      return;
    }
    const nextIds = Array.from(new Set([...readNotificationIds, ...derived.activity.slice(0, 12).map((item) => item.id)]));
    persistReadNotifications(nextIds);
  }

  if (booting || authLoading || (authUser && (profileLoading || workspaceLoading))) {
    return <SplashScreen />;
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
          showToast("Account ready.");
          return null;
        }}
        onReset={async ({ email }) => {
          const result = await resetPassword(email);
          if (!result.error) {
            showToast("Reset email sent.");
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

  const notifications: NotificationItem[] = derived.activity.slice(0, 12).map((item) => ({
    id: item.id,
    title: item.title,
    subtitle: item.subtitle,
    timestamp: item.timestamp,
    amountImpact: item.amountImpact,
    type: item.type,
    unread: !readNotificationIds.includes(item.id),
    onSelect: () => {
      markNotificationRead(item.id);
      navigateToTab(item.type === "invite" ? "people" : item.type === "settlement" ? "groups" : "activity");
      if (item.type === "settlement") {
        setSettlementsOpen(true);
      }
    },
  }));

  async function handleUndoToast() {
    if (!toast?.onAction) {
      return;
    }
    const action = toast.onAction;
    setToast(null);
    await action();
  }

  return (
    <>
      <AppShell
        title={pageTitles[activeTab]}
        user={state.user}
        groups={state.groups}
        selectedGroupId={selectedGroupId}
        notifications={notifications}
        activeTab={activeTab}
        onTabChange={navigateToTab}
        onOpenExpense={handleOpenExpense}
        onOpenSettings={() => navigateToTab("settings")}
        onSelectGroup={setSelectedGroupId}
        onOpenNotifications={() => undefined}
        onMarkAllNotificationsRead={markAllNotificationsRead}
      >
        <AnimatePresence mode="wait">
          <motion.div key={`${activeTab}-${tabLoading ? "loading" : "ready"}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.18 }}>
            {tabLoading ? <LoadingSkeleton /> : null}

            {!tabLoading && activeTab === "home" ? (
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
                onOpenGroup={(groupId) => { setSelectedGroupId(groupId); navigateToTab("groups"); }}
                onOpenActivity={() => navigateToTab("activity")}
                onOpenGroups={() => navigateToTab("groups")}
                onOpenPeople={() => navigateToTab("people")}
              />
            ) : null}

            {!tabLoading && activeTab === "activity" ? <ActivityScreen userId={state.user.id} groupedActivity={derived.groupedActivity} currency={state.user.currency} /> : null}

            {!tabLoading && activeTab === "groups" ? (
              <GroupsScreen
                userId={state.user.id}
                currency={state.user.currency}
                groups={derived.groupSummaries}
                favoriteGroupIds={state.user.favoriteGroupIds}
                selectedGroupId={selectedGroupId}
                members={state.members}
                groupRelationships={derived.groupRelationships}
                groupActivity={derived.groupActivity}
                groupSettlements={derived.groupSettlementSuggestions as Array<Settlement & { title?: string }>}
                invitePrompt={derived.invitePrompt}
                onSelectGroup={setSelectedGroupId}
                onToggleFavorite={toggleFavoriteGroup}
                onCreateGroup={async (payload) => {
                  const result = await createGroup(payload);
                  showToast(result.error ?? `${payload.name} created.`);
                  if (!result.error && result.groupId) {
                    setSelectedGroupId(result.groupId);
                  }
                  return result;
                }}
                onOpenPeople={() => navigateToTab("people")}
                onOpenExpense={handleOpenExpense}
                onSettle={async (settlement) => {
                  const snapshot = cloneAppState(state);
                  const result = await completeSettlement(settlement);
                  showToast(result.error ?? `${formatCurrency(settlement.amount, state.user.currency)} settled.`, result.error ? undefined : {
                    label: "Undo",
                    onClick: async () => {
                      const undoResult = await undoCompleteSettlement(snapshot, settlement);
                      showToast(undoResult.error ?? "Settlement restored.");
                    },
                  });
                }}
                onLeaveGroup={async (groupId) => {
                  const snapshot = cloneAppState(state);
                  const group = derived.currentGroup;
                  const result = await leaveGroup(groupId);
                  showToast(result.error ?? `You left ${group?.name ?? "the group"}.`, result.error ? undefined : {
                    label: "Undo",
                    onClick: async () => {
                      const undoResult = await undoLeaveGroup(snapshot, groupId);
                      if (!undoResult.error) {
                        setSelectedGroupId(groupId);
                        navigateToTab("groups");
                      }
                      showToast(undoResult.error ?? `Back in ${group?.name ?? "the group"}.`);
                    },
                  });
                  if (!result.error) {
                    setSelectedGroupId("");
                  }
                  return result;
                }}
                onSendInvitePrompt={async (email) => {
                  if (!derived.currentGroup) {
                    return;
                  }
                  const result = await createInvite({ groupId: derived.currentGroup.id, email, message: `Join ${derived.currentGroup.name} on FairShare.` });
                  showToast(result.error ?? `Invite sent to ${email}.`);
                }}
              />
            ) : null}

            {!tabLoading && activeTab === "people" ? (
              <PeopleScreen
                userId={state.user.id}
                currency={state.user.currency}
                currentUserEmail={state.user.email}
                currentGroupId={derived.currentGroup?.id ?? null}
                currentGroupName={derived.currentGroup?.name ?? null}
                relationships={derived.groupRelationships}
                invites={state.invites}
                personalPeople={state.personalPeople}
                favoritePersonIds={state.user.favoritePersonIds}
                personalDebts={state.personalDebts}
                onCreateInvite={async (invite) => {
                  const result = await createInvite(invite);
                  showToast(result.error ?? `Invite sent to ${invite.email}.`);
                }}
                onAcceptInvite={async (inviteId) => {
                  const result = await acceptInvite(inviteId);
                  showToast(result.error ?? "Invite accepted.");
                }}
                onOpenGroups={() => navigateToTab("groups")}
                onToggleFavorite={toggleFavoritePerson}
                onCreatePersonalPerson={async (payload) => {
                  const result = await createPersonalPerson(payload);
                  showToast(result.error ?? `${payload.name} saved.`);
                }}
                onUpdatePersonalPerson={async (personId, payload) => {
                  const result = await updatePersonalPerson(personId, payload);
                  showToast(result.error ?? "Person updated.");
                }}
                onDeletePersonalPerson={async (personId) => {
                  const snapshot = cloneAppState(state);
                  const person = state.personalPeople.find((entry) => entry.id === personId);
                  const result = await deletePersonalPerson(personId);
                  showToast(result.error ?? `${person?.name ?? "Person"} removed.`, result.error ? undefined : {
                    label: "Undo",
                    onClick: async () => {
                      const undoResult = await undoDeletePersonalPerson(snapshot, personId);
                      showToast(undoResult.error ?? `${person?.name ?? "Person"} restored.`);
                    },
                  });
                }}
                onCreatePersonalDebt={async (debt) => {
                  const result = await createPersonalDebt(debt);
                  showToast(result.error ?? "Reminder saved.");
                }}
                onSettlePersonalDebt={async (debtId) => {
                  const result = await settlePersonalDebt(debtId);
                  showToast(result.error ?? "Marked settled.");
                }}
              />
            ) : null}

            {!tabLoading && activeTab === "settings" ? (
              <SettingsScreen
                user={state.user}
                canInstall={installPrompt.canInstall}
                installLabel={installPrompt.installLabel}
                isInstalled={installPrompt.isInstalled}
                onInstallApp={async () => {
                  const result = await installPrompt.promptInstall();
                  showToast(result.error ?? (result.installed ? "FairShare is ready to use from your home screen." : ""));
                }}
                onUpdateUser={(nextUser) => { setLocalUser(nextUser); }}
                onLogout={async () => {
                  const result = await signOut();
                  showToast(result.error ?? "Logged out.");
                }}
                onLogoutAll={async () => {
                  const result = await signOut("global");
                  showToast(result.error ?? "Logged out on all devices.");
                }}
                onToast={(message) => showToast(message)}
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
        currentUserFlag={state.user.flag}
        currentGroupId={selectedGroupId}
        onAddExpense={async (expense) => {
          const result = await createExpense(expense);
          showToast(result.error ?? `You added ${expense.description}.`);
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
                  showToast("Settlement not found.");
                  return;
                }
                const snapshot = cloneAppState(state);
                const result = await completeSettlement(target);
                showToast(result.error ?? "Settlement updated.", result.error ? undefined : {
                  label: "Undo",
                  onClick: async () => {
                    const undoResult = await undoCompleteSettlement(snapshot, target);
                    showToast(undoResult.error ?? "Settlement restored.");
                  },
                });
              }}
            />
          </div>
        </SheetContent>
      </Sheet>

      <AnimatePresence>
        {toast ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="fixed inset-x-0 bottom-28 z-40 mx-auto flex w-fit max-w-[calc(100vw-2rem)] items-center gap-3 rounded-full bg-[color:var(--foreground)] px-4 py-2 text-sm font-medium text-white shadow-xl xl:bottom-8">
            <span className="truncate">{toast.message}</span>
            {toast.actionLabel && toast.onAction ? <Button size="sm" variant="secondary" className="h-8 px-3 text-xs" onClick={() => void handleUndoToast()}>{toast.actionLabel}</Button> : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

function getNotificationsReadKey(userId: string) {
  return `fairshare.notifications.read:${userId}`;
}

function cloneAppState(state: AppState) {
  return typeof structuredClone === "function" ? structuredClone(state) : JSON.parse(JSON.stringify(state)) as AppState;
}













