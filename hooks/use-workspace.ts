"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { User as AuthUser } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { isMissingSupabaseTableError } from "@/lib/supabase/errors";
import { AppState, Expense, Group, Invite, Member, PersonalDebt, PersonalDebtDirection, PersonalPerson, Settlement, SplitMethod, User } from "@/types/domain";
import { roundCurrency } from "@/lib/utils";

type GroupRow = {
  id: string;
  name: string;
  description: string | null;
  emoji: string | null;
  created_by: string;
  created_at: string;
};

type GroupMemberRow = {
  id: string;
  group_id: string;
  user_id: string;
};

type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  avatar_url: string | null;
  currency: string | null;
  theme_preference: string | null;
};

type ExpenseRow = {
  id: string;
  group_id: string;
  description: string;
  amount: number;
  paid_by: string;
  split_method: SplitMethod;
  category: string | null;
  notes: string | null;
  created_at: string;
};

type ExpenseParticipantRow = {
  id: string;
  expense_id: string;
  user_id: string;
  share_amount: number | null;
  share_percentage: number | null;
};

type SettlementRow = {
  id: string;
  group_id: string;
  from_user_id: string;
  to_user_id: string;
  amount: number;
  status: "pending" | "completed";
  created_at: string;
};

type GroupInviteRow = {
  id: string;
  group_id: string;
  email: string;
  invited_by: string;
  message: string | null;
  accepted_at: string | null;
  created_at: string;
};

type LoadWorkspaceOptions = {
  foreground?: boolean;
};

type PersonalDataSnapshot = {
  personalPeople: PersonalPerson[];
  personalDebts: PersonalDebt[];
};

type LocalWorkspaceSnapshot = {
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  invites: Invite[];
};

const PERSONAL_DATA_STORAGE_PREFIX = "fairshare.personal-data.v1";
const LOCAL_WORKSPACE_STORAGE_PREFIX = "fairshare.workspace-local.v1";

export function useWorkspace(profile: User | null, authUser: AuthUser | null) {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(Boolean(profile && isSupabaseConfigured));
  const [error, setError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);

  const loadWorkspace = useCallback(async (options?: LoadWorkspaceOptions) => {
    const foreground = options?.foreground ?? !hasLoadedRef.current;

    if (!profile) {
      hasLoadedRef.current = false;
      setState(null);
      setLoading(false);
      return;
    }

    const personalData = readPersonalData(profile.id);
    const localWorkspace = readLocalWorkspace(profile.id);

    if (!supabase || !isSupabaseConfigured) {
      hasLoadedRef.current = true;
      setState(createEmptyWorkspace(profile, personalData, localWorkspace));
      setLoading(false);
      return;
    }

    if (foreground) {
      setLoading(true);
    }
    setError(null);

    const normalizedEmail = profile.email.trim().toLowerCase();
    const [membershipResult, incomingInvitesResult] = await Promise.all([
      supabase.from("group_members").select("id, group_id, user_id").eq("user_id", profile.id),
      supabase
        .from("group_invites")
        .select("id, group_id, email, invited_by, message, accepted_at, created_at")
        .ilike("email", normalizedEmail),
    ]);

    const membershipError = membershipResult.error ?? incomingInvitesResult.error;
    if (membershipError) {
      hasLoadedRef.current = true;
      setError(isMissingSupabaseTableError(membershipError.message) ? null : membershipError.message);
      setState(createEmptyWorkspace(profile, personalData, localWorkspace));
      setLoading(false);
      return;
    }

    const ownMemberships = (membershipResult.data ?? []) as GroupMemberRow[];
    const incomingInvites = (incomingInvitesResult.data ?? []) as GroupInviteRow[];
    const memberGroupIds = Array.from(new Set(ownMemberships.map((membership) => membership.group_id)));
    const inviteGroupIds = Array.from(new Set(incomingInvites.map((invite) => invite.group_id)));
    const visibleGroupIds = Array.from(new Set([...memberGroupIds, ...inviteGroupIds]));

    const [groupsResult, allMembershipsResult, expensesResult, settlementsResult, groupInvitesResult] = await Promise.all([
      visibleGroupIds.length
        ? supabase.from("groups").select("id, name, description, emoji, created_by, created_at").in("id", visibleGroupIds)
        : Promise.resolve({ data: [], error: null }),
      memberGroupIds.length
        ? supabase.from("group_members").select("id, group_id, user_id").in("group_id", memberGroupIds)
        : Promise.resolve({ data: [], error: null }),
      memberGroupIds.length
        ? supabase.from("expenses").select("id, group_id, description, amount, paid_by, split_method, category, notes, created_at").in("group_id", memberGroupIds)
        : Promise.resolve({ data: [], error: null }),
      memberGroupIds.length
        ? supabase.from("settlements").select("id, group_id, from_user_id, to_user_id, amount, status, created_at").in("group_id", memberGroupIds)
        : Promise.resolve({ data: [], error: null }),
      memberGroupIds.length
        ? supabase.from("group_invites").select("id, group_id, email, invited_by, message, accepted_at, created_at").in("group_id", memberGroupIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    const firstError = [groupsResult, allMembershipsResult, expensesResult, settlementsResult, groupInvitesResult].find((result) => result.error)?.error;
    if (firstError) {
      hasLoadedRef.current = true;
      setError(isMissingSupabaseTableError(firstError.message) ? null : firstError.message);
      setState(createEmptyWorkspace(profile, personalData, localWorkspace));
      setLoading(false);
      return;
    }

    const visibleGroups = (groupsResult.data ?? []) as GroupRow[];
    const groups = visibleGroups.filter((group) => memberGroupIds.includes(group.id));
    const allMemberships = (allMembershipsResult.data ?? []) as GroupMemberRow[];
    const expenses = (expensesResult.data ?? []) as ExpenseRow[];
    const settlements = (settlementsResult.data ?? []) as SettlementRow[];
    const allInvites = dedupeInvites([...(incomingInvites ?? []), ...((groupInvitesResult.data ?? []) as GroupInviteRow[])]);
    const expenseIds = expenses.map((expense) => expense.id);
    const memberIds = Array.from(new Set(allMemberships.map((membership) => membership.user_id).concat(profile.id)));

    const [participantsResult, profilesResult] = await Promise.all([
      expenseIds.length
        ? supabase.from("expense_participants").select("id, expense_id, user_id, share_amount, share_percentage").in("expense_id", expenseIds)
        : Promise.resolve({ data: [], error: null }),
      memberIds.length
        ? supabase.from("profiles").select("id, full_name, email, avatar_url, currency, theme_preference").in("id", memberIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (participantsResult.error) {
      hasLoadedRef.current = true;
      setError(isMissingSupabaseTableError(participantsResult.error.message) ? null : participantsResult.error.message);
      setState(createEmptyWorkspace(profile, personalData, localWorkspace));
      setLoading(false);
      return;
    }

    if (profilesResult.error && !isMissingSupabaseTableError(profilesResult.error.message)) {
      hasLoadedRef.current = true;
      setError(profilesResult.error.message);
      setState(createEmptyWorkspace(profile, personalData, localWorkspace));
      setLoading(false);
      return;
    }

    const participantRows = (participantsResult.data ?? []) as ExpenseParticipantRow[];
    const profileRows = (profilesResult.error && isMissingSupabaseTableError(profilesResult.error.message) ? [] : profilesResult.data ?? []) as ProfileRow[];
    const profileMap = new Map(profileRows.map((row) => [row.id, row]));
    const visibleGroupMap = new Map(visibleGroups.map((group) => [group.id, group]));
    const membershipsByGroup = memberGroupIds.reduce<Record<string, string[]>>((accumulator, groupId) => {
      accumulator[groupId] = allMemberships.filter((membership) => membership.group_id === groupId).map((membership) => membership.user_id);
      return accumulator;
    }, {});

    const remoteGroups: Group[] = groups.map((group) => {
      const groupExpenses = expenses.filter((expense) => expense.group_id === group.id);
      const groupSettlements = settlements.filter((settlement) => settlement.group_id === group.id);
      const groupInvites = allInvites.filter((invite) => invite.group_id === group.id);
      return {
        id: group.id,
        name: group.name,
        description: group.description ?? undefined,
        emoji: group.emoji ?? "*",
        memberIds: membershipsByGroup[group.id] ?? [],
        totalExpenses: roundCurrency(groupExpenses.reduce((sum, expense) => sum + Number(expense.amount), 0)),
        createdAt: group.created_at,
        lastActivityAt: getLastActivity(group.created_at, groupExpenses.map((expense) => expense.created_at), groupSettlements.map((settlement) => settlement.created_at), groupInvites.map((invite) => invite.created_at)),
      };
    });

    const remoteExpenses: Expense[] = expenses.map((expense) => {
      const participants = participantRows.filter((participant) => participant.expense_id === expense.id);
      const splitDetails = participants.reduce<Record<string, number>>((accumulator, participant) => {
        accumulator[participant.user_id] = expense.split_method === "percentage"
          ? Number(participant.share_percentage ?? 0)
          : Number(participant.share_amount ?? 0);
        return accumulator;
      }, {});
      return {
        id: expense.id,
        description: expense.description,
        amount: Number(expense.amount),
        currency: profile.currency,
        category: expense.category ?? "General",
        paidBy: expense.paid_by,
        participants: participants.map((participant) => participant.user_id),
        splitMethod: expense.split_method,
        splitDetails,
        notes: expense.notes ?? undefined,
        groupId: expense.group_id,
        date: expense.created_at,
        createdAt: expense.created_at,
      };
    });

    const remoteSettlements: Settlement[] = settlements.map((settlement) => ({
      id: settlement.id,
      groupId: settlement.group_id,
      fromMemberId: settlement.from_user_id,
      toMemberId: settlement.to_user_id,
      amount: Number(settlement.amount),
      date: settlement.created_at,
      status: settlement.status,
    }));

    const remoteInvites: Invite[] = allInvites.map((invite) => ({
      id: invite.id,
      groupId: invite.group_id,
      groupName: visibleGroupMap.get(invite.group_id)?.name,
      email: invite.email,
      message: invite.message ?? "Join my Fairshare group so we can keep shared costs clear.",
      createdAt: invite.created_at,
      invitedBy: invite.invited_by,
      acceptedAt: invite.accepted_at,
    }));

    const mergedGroups = mergeById(remoteGroups, localWorkspace.groups);
    const mergedExpenses = mergeById(remoteExpenses, localWorkspace.expenses);
    const mergedSettlements = mergeById(remoteSettlements, localWorkspace.settlements);
    const mergedInvites = mergeById(remoteInvites, localWorkspace.invites);
    const localMemberIds = Array.from(new Set(mergedGroups.flatMap((group) => group.memberIds)));
    const memberMap = new Map<string, Member>();
    memberIds.forEach((memberId) => {
      memberMap.set(memberId, toMember(profileMap.get(memberId), authUser && authUser.id === memberId ? profile : null, memberId === profile.id));
    });
    localMemberIds.forEach((memberId) => {
      if (!memberMap.has(memberId)) {
        const fallbackProfile = memberId === profile.id ? profile : null;
        memberMap.set(memberId, toMember(undefined, fallbackProfile, memberId === profile.id));
      }
    });

    hasLoadedRef.current = true;
    setState({
      user: profile,
      members: Array.from(memberMap.values()),
      groups: mergedGroups,
      expenses: mergedExpenses,
      settlements: mergedSettlements,
      invites: mergedInvites,
      personalPeople: personalData.personalPeople,
      personalDebts: personalData.personalDebts,
    });
    setLoading(false);
  }, [authUser, profile]);

  useEffect(() => {
    void loadWorkspace({ foreground: true });
  }, [loadWorkspace]);

  useEffect(() => {
    if (!profile || !state) {
      return;
    }

    writePersonalData(profile.id, {
      personalPeople: state.personalPeople,
      personalDebts: state.personalDebts,
    });
    writeLocalWorkspace(profile.id, {
      groups: state.groups,
      expenses: state.expenses,
      settlements: state.settlements,
      invites: state.invites,
    });
  }, [profile, state]);

  useEffect(() => {
    const activeSupabase = supabase;
    if (!activeSupabase || !isSupabaseConfigured || !profile) {
      return;
    }

    const channel = activeSupabase
      .channel(`workspace-${profile.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "group_members" }, () => void loadWorkspace({ foreground: false }))
      .on("postgres_changes", { event: "*", schema: "public", table: "groups" }, () => void loadWorkspace({ foreground: false }))
      .on("postgres_changes", { event: "*", schema: "public", table: "expenses" }, () => void loadWorkspace({ foreground: false }))
      .on("postgres_changes", { event: "*", schema: "public", table: "expense_participants" }, () => void loadWorkspace({ foreground: false }))
      .on("postgres_changes", { event: "*", schema: "public", table: "settlements" }, () => void loadWorkspace({ foreground: false }))
      .on("postgres_changes", { event: "*", schema: "public", table: "group_invites" }, () => void loadWorkspace({ foreground: false }))
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => void loadWorkspace({ foreground: false }))
      .subscribe();

    return () => {
      void activeSupabase.removeChannel(channel);
    };
  }, [loadWorkspace, profile]);

  async function createGroup(payload: { name: string; description: string; emoji: string }) {
    if (!profile) {
      return { error: "You need to be signed in." };
    }

    const groupId = crypto.randomUUID();
    const now = new Date().toISOString();
    const optimisticGroup: Group = {
      id: groupId,
      name: payload.name,
      description: payload.description || undefined,
      emoji: payload.emoji || "*",
      memberIds: [profile.id],
      totalExpenses: 0,
      createdAt: now,
      lastActivityAt: now,
    };

    setState((current) => current ? { ...current, groups: [optimisticGroup, ...current.groups] } : current);

    if (!supabase || !isSupabaseConfigured) {
      return { error: null, groupId };
    }

    const { error: groupError } = await supabase.from("groups").insert({
      id: groupId,
      name: payload.name,
      description: payload.description || null,
      emoji: payload.emoji || "*",
      created_by: profile.id,
    });

    if (groupError) {
      if (isMissingSupabaseTableError(groupError.message)) {
        return { error: null, groupId };
      }
      await loadWorkspace({ foreground: false });
      return { error: groupError.message };
    }

    const { error: membershipError } = await supabase.from("group_members").insert({
      id: crypto.randomUUID(),
      group_id: groupId,
      user_id: profile.id,
    });

    if (membershipError) {
      if (isMissingSupabaseTableError(membershipError.message)) {
        return { error: null, groupId };
      }
      await supabase.from("groups").delete().eq("id", groupId);
      await loadWorkspace({ foreground: false });
      return { error: membershipError.message };
    }

    return { error: null, groupId };
  }

  async function createExpense(expense: Expense) {
    if (!state || !profile || !expense.groupId) {
      return { error: "You need a valid group before adding an expense." };
    }

    const expenseId = crypto.randomUUID();
    const now = new Date().toISOString();
    const participants = expense.participants.map((participantId) => ({
      id: crypto.randomUUID(),
      expense_id: expenseId,
      user_id: participantId,
      share_amount: expense.splitMethod === "percentage" ? null : Number(expense.splitDetails[participantId] ?? 0),
      share_percentage: expense.splitMethod === "percentage" ? Number(expense.splitDetails[participantId] ?? 0) : null,
    }));

    const optimisticExpense: Expense = {
      ...expense,
      id: expenseId,
      createdAt: now,
      date: now,
    };

    const previous = state;
    setState((current) => current ? {
      ...current,
      expenses: [optimisticExpense, ...current.expenses],
      groups: current.groups.map((group) => group.id === expense.groupId
        ? { ...group, totalExpenses: roundCurrency(group.totalExpenses + expense.amount), lastActivityAt: now }
        : group),
    } : current);

    if (!supabase || !isSupabaseConfigured) {
      return { error: null };
    }

    const { error: expenseError } = await supabase.from("expenses").insert({
      id: expenseId,
      group_id: expense.groupId,
      description: expense.description,
      amount: expense.amount,
      paid_by: expense.paidBy,
      split_method: expense.splitMethod,
      category: expense.category,
      notes: expense.notes ?? null,
    });

    if (expenseError) {
      if (isMissingSupabaseTableError(expenseError.message)) {
        return { error: null };
      }
      setState(previous);
      return { error: expenseError.message };
    }

    const { error: participantsError } = await supabase.from("expense_participants").insert(participants);
    if (participantsError) {
      if (isMissingSupabaseTableError(participantsError.message)) {
        return { error: null };
      }
      await supabase.from("expenses").delete().eq("id", expenseId);
      setState(previous);
      return { error: participantsError.message };
    }

    return { error: null };
  }

  async function createInvite(payload: { groupId: string; email: string; message: string }) {
    if (!profile) {
      return { error: "You need to be signed in." };
    }

    const normalizedEmail = payload.email.trim().toLowerCase();
    const inviteId = crypto.randomUUID();
    const optimisticInvite: Invite = {
      id: inviteId,
      groupId: payload.groupId,
      groupName: state?.groups.find((group) => group.id === payload.groupId)?.name,
      email: normalizedEmail,
      message: payload.message,
      createdAt: new Date().toISOString(),
      invitedBy: profile.id,
      acceptedAt: null,
    };

    setState((current) => current ? { ...current, invites: [optimisticInvite, ...current.invites] } : current);

    if (!supabase || !isSupabaseConfigured) {
      return { error: null };
    }

    const { error: inviteError } = await supabase.from("group_invites").insert({
      id: inviteId,
      group_id: payload.groupId,
      email: normalizedEmail,
      invited_by: profile.id,
      message: payload.message,
    });

    if (inviteError) {
      if (isMissingSupabaseTableError(inviteError.message)) {
        return { error: null };
      }
      await loadWorkspace({ foreground: false });
      return { error: inviteError.message };
    }

    return { error: null };
  }

  async function acceptInvite(inviteId: string) {
    if (!profile || !state) {
      return { error: "You need to be signed in." };
    }

    const invite = state.invites.find((entry) => entry.id === inviteId);
    if (!invite) {
      return { error: "Invite not found." };
    }

    const acceptedAt = new Date().toISOString();
    setState((current) => current ? {
      ...current,
      invites: current.invites.map((entry) => entry.id === inviteId ? { ...entry, acceptedAt } : entry),
      groups: current.groups.map((group) => group.id === invite.groupId && !group.memberIds.includes(profile.id)
        ? { ...group, memberIds: [...group.memberIds, profile.id] }
        : group),
    } : current);

    if (!supabase || !isSupabaseConfigured) {
      return { error: null };
    }

    const { error: membershipError } = await supabase.from("group_members").insert({
      id: crypto.randomUUID(),
      group_id: invite.groupId,
      user_id: profile.id,
    });

    if (membershipError && !isMissingSupabaseTableError(membershipError.message)) {
      await loadWorkspace({ foreground: false });
      return { error: membershipError.message };
    }

    const { error: inviteError } = await supabase
      .from("group_invites")
      .update({ accepted_at: acceptedAt })
      .eq("id", inviteId);

    if (inviteError && !isMissingSupabaseTableError(inviteError.message)) {
      await loadWorkspace({ foreground: false });
      return { error: inviteError.message };
    }

    return { error: null };
  }

  async function completeSettlement(settlement: Settlement) {
    if (!state) {
      return { error: "You need to be signed in." };
    }

    const existing = state.settlements.find((entry) => entry.id === settlement.id);
    if (existing) {
      const previous = state;
      setState((current) => current ? {
        ...current,
        settlements: current.settlements.map((entry) => entry.id === settlement.id ? { ...entry, status: "completed" } : entry),
      } : current);

      if (!supabase || !isSupabaseConfigured) {
        return { error: null };
      }

      const { error: updateError } = await supabase.from("settlements").update({ status: "completed" }).eq("id", settlement.id);
      if (updateError && !isMissingSupabaseTableError(updateError.message)) {
        setState(previous);
        return { error: updateError.message };
      }
      return { error: null };
    }

    const previous = state;
    setState((current) => current ? {
      ...current,
      settlements: [{ ...settlement, status: "completed" }, ...current.settlements],
    } : current);

    if (!supabase || !isSupabaseConfigured) {
      return { error: null };
    }

    const { error: insertError } = await supabase.from("settlements").insert({
      id: settlement.id,
      group_id: settlement.groupId,
      from_user_id: settlement.fromMemberId,
      to_user_id: settlement.toMemberId,
      amount: settlement.amount,
      status: "completed",
    });

    if (insertError && !isMissingSupabaseTableError(insertError.message)) {
      setState(previous);
      return { error: insertError.message };
    }

    return { error: null };
  }

  async function createPersonalPerson(name: string) {
    if (!profile) {
      return { error: "You need to be signed in." };
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
      return { error: "Add a name first." };
    }

    setState((current) => {
      if (!current) {
        return current;
      }

      const exists = current.personalPeople.some((person) => person.name.trim().toLowerCase() === trimmedName.toLowerCase());
      if (exists) {
        return current;
      }

      return {
        ...current,
        personalPeople: [
          {
            id: `person-${crypto.randomUUID()}`,
            name: trimmedName,
            createdAt: new Date().toISOString(),
          },
          ...current.personalPeople,
        ],
      };
    });

    return { error: null };
  }

  async function createPersonalDebt(payload: { personName: string; amount: number; direction: PersonalDebtDirection; note?: string }) {
    if (!profile) {
      return { error: "You need to be signed in." };
    }

    const trimmedName = payload.personName.trim();
    if (!trimmedName) {
      return { error: "Add a person's name." };
    }

    if (!Number.isFinite(payload.amount) || payload.amount <= 0) {
      return { error: "Enter a valid amount." };
    }

    setState((current) => {
      if (!current) {
        return current;
      }

      const existingPerson = current.personalPeople.find((person) => person.name.trim().toLowerCase() === trimmedName.toLowerCase());
      const person = existingPerson ?? {
        id: `person-${crypto.randomUUID()}`,
        name: trimmedName,
        createdAt: new Date().toISOString(),
      };

      return {
        ...current,
        personalPeople: existingPerson ? current.personalPeople : [person, ...current.personalPeople],
        personalDebts: [
          {
            id: `debt-${crypto.randomUUID()}`,
            personId: person.id,
            amount: roundCurrency(payload.amount),
            direction: payload.direction,
            note: payload.note?.trim() || undefined,
            createdAt: new Date().toISOString(),
            settledAt: null,
          },
          ...current.personalDebts,
        ],
      };
    });

    return { error: null };
  }

  async function settlePersonalDebt(debtId: string) {
    setState((current) => current ? {
      ...current,
      personalDebts: current.personalDebts.map((debt) => debt.id === debtId ? { ...debt, settledAt: new Date().toISOString() } : debt),
    } : current);

    return { error: null };
  }

  function setLocalUser(nextUser: User) {
    setState((current) => current ? {
      ...current,
      user: nextUser,
      members: current.members.map((member) => member.id === nextUser.id
        ? { ...member, name: nextUser.name, email: nextUser.email, avatar: nextUser.avatar, avatarUrl: nextUser.avatarUrl, flag: nextUser.flag }
        : member),
    } : current);
  }

  return useMemo(() => ({
    state,
    loading,
    error,
    reload: loadWorkspace,
    createGroup,
    createExpense,
    createInvite,
    acceptInvite,
    completeSettlement,
    createPersonalPerson,
    createPersonalDebt,
    settlePersonalDebt,
    setLocalUser,
  }), [acceptInvite, completeSettlement, createExpense, createGroup, createInvite, createPersonalDebt, createPersonalPerson, error, loadWorkspace, loading, settlePersonalDebt, state]);
}

function createEmptyWorkspace(profile: User, personalData: PersonalDataSnapshot, localWorkspace: LocalWorkspaceSnapshot): AppState {
  return {
    user: profile,
    members: [
      {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        avatar: profile.avatar,
        avatarUrl: profile.avatarUrl,
        flag: profile.flag,
        status: "active",
      },
    ],
    groups: localWorkspace.groups,
    expenses: localWorkspace.expenses,
    settlements: localWorkspace.settlements,
    invites: localWorkspace.invites,
    personalPeople: personalData.personalPeople,
    personalDebts: personalData.personalDebts,
  };
}

function getPersonalDataStorageKey(userId: string) {
  return `${PERSONAL_DATA_STORAGE_PREFIX}:${userId}`;
}

function getLocalWorkspaceStorageKey(userId: string) {
  return `${LOCAL_WORKSPACE_STORAGE_PREFIX}:${userId}`;
}

function readPersonalData(userId: string): PersonalDataSnapshot {
  if (typeof window === "undefined") {
    return { personalPeople: [], personalDebts: [] };
  }

  try {
    const raw = window.localStorage.getItem(getPersonalDataStorageKey(userId));
    if (!raw) {
      return { personalPeople: [], personalDebts: [] };
    }

    const parsed = JSON.parse(raw) as Partial<PersonalDataSnapshot>;
    return {
      personalPeople: Array.isArray(parsed.personalPeople) ? parsed.personalPeople : [],
      personalDebts: Array.isArray(parsed.personalDebts) ? parsed.personalDebts : [],
    };
  } catch {
    return { personalPeople: [], personalDebts: [] };
  }
}

function readLocalWorkspace(userId: string): LocalWorkspaceSnapshot {
  if (typeof window === "undefined") {
    return { groups: [], expenses: [], settlements: [], invites: [] };
  }

  try {
    const raw = window.localStorage.getItem(getLocalWorkspaceStorageKey(userId));
    if (!raw) {
      return { groups: [], expenses: [], settlements: [], invites: [] };
    }

    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceSnapshot>;
    return {
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      settlements: Array.isArray(parsed.settlements) ? parsed.settlements : [],
      invites: Array.isArray(parsed.invites) ? parsed.invites : [],
    };
  } catch {
    return { groups: [], expenses: [], settlements: [], invites: [] };
  }
}

function writePersonalData(userId: string, data: PersonalDataSnapshot) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(getPersonalDataStorageKey(userId), JSON.stringify(data));
}

function writeLocalWorkspace(userId: string, data: LocalWorkspaceSnapshot) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(getLocalWorkspaceStorageKey(userId), JSON.stringify(data));
}

function mergeById<T extends { id: string }>(primary: T[], secondary: T[]) {
  const map = new Map<string, T>();
  primary.forEach((item) => map.set(item.id, item));
  secondary.forEach((item) => {
    if (!map.has(item.id)) {
      map.set(item.id, item);
    }
  });
  return Array.from(map.values());
}

function toMember(row: ProfileRow | undefined, profile: User | null, isSelf: boolean): Member {
  const name = row?.full_name ?? profile?.name ?? row?.email?.split("@")[0] ?? "Fairshare user";
  return {
    id: row?.id ?? profile?.id ?? crypto.randomUUID(),
    name,
    email: row?.email ?? profile?.email ?? "",
    avatar: name.trim().charAt(0).toUpperCase() || "F",
    avatarUrl: row?.avatar_url ?? profile?.avatarUrl ?? null,
    flag: isSelf ? profile?.flag ?? "Global" : "Global",
    status: "active",
  };
}

function getLastActivity(createdAt: string, expenseDates: string[], settlementDates: string[], inviteDates: string[]) {
  return [createdAt, ...expenseDates, ...settlementDates, ...inviteDates].sort((left, right) => Date.parse(right) - Date.parse(left))[0] ?? createdAt;
}

function dedupeInvites(invites: GroupInviteRow[]) {
  const seen = new Set<string>();
  return invites.filter((invite) => {
    if (seen.has(invite.id)) {
      return false;
    }
    seen.add(invite.id);
    return true;
  });
}
