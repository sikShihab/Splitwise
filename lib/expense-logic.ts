import {
  ActivityItem,
  AppState,
  CurrencyCode,
  Expense,
  Member,
  MemberRelationship,
  PersonalDebt,
  PersonalPerson,
  Settlement,
  SplitPreview,
  SplitPreviewLine,
} from "@/types/domain";
import { formatCurrency, formatRelativeBucket, roundCurrency } from "@/lib/utils";

const EXCHANGE_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  AUD: 0.65,
  BDT: 0.0091,
};

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode) {
  const usd = amount * EXCHANGE_TO_USD[from];
  return roundCurrency(usd / EXCHANGE_TO_USD[to]);
}

export function calculateEqualSplit(amount: number, memberIds: string[]): Record<string, number> {
  const count = memberIds.length;
  if (!count) return {};
  const totalCents = Math.round(amount * 100);
  const base = Math.floor(totalCents / count);
  let remainder = totalCents - base * count;
  return memberIds.reduce<Record<string, number>>((accumulator, memberId) => {
    const cents = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    accumulator[memberId] = cents / 100;
    return accumulator;
  }, {});
}

export function calculateExactSplit(amount: number, splitDetails: Record<string, number>): SplitPreview {
  const lines = Object.entries(splitDetails).map<SplitPreviewLine>(([memberId, share]) => ({ memberId, share: roundCurrency(share) }));
  const total = roundCurrency(lines.reduce((sum, line) => sum + line.share, 0));
  if (Math.abs(total - amount) > 0.01) {
    return {
      summary: "Exact split does not match the total",
      lines,
      valid: false,
      error: `Exact amounts must total ${amount.toFixed(2)}`,
    };
  }
  return {
    summary: "Exact split matches total",
    lines,
    valid: true,
  };
}

export function calculatePercentageSplit(amount: number, splitDetails: Record<string, number>): SplitPreview {
  const percentages = Object.values(splitDetails);
  const totalPercent = roundCurrency(percentages.reduce((sum, value) => sum + value, 0));
  const memberIds = Object.keys(splitDetails);
  if (Math.abs(totalPercent - 100) > 0.01) {
    return {
      summary: "Percentages need to equal 100%",
      lines: memberIds.map((memberId) => ({ memberId, share: 0 })),
      valid: false,
      error: "Percentages must total 100%.",
    };
  }

  const lines = memberIds.map<SplitPreviewLine>((memberId) => ({
    memberId,
    share: roundCurrency((amount * splitDetails[memberId]) / 100),
  }));

  return {
    summary: "Percent split is balanced",
    lines,
    valid: true,
  };
}

export function buildSplitPreview(amount: number, memberIds: string[], method: Expense["splitMethod"], splitDetails: Record<string, number>, currency: CurrencyCode = "AUD"): SplitPreview {
  if (!amount) {
    return { summary: "Enter an amount to preview the split", lines: [], valid: false, error: "Amount is required." };
  }
  if (!memberIds.length) {
    return { summary: "Choose who is included", lines: [], valid: false, error: "Pick at least one participant." };
  }

  if (method === "equal") {
    const split = calculateEqualSplit(amount, memberIds);
    const lines = memberIds.map((memberId) => ({ memberId, share: split[memberId] }));
    return {
      summary: `Each person pays ${formatCurrency(lines[0]?.share ?? 0, currency)}`,
      lines,
      valid: true,
    };
  }

  if (method === "exact") {
    return calculateExactSplit(amount, splitDetails);
  }

  return calculatePercentageSplit(amount, splitDetails);
}

function getExpenseShareMap(expense: Expense) {
  if (expense.splitMethod === "equal") {
    return calculateEqualSplit(expense.amount, expense.participants);
  }
  if (expense.splitMethod === "exact") {
    return expense.splitDetails;
  }

  return Object.entries(expense.splitDetails).reduce<Record<string, number>>((accumulator, [memberId, percent]) => {
    accumulator[memberId] = roundCurrency((expense.amount * percent) / 100);
    return accumulator;
  }, {});
}

export function calculateBalances(expenses: Expense[], settlements: Settlement[], members: Member[], baseCurrency: CurrencyCode) {
  const balances = members.reduce<Record<string, number>>((accumulator, member) => {
    accumulator[member.id] = 0;
    return accumulator;
  }, {});
  const debtGraph: Record<string, Record<string, number>> = {};

  expenses.forEach((expense) => {
    const shareMap = getExpenseShareMap(expense);
    Object.entries(shareMap).forEach(([memberId, share]) => {
      if (memberId === expense.paidBy) return;
      const convertedShare = convertCurrency(share, expense.currency, baseCurrency);
      debtGraph[memberId] ??= {};
      debtGraph[memberId][expense.paidBy] = roundCurrency((debtGraph[memberId][expense.paidBy] ?? 0) + convertedShare);
    });
  });

  settlements.forEach((settlement) => {
    const current = debtGraph[settlement.fromMemberId]?.[settlement.toMemberId] ?? 0;
    if (current > 0) {
      debtGraph[settlement.fromMemberId][settlement.toMemberId] = roundCurrency(Math.max(0, current - settlement.amount));
    }
  });

  Object.entries(debtGraph).forEach(([fromId, entries]) => {
    Object.entries(entries).forEach(([toId, amount]) => {
      balances[fromId] = roundCurrency((balances[fromId] ?? 0) - amount);
      balances[toId] = roundCurrency((balances[toId] ?? 0) + amount);
    });
  });

  return { balances, debtGraph };
}

export function simplifyDebts(balances: Record<string, number>, members: Member[]) {
  const creditors = Object.entries(balances)
    .filter(([, amount]) => amount > 0.009)
    .map(([memberId, amount]) => ({ memberId, amount }))
    .sort((a, b) => b.amount - a.amount);
  const debtors = Object.entries(balances)
    .filter(([, amount]) => amount < -0.009)
    .map(([memberId, amount]) => ({ memberId, amount: Math.abs(amount) }))
    .sort((a, b) => b.amount - a.amount);
  const map = new Map(members.map((member) => [member.id, member]));
  const suggestions: Settlement[] = [];
  let creditorIndex = 0;
  let debtorIndex = 0;

  while (creditorIndex < creditors.length && debtorIndex < debtors.length) {
    const creditor = creditors[creditorIndex];
    const debtor = debtors[debtorIndex];
    const amount = roundCurrency(Math.min(creditor.amount, debtor.amount));
    suggestions.push({
      id: `suggested-${debtor.memberId}-${creditor.memberId}`,
      groupId: "",
      fromMemberId: debtor.memberId,
      toMemberId: creditor.memberId,
      amount,
      date: new Date().toISOString(),
      status: "pending",
    });
    creditor.amount = roundCurrency(creditor.amount - amount);
    debtor.amount = roundCurrency(debtor.amount - amount);
    if (creditor.amount <= 0.009) creditorIndex += 1;
    if (debtor.amount <= 0.009) debtorIndex += 1;
  }

  return suggestions.map((suggestion) => ({
    ...suggestion,
    title: `${map.get(suggestion.fromMemberId)?.name ?? "Someone"} pays ${map.get(suggestion.toMemberId)?.name ?? "someone"}`,
  }));
}

export function getUserNetBalance(userId: string, balances: Record<string, number>) {
  return balances[userId] ?? 0;
}

export function buildRelationships(userId: string, members: Member[], debtGraph: Record<string, Record<string, number>>): MemberRelationship[] {
  return members
    .filter((member) => member.id !== userId)
    .map((member) => {
      const owesYou = roundCurrency(debtGraph[member.id]?.[userId] ?? 0);
      const youOwe = roundCurrency(debtGraph[userId]?.[member.id] ?? 0);
      const netBalance = roundCurrency(owesYou - youOwe);
      const status: MemberRelationship["status"] = netBalance > 0.009 ? "owed" : netBalance < -0.009 ? "owe" : "settled";
      return {
        member,
        owesYou,
        youOwe,
        netBalance,
        status,
      };
    })
    .sort((a, b) => Math.abs(b.netBalance) - Math.abs(a.netBalance));
}

export function buildPersonalRelationships(people: PersonalPerson[], debts: PersonalDebt[]): MemberRelationship[] {
  const totals = debts.reduce<Record<string, number>>((accumulator, debt) => {
    if (debt.settledAt) {
      return accumulator;
    }

    const directionAmount = debt.direction === "owes_you" ? debt.amount : -debt.amount;
    accumulator[debt.personId] = roundCurrency((accumulator[debt.personId] ?? 0) + directionAmount);
    return accumulator;
  }, {});

  return people
    .map((person) => {
      const netBalance = roundCurrency(totals[person.id] ?? 0);
      const owesYou = netBalance > 0 ? netBalance : 0;
      const youOwe = netBalance < 0 ? Math.abs(netBalance) : 0;
      const initials = person.name
        .split(" ")
        .map((part) => part[0] ?? "")
        .join("")
        .slice(0, 2)
        .toUpperCase() || "P";

      const status: MemberRelationship["status"] = netBalance > 0.009 ? "owed" : netBalance < -0.009 ? "owe" : "settled";

      return {
        member: {
          id: person.id,
          name: person.name,
          email: "",
          avatar: initials,
          avatarUrl: null,
          flag: "Local",
          status: "active",
        },
        owesYou,
        youOwe,
        netBalance,
        status,
      } satisfies MemberRelationship;
    })
    .filter((relationship) => Math.abs(relationship.netBalance) > 0.009)
    .sort((left, right) => Math.abs(right.netBalance) - Math.abs(left.netBalance));
}

export function buildActivityFeed(state: AppState): ActivityItem[] {
  const memberMap = new Map(state.members.map((member) => [member.id, member]));

  const expenseItems = state.expenses.map<ActivityItem>((expense) => ({
    id: `activity-expense-${expense.id}`,
    type: "expense",
    actorId: expense.paidBy,
    title: `${memberMap.get(expense.paidBy)?.name ?? "Someone"} paid ${formatCurrency(expense.amount, expense.currency)} for ${expense.description}`,
    subtitle: `${expense.participants.length} people - ${expense.category}`,
    relatedExpenseId: expense.id,
    timestamp: expense.createdAt,
  }));

  const settlementItems = state.settlements.map<ActivityItem>((settlement) => ({
    id: `activity-settlement-${settlement.id}`,
    type: "settlement",
    actorId: settlement.fromMemberId,
    title: `${memberMap.get(settlement.fromMemberId)?.name ?? "Someone"} settled ${formatCurrency(settlement.amount, state.user.currency)}`,
    subtitle: `With ${memberMap.get(settlement.toMemberId)?.name ?? "someone"}`,
    amountImpact: settlement.amount,
    relatedSettlementId: settlement.id,
    timestamp: settlement.date,
  }));

  const inviteItems = state.invites.map<ActivityItem>((invite) => ({
    id: `activity-invite-${invite.id}`,
    type: "invite",
    actorId: invite.invitedBy ?? state.user.id,
    title: `${memberMap.get(invite.invitedBy ?? "")?.name ?? "Someone"} invited ${invite.email}`,
    subtitle: `To ${invite.groupName ?? "a shared group"}`,
    timestamp: invite.acceptedAt ?? invite.createdAt,
  }));

  return [...expenseItems, ...settlementItems, ...inviteItems].sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

export function groupActivityByDay(items: ActivityItem[]) {
  const grouped = new Map<string, ActivityItem[]>();
  items.forEach((item) => {
    const bucket = formatRelativeBucket(item.timestamp);
    grouped.set(bucket, [...(grouped.get(bucket) ?? []), item]);
  });
  return Array.from(grouped.entries()).map(([label, activity]) => ({ label, activity }));
}

export function getMonthlySpend(expenses: Expense[], currency: CurrencyCode) {
  const now = new Date();
  return roundCurrency(
    expenses
      .filter((expense) => {
        const date = new Date(expense.createdAt);
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      })
      .reduce((sum, expense) => sum + convertCurrency(expense.amount, expense.currency, currency), 0),
  );
}


