export type CurrencyCode = "AUD" | "USD" | "BDT" | "EUR";
export type CountryCode = "AU" | "BD" | "CA" | "EU" | "GB" | "GLOBAL" | "IN" | "SG" | "US";
export type ThemePreference = "light" | "dark" | "system";
export type SplitMethod = "equal" | "exact" | "percentage";
export type ActivityType = "expense" | "settlement" | "invite";
export type NavTab = "home" | "activity" | "groups" | "people" | "settings";

export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  avatarUrl?: string | null;
  flag: CountryCode;
  currency: CurrencyCode;
  themePreference: ThemePreference;
  notificationsEnabled: boolean;
  phoneNumber: string;
  timeZone: string;
  language: string;
  friendDiscoveryEnabled: boolean;
  favoriteGroupIds: string[];
  favoritePersonIds: string[];
}

export interface Member {
  id: string;
  name: string;
  email: string;
  avatar: string;
  avatarUrl?: string | null;
  flag: CountryCode;
  kind: "account" | "person";
  status: "active" | "invited";
}

export interface Group {
  id: string;
  name: string;
  description?: string;
  emoji: string;
  memberIds: string[];
  totalExpenses: number;
  createdAt: string;
  lastActivityAt: string;
}

export interface Expense {
  id: string;
  description: string;
  amount: number;
  currency: CurrencyCode;
  category: string;
  paidBy: string;
  participants: string[];
  splitMethod: SplitMethod;
  splitDetails: Record<string, number>;
  notes?: string;
  groupId: string;
  date: string;
  createdAt: string;
}

export interface Settlement {
  id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  date: string;
  status: "pending" | "completed";
}

export interface Invite {
  id: string;
  groupId: string;
  groupName?: string;
  name?: string;
  email: string;
  message: string;
  createdAt: string;
  invitedBy?: string;
  acceptedAt?: string | null;
}

export interface PersonalPerson {
  id: string;
  name: string;
  email?: string;
  flag: CountryCode;
  groupIds: string[];
  createdAt: string;
}

export type PersonalDebtDirection = "you_owe" | "owes_you";

export interface PersonalDebt {
  id: string;
  personId: string;
  amount: number;
  direction: PersonalDebtDirection;
  note?: string;
  createdAt: string;
  settledAt?: string | null;
}

export interface ActivityItem {
  id: string;
  type: ActivityType;
  actorId: string;
  title: string;
  subtitle: string;
  amountImpact?: number;
  relatedExpenseId?: string;
  relatedSettlementId?: string;
  timestamp: string;
}

export interface AppState {
  user: User;
  members: Member[];
  groups: Group[];
  expenses: Expense[];
  settlements: Settlement[];
  invites: Invite[];
  personalPeople: PersonalPerson[];
  personalDebts: PersonalDebt[];
}

export interface MemberRelationship {
  member: Member;
  youOwe: number;
  owesYou: number;
  netBalance: number;
  status: "owed" | "owe" | "settled";
}

export interface GroupSummary {
  group: Group;
  userBalance: number;
  expenseCount: number;
  lastActivityLabel: string;
}

export interface SplitPreviewLine {
  memberId: string;
  share: number;
}

export interface SplitPreview {
  summary: string;
  lines: SplitPreviewLine[];
  valid: boolean;
  error?: string;
}

