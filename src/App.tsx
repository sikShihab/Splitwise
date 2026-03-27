import { FormEvent, useEffect, useState } from "react";

type CurrencyCode = "AUD" | "USD" | "BDT";
type ThemeMode = "light" | "dark" | "system";
type AppTab = "home" | "activity" | "group" | "people" | "settlements" | "settings";
type AuthMode = "signup" | "login" | "forgot";
type SplitMethod = "equal" | "exact" | "percent";

type Member = {
  id: string;
  name: string;
  email: string;
  avatarId: string;
  flag: string;
};

type Group = {
  id: string;
  name: string;
  emoji: string;
  color: string;
  memberIds: string[];
};

type Expense = {
  id: string;
  groupId: string;
  description: string;
  categoryId: string;
  amount: number;
  currencyCode: CurrencyCode;
  paidById: string;
  participantIds: string[];
  splitMethod: SplitMethod;
  shares: Record<string, number>;
  notes: string;
  createdAt: string;
};

type Transfer = {
  id: string;
  fromId: string;
  toId: string;
  amount: number;
  currencyCode: CurrencyCode;
  createdAt: string;
  note: string;
};

type Invite = {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  status: "draft" | "sent";
};

type AppState = {
  workspaceName: string;
  defaultCurrency: CurrencyCode;
  selectedGroupId: string;
  members: Member[];
  groups: Group[];
  expenses: Expense[];
  transfers: Transfer[];
  invites: Invite[];
};

type Profile = {
  memberId: string;
  displayName: string;
  email: string;
  avatarId: string;
  flag: string;
  themeMode: ThemeMode;
  notifications: boolean;
};

type Account = {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
  profile: Profile;
  state: AppState;
};

type AuthFormState = {
  name: string;
  email: string;
  password: string;
};

type ProfileDraft = {
  displayName: string;
  email: string;
  avatarId: string;
  flag: string;
  themeMode: ThemeMode;
  notifications: boolean;
  defaultCurrency: CurrencyCode;
  workspaceName: string;
};

type MemberForm = {
  name: string;
  email: string;
  avatarId: string;
  flag: string;
};

type InviteForm = {
  name: string;
  email: string;
  message: string;
};

type ExpenseForm = {
  groupId: string;
  amount: string;
  currencyCode: CurrencyCode;
  description: string;
  categoryId: string;
  paidById: string;
  participantIds: string[];
  splitMethod: SplitMethod;
  splitInputs: Record<string, string>;
  notes: string;
};

type PreviewLine = {
  memberId: string;
  amountOriginal: number;
  amountBase: number;
};

type SplitPreview = {
  valid: boolean;
  error: string;
  totalOriginal: number;
  totalBase: number;
  lines: PreviewLine[];
  rawShares: Record<string, number>;
  summary: string;
};

type SettlementSuggestion = {
  from: Member;
  to: Member;
  amount: number;
};

type Relationship = {
  member: Member;
  theyOweYou: number;
  youOweThem: number;
  net: number;
};

type ActivityItem = {
  id: string;
  createdAt: string;
  avatarId: string;
  flag: string;
  title: string;
  subtitle: string;
  amount: number;
  tone: "positive" | "negative" | "neutral";
  meta: string;
};

type ActivityGroup = {
  label: string;
  items: ActivityItem[];
};

type CurrencyMeta = {
  code: CurrencyCode;
  label: string;
  symbol: string;
};

type AvatarMeta = {
  id: string;
  glyph: string;
  label: string;
};

type CategoryMeta = {
  id: string;
  label: string;
  icon: string;
};

type GroupInsight = {
  group: Group;
  totalSpent: number;
  expenseCount: number;
  yourNet: number;
};

const ACCOUNTS_KEY = "fairshare-accounts-v5";
const SESSION_KEY = "fairshare-session-v5";

const TABS: Array<{ id: AppTab; label: string; icon: string }> = [
  { id: "home", label: "Home", icon: "◌" },
  { id: "activity", label: "Activity", icon: "◔" },
  { id: "group", label: "Groups", icon: "◫" },
  { id: "people", label: "People", icon: "◎" },
  { id: "settlements", label: "Settle", icon: "◈" },
  { id: "settings", label: "Settings", icon: "⚙" },
];

const CURRENCIES: CurrencyMeta[] = [
  { code: "AUD", label: "Australian Dollar", symbol: "$" },
  { code: "USD", label: "US Dollar", symbol: "$" },
  { code: "BDT", label: "Bangladeshi Taka", symbol: "৳" },
];

const EXCHANGE_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  AUD: 0.65,
  BDT: 0.0091,
};

const FLAGS = [
  { value: "🇦🇺", label: "Australia" },
  { value: "🇺🇸", label: "United States" },
  { value: "🇧🇩", label: "Bangladesh" },
  { value: "🇬🇧", label: "United Kingdom" },
  { value: "🇳🇿", label: "New Zealand" },
  { value: "🇸🇬", label: "Singapore" },
  { value: "🌍", label: "Global" },
];

const AVATARS: AvatarMeta[] = [
  { id: "spark", glyph: "✨", label: "Spark" },
  { id: "blossom", glyph: "🌸", label: "Blossom" },
  { id: "sun", glyph: "☀", label: "Sun" },
  { id: "moon", glyph: "☾", label: "Moon" },
  { id: "coffee", glyph: "☕", label: "Coffee" },
  { id: "camera", glyph: "📷", label: "Camera" },
  { id: "plant", glyph: "🪴", label: "Plant" },
  { id: "map", glyph: "🗺", label: "Map" },
  { id: "laptop", glyph: "💻", label: "Laptop" },
  { id: "dolphin", glyph: "🐬", label: "Dolphin" },
];

const CATEGORIES: CategoryMeta[] = [
  { id: "groceries", label: "Groceries", icon: "🧺" },
  { id: "rent", label: "Rent", icon: "🏠" },
  { id: "dining", label: "Dining", icon: "🍽" },
  { id: "transport", label: "Transport", icon: "🚕" },
  { id: "travel", label: "Travel", icon: "✈" },
  { id: "bills", label: "Bills", icon: "🧾" },
  { id: "shopping", label: "Shopping", icon: "🛍" },
  { id: "fun", label: "Fun", icon: "🎟" },
];

function App() {
  const [accounts, setAccounts] = useState<Account[]>(loadAccounts);
  const [sessionId, setSessionId] = useState<string | null>(loadSession);
  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [authMode, setAuthMode] = useState<AuthMode>("signup");
  const [authForm, setAuthForm] = useState<AuthFormState>({ name: "", email: "", password: "" });
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authShowPassword, setAuthShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const [isBooting, setIsBooting] = useState(true);
  const [systemTheme, setSystemTheme] = useState<"light" | "dark">(getInitialSystemTheme);
  const [isExpenseSheetOpen, setIsExpenseSheetOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);

  const activeAccount = accounts.find((account) => account.id === sessionId) ?? null;
  const [profileDraft, setProfileDraft] = useState<ProfileDraft>(() => createProfileDraft(activeAccount));
  const [memberForm, setMemberForm] = useState<MemberForm>(() => createMemberForm());
  const [inviteForm, setInviteForm] = useState<InviteForm>(() => createInviteForm());
  const [expenseForm, setExpenseForm] = useState<ExpenseForm>(() => createExpenseForm(activeAccount));

  useEffect(() => {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    if (sessionId) {
      window.localStorage.setItem(SESSION_KEY, sessionId);
      return;
    }
    window.localStorage.removeItem(SESSION_KEY);
  }, [sessionId]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };

    setSystemTheme(media.matches ? "dark" : "light");
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsBooting(false), 520);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    setProfileDraft(createProfileDraft(activeAccount));
    setMemberForm(createMemberForm());
    setInviteForm(createInviteForm());
    setExpenseForm(createExpenseForm(activeAccount));
    setEditingExpenseId(null);
    setActiveTab("home");
  }, [activeAccount?.id]);

  useEffect(() => {
    setExpenseForm((current) => syncExpenseFormMembers(current, activeAccount));
  }, [activeAccount?.state.members.length, activeAccount?.state.groups.length, activeAccount?.state.selectedGroupId]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const resolvedTheme: "light" | "dark" = activeAccount?.profile.themeMode === "dark"
    ? "dark"
    : activeAccount?.profile.themeMode === "light"
      ? "light"
      : systemTheme;

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
  }, [resolvedTheme]);

  if (isBooting) {
    return <AppSkeleton />;
  }

  if (!activeAccount) {
    return (
      <AuthScreen
        authMode={authMode}
        authForm={authForm}
        authBusy={authBusy}
        authError={authError}
        authShowPassword={authShowPassword}
        onChangeForm={setAuthForm}
        onSetMode={setAuthMode}
        onSubmit={async (event) => {
          event.preventDefault();
          setAuthBusy(true);
          setAuthError("");
          try {
            const normalizedEmail = authForm.email.trim().toLowerCase();
            if (!normalizedEmail) {
              setAuthError("Enter your email to continue.");
              return;
            }
            if (!authForm.password.trim()) {
              setAuthError(authMode === "forgot" ? "Choose a new password." : "Enter your password.");
              return;
            }

            if (authMode === "signup") {
              if (!authForm.name.trim()) {
                setAuthError("Add your name so your profile feels real.");
                return;
              }
              const existing = accounts.some((account) => account.email.toLowerCase() === normalizedEmail);
              if (existing) {
                setAuthError("An account with that email already exists on this device.");
                return;
              }
              const passwordHash = await hashPassword(authForm.password);
              const nextAccount = createAccount(authForm.name.trim(), normalizedEmail, passwordHash);
              setAccounts((current) => [nextAccount, ...current]);
              setSessionId(nextAccount.id);
              setAuthForm({ name: "", email: "", password: "" });
              setNotice("Welcome to Fairshare.");
              return;
            }

            const existingIndex = accounts.findIndex((account) => account.email.toLowerCase() === normalizedEmail);
            if (existingIndex === -1) {
              setAuthError(authMode === "forgot" ? "We could not find that account on this device." : "No account matches that email yet.");
              return;
            }

            const passwordHash = await hashPassword(authForm.password);
            if (authMode === "login") {
              if (accounts[existingIndex].passwordHash !== passwordHash) {
                setAuthError("That password does not match.");
                return;
              }
              setSessionId(accounts[existingIndex].id);
              setAuthForm({ name: "", email: "", password: "" });
              setNotice("Welcome back.");
              return;
            }

            setAccounts((current) => current.map((account, index) => (
              index === existingIndex
                ? { ...account, passwordHash }
                : account
            )));
            setAuthMode("login");
            setAuthForm({ name: "", email: normalizedEmail, password: "" });
            setNotice("Password updated on this device.");
          } finally {
            setAuthBusy(false);
          }
        }}
        onTogglePassword={() => setAuthShowPassword((current) => !current)}
      />
    );
  }

  const state = activeAccount.state;
  const profile = activeAccount.profile;
  const currentUserId = profile.memberId;
  const currentUser = state.members.find((member) => member.id === currentUserId) ?? state.members[0];
  const selectedGroup = state.groups.find((group) => group.id === state.selectedGroupId) ?? state.groups[0];
  const currencyCode = state.defaultCurrency;
  const memberMap = new Map(state.members.map((member) => [member.id, member]));
  const groupMap = new Map(state.groups.map((group) => [group.id, group]));
  const splitPreview = calculateSplitPreview(expenseForm, state.members, currencyCode);
  const debts = calculateDirectedDebts(state.expenses, state.transfers, currencyCode);
  const balances = calculateBalances(debts, state.members);
  const relationships = calculateRelationships(currentUserId, debts, state.members);
  const settlements = suggestSettlements(balances, state.members);
  const activityItems = buildActivityItems(state, currentUserId, memberMap, groupMap, currencyCode);
  const groupedActivity = groupActivityItems(activityItems);
  const totalBalance = balances[currentUserId] ?? 0;
  const totalSpent = roundCurrency(state.expenses.reduce((sum, expense) => sum + convertCurrency(expense.amount, expense.currencyCode, currencyCode), 0));
  const monthlyTotal = roundCurrency(
    state.expenses
      .filter((expense) => isSameMonth(expense.createdAt, new Date().toISOString()))
      .reduce((sum, expense) => sum + convertCurrency(expense.amount, expense.currencyCode, currencyCode), 0),
  );
  const groupInsights = buildGroupInsights(state.groups, state.expenses, state.transfers, currentUserId, state.members, currencyCode);
  const selectedGroupInsight = groupInsights.find((insight) => insight.group.id === selectedGroup.id) ?? groupInsights[0];
  const groupExpenses = state.expenses.filter((expense) => expense.groupId === selectedGroup.id);
  const groupMembers = state.members.filter((member) => selectedGroup.memberIds.includes(member.id));
  const groupDebts = calculateDirectedDebts(groupExpenses, state.transfers, currencyCode);
  const groupRelationships = calculateRelationships(currentUserId, groupDebts, groupMembers);
  const groupSettlements = suggestSettlements(calculateBalances(groupDebts, groupMembers), groupMembers);
  const recentActivity = activityItems.slice(0, 4);

  function updateActiveAccount(updater: (account: Account) => Account) {
    setAccounts((current) => current.map((account) => account.id === activeAccount.id ? updater(account) : account));
  }

  function handleProfileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = profileDraft.email.trim().toLowerCase();
    if (!profileDraft.displayName.trim() || !normalizedEmail) {
      setNotice("Name and email keep your profile complete.");
      return;
    }

    updateActiveAccount((account) => ({
      ...account,
      email: normalizedEmail,
      profile: {
        ...account.profile,
        displayName: profileDraft.displayName.trim(),
        email: normalizedEmail,
        avatarId: profileDraft.avatarId,
        flag: profileDraft.flag,
        themeMode: profileDraft.themeMode,
        notifications: profileDraft.notifications,
      },
      state: {
        ...account.state,
        workspaceName: profileDraft.workspaceName.trim() || account.state.workspaceName,
        defaultCurrency: profileDraft.defaultCurrency,
        members: account.state.members.map((member) => (
          member.id === account.profile.memberId
            ? {
                ...member,
                name: profileDraft.displayName.trim(),
                email: normalizedEmail,
                avatarId: profileDraft.avatarId,
                flag: profileDraft.flag,
              }
            : member
        )),
      },
    }));
    setNotice("Profile updated.");
  }

  function handleAddMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!memberForm.name.trim()) {
      setNotice("Add a name before creating a member.");
      return;
    }

    const nextMember: Member = {
      id: generateId("member"),
      name: memberForm.name.trim(),
      email: memberForm.email.trim(),
      avatarId: memberForm.avatarId,
      flag: memberForm.flag,
    };

    updateActiveAccount((account) => ({
      ...account,
      state: {
        ...account.state,
        members: [...account.state.members, nextMember],
        groups: account.state.groups.map((group) => (
          group.id === account.state.selectedGroupId
            ? { ...group, memberIds: uniqueIds([...group.memberIds, nextMember.id]) }
            : group
        )),
      },
    }));
    setMemberForm(createMemberForm());
    setExpenseForm((current) => ({
      ...current,
      participantIds: uniqueIds([...current.participantIds, nextMember.id]),
      splitInputs: { ...current.splitInputs, [nextMember.id]: "" },
    }));
    setNotice("Member added.");
  }

  function handleRemoveMember(memberId: string) {
    if (memberId === currentUserId) {
      setNotice("Your profile stays in the workspace.");
      return;
    }

    const hasOwnedExpense = state.expenses.some((expense) => expense.paidById === memberId);
    if (hasOwnedExpense) {
      setNotice("This member has payment history, so removal is blocked for now.");
      return;
    }

    updateActiveAccount((account) => ({
      ...account,
      state: {
        ...account.state,
        members: account.state.members.filter((member) => member.id !== memberId),
        groups: account.state.groups.map((group) => ({
          ...group,
          memberIds: group.memberIds.filter((id) => id !== memberId),
        })),
        expenses: account.state.expenses.map((expense) => ({
          ...expense,
          participantIds: expense.participantIds.filter((id) => id !== memberId),
          shares: Object.fromEntries(Object.entries(expense.shares).filter(([id]) => id !== memberId)),
        })),
        transfers: account.state.transfers.filter((transfer) => transfer.fromId !== memberId && transfer.toId !== memberId),
      },
    }));
    setNotice("Member removed.");
  }

  function handleCreateInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!inviteForm.email.trim()) {
      setNotice("Add an email so the invite has somewhere to go.");
      return;
    }

    const nextInvite: Invite = {
      id: generateId("invite"),
      name: inviteForm.name.trim(),
      email: inviteForm.email.trim().toLowerCase(),
      message: inviteForm.message.trim() || "Join my Fairshare workspace and we can keep every expense clear.",
      createdAt: new Date().toISOString(),
      status: "draft",
    };

    updateActiveAccount((account) => ({
      ...account,
      state: {
        ...account.state,
        invites: [nextInvite, ...account.state.invites],
      },
    }));
    setInviteForm(createInviteForm());
    setNotice("Invite draft ready.");
  }

  async function handleCopyInvite(invite: Invite) {
    const copy = buildInviteMessage(invite, state.workspaceName, profile.displayName);
    try {
      await navigator.clipboard.writeText(copy);
      setNotice("Invite copied.");
    } catch {
      setNotice("Copy is unavailable here, but the email draft still works.");
    }
  }

  function handleOpenExpenseSheet(groupId?: string) {
    setEditingExpenseId(null);
    setExpenseForm(createExpenseForm(activeAccount, groupId ?? state.selectedGroupId));
    setIsExpenseSheetOpen(true);
  }

  function handleEditExpense(expense: Expense) {
    setEditingExpenseId(expense.id);
    setExpenseForm({
      groupId: expense.groupId,
      amount: String(expense.amount),
      currencyCode: expense.currencyCode,
      description: expense.description,
      categoryId: expense.categoryId,
      paidById: expense.paidById,
      participantIds: expense.participantIds,
      splitMethod: expense.splitMethod,
      splitInputs: expense.participantIds.reduce<Record<string, string>>((accumulator, memberId) => {
        accumulator[memberId] = expense.splitMethod === "equal" ? "" : String(expense.shares[memberId] ?? "");
        return accumulator;
      }, {}),
      notes: expense.notes,
    });
    setIsExpenseSheetOpen(true);
  }

  function handleDeleteExpense(expenseId: string) {
    updateActiveAccount((account) => ({
      ...account,
      state: {
        ...account.state,
        expenses: account.state.expenses.filter((expense) => expense.id !== expenseId),
      },
    }));
    setNotice("Expense removed.");
  }

  function handleExpenseSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!splitPreview.valid) {
      setNotice(splitPreview.error || "Check the split before saving.");
      return;
    }
    if (!expenseForm.description.trim()) {
      setNotice("Add a short description so people know what this was for.");
      return;
    }

    const nextExpense: Expense = {
      id: editingExpenseId ?? generateId("expense"),
      groupId: expenseForm.groupId,
      description: expenseForm.description.trim(),
      categoryId: expenseForm.categoryId,
      amount: splitPreview.totalOriginal,
      currencyCode: expenseForm.currencyCode,
      paidById: expenseForm.paidById,
      participantIds: splitPreview.lines.map((line) => line.memberId),
      splitMethod: expenseForm.splitMethod,
      shares: splitPreview.rawShares,
      notes: expenseForm.notes.trim(),
      createdAt: editingExpenseId
        ? state.expenses.find((expense) => expense.id === editingExpenseId)?.createdAt ?? new Date().toISOString()
        : new Date().toISOString(),
    };

    updateActiveAccount((account) => ({
      ...account,
      state: {
        ...account.state,
        selectedGroupId: expenseForm.groupId,
        expenses: editingExpenseId
          ? account.state.expenses.map((expense) => expense.id === editingExpenseId ? nextExpense : expense)
          : [nextExpense, ...account.state.expenses],
      },
    }));

    setExpenseForm(createExpenseForm(activeAccount, expenseForm.groupId));
    setEditingExpenseId(null);
    setIsExpenseSheetOpen(false);
    setNotice(editingExpenseId ? "Expense updated." : "Added successfully.");
  }

  function handleToggleParticipant(memberId: string) {
    setExpenseForm((current) => {
      const exists = current.participantIds.includes(memberId);
      const participantIds = exists
        ? current.participantIds.filter((id) => id !== memberId)
        : [...current.participantIds, memberId];
      return {
        ...current,
        participantIds,
        splitInputs: mergeSplitInputs(current.splitInputs, participantIds),
      };
    });
  }

  function handleSplitInputChange(memberId: string, value: string) {
    setExpenseForm((current) => ({
      ...current,
      splitInputs: { ...current.splitInputs, [memberId]: value },
    }));
  }

  function handleMarkSettled(suggestion: SettlementSuggestion) {
    updateActiveAccount((account) => ({
      ...account,
      state: {
        ...account.state,
        transfers: [
          {
            id: generateId("settlement"),
            fromId: suggestion.from.id,
            toId: suggestion.to.id,
            amount: suggestion.amount,
            currencyCode,
            createdAt: new Date().toISOString(),
            note: `Settled between ${suggestion.from.name} and ${suggestion.to.name}`,
          },
          ...account.state.transfers,
        ],
      },
    }));
    setNotice("Settlement recorded.");
  }

  function handleLogout() {
    setSessionId(null);
    setAuthMode("login");
    setNotice("Logged out.");
  }

  function renderScreen() {
    switch (activeTab) {
      case "home":
        return (
          <HomeScreen
            currencyCode={currencyCode}
            currentUser={currentUser}
            totalBalance={totalBalance}
            monthlyTotal={monthlyTotal}
            totalSpent={totalSpent}
            groups={groupInsights}
            recentActivity={recentActivity}
            onOpenExpenseSheet={() => handleOpenExpenseSheet()}
            onOpenSettlements={() => setActiveTab("settlements")}
            onSelectGroup={(groupId) => {
              updateActiveAccount((account) => ({
                ...account,
                state: { ...account.state, selectedGroupId: groupId },
              }));
              setActiveTab("group");
            }}
          />
        );
      case "activity":
        return <ActivityScreen currencyCode={currencyCode} groupedActivity={groupedActivity} />;
      case "group":
        return (
          <GroupScreen
            currencyCode={currencyCode}
            groups={state.groups}
            selectedGroupId={selectedGroup.id}
            selectedInsight={selectedGroupInsight}
            members={state.members}
            groupExpenses={groupExpenses}
            groupRelationships={groupRelationships}
            groupSettlements={groupSettlements}
            onSelectGroup={(groupId) => updateActiveAccount((account) => ({
              ...account,
              state: { ...account.state, selectedGroupId: groupId },
            }))}
            onOpenExpenseSheet={(groupId) => handleOpenExpenseSheet(groupId)}
            onEditExpense={handleEditExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        );
      case "people":
        return (
          <PeopleScreen
            currencyCode={currencyCode}
            currentUserId={currentUserId}
            members={state.members}
            relationships={relationships}
            memberForm={memberForm}
            inviteForm={inviteForm}
            invites={state.invites}
            workspaceName={state.workspaceName}
            profileName={profile.displayName}
            onChangeMemberForm={setMemberForm}
            onAddMember={handleAddMember}
            onRemoveMember={handleRemoveMember}
            onChangeInviteForm={setInviteForm}
            onCreateInvite={handleCreateInvite}
            onCopyInvite={handleCopyInvite}
          />
        );
      case "settlements":
        return (
          <SettlementsScreen
            currencyCode={currencyCode}
            relationships={relationships}
            settlements={settlements}
            onMarkSettled={handleMarkSettled}
          />
        );
      case "settings":
        return (
          <SettingsScreen
            profileDraft={profileDraft}
            onChangeProfileDraft={setProfileDraft}
            onSave={handleProfileSave}
            onLogout={handleLogout}
          />
        );
      default:
        return null;
    }
  }

  return (
    <div className="app-shell">
      <div className="product-shell">
        <header className="app-topbar">
          <div>
            <p className="eyebrow">Fairshare</p>
            <h1>{state.workspaceName}</h1>
          </div>
          <div className="topbar-actions">
            <div className="theme-chip">{resolvedTheme === "dark" ? "Dark" : "Light"} mode</div>
            <AvatarBadge avatarId={profile.avatarId} label={profile.displayName} flag={profile.flag} />
          </div>
        </header>

        <div className="screen-frame">{renderScreen()}</div>

        <button className="fab-button" type="button" onClick={() => handleOpenExpenseSheet()} aria-label="Add expense">
          <span>+</span>
          <strong>Add expense</strong>
        </button>

        <nav className="bottom-nav" aria-label="Primary navigation">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              className={activeTab === tab.id ? "nav-item active" : "nav-item"}
              type="button"
              onClick={() => setActiveTab(tab.id)}
            >
              <span className="nav-icon">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <ExpenseSheet
        isOpen={isExpenseSheetOpen}
        currencyCode={currencyCode}
        groups={state.groups}
        members={state.members}
        editingExpenseId={editingExpenseId}
        form={expenseForm}
        preview={splitPreview}
        onClose={() => {
          setIsExpenseSheetOpen(false);
          setEditingExpenseId(null);
        }}
        onSubmit={handleExpenseSubmit}
        onChangeForm={setExpenseForm}
        onToggleParticipant={handleToggleParticipant}
        onChangeSplitInput={handleSplitInputChange}
      />

      <Toast message={notice} />
    </div>
  );
}

function AuthScreen({
  authMode,
  authForm,
  authBusy,
  authError,
  authShowPassword,
  onChangeForm,
  onSetMode,
  onSubmit,
  onTogglePassword,
}: {
  authMode: AuthMode;
  authForm: AuthFormState;
  authBusy: boolean;
  authError: string;
  authShowPassword: boolean;
  onChangeForm: (form: AuthFormState) => void;
  onSetMode: (mode: AuthMode) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>;
  onTogglePassword: () => void;
}) {
  const headline = authMode === "signup"
    ? "Shared expenses, minus the awkwardness"
    : authMode === "login"
      ? "Welcome back"
      : "Reset your password";
  const body = authMode === "signup"
    ? "Track every dinner, bill, trip, and household cost in one polished shared space."
    : authMode === "login"
      ? "Pick up exactly where you left off."
      : "This local-first version updates the password on this device right away.";

  return (
    <div className="auth-shell">
      <section className="auth-hero">
        <div className="brand-mark">✦</div>
        <p className="eyebrow">Fairshare</p>
        <h1>{headline}</h1>
        <p className="muted-copy">{body}</p>

        <div className="auth-benefits">
          <article className="benefit-card">
            <strong>Split in seconds</strong>
            <p>No awkward math needed. Equal, exact, and percent splits update live.</p>
          </article>
          <article className="benefit-card">
            <strong>Feels premium</strong>
            <p>Soft pink brand, calm spacing, clean hierarchy, and mobile-first flow.</p>
          </article>
          <article className="benefit-card">
            <strong>Works globally</strong>
            <p>AUD, USD, and BDT support with fixed-rate conversion built in.</p>
          </article>
        </div>
      </section>

      <section className="auth-card">
        <div className="segmented-control auth-tabs">
          <button className={authMode === "signup" ? "segment active" : "segment"} type="button" onClick={() => onSetMode("signup")}>Sign up</button>
          <button className={authMode === "login" ? "segment active" : "segment"} type="button" onClick={() => onSetMode("login")}>Log in</button>
          <button className={authMode === "forgot" ? "segment active" : "segment"} type="button" onClick={() => onSetMode("forgot")}>Forgot</button>
        </div>

        <form className="stack" onSubmit={onSubmit}>
          {authMode === "signup" && (
            <label>
              Full name
              <input
                value={authForm.name}
                onChange={(event) => onChangeForm({ ...authForm, name: event.target.value })}
                placeholder="How should your profile appear?"
              />
            </label>
          )}

          <label>
            Email
            <input
              type="email"
              value={authForm.email}
              onChange={(event) => onChangeForm({ ...authForm, email: event.target.value })}
              placeholder="you@example.com"
            />
          </label>

          <label>
            {authMode === "forgot" ? "New password" : "Password"}
            <div className="password-row">
              <input
                type={authShowPassword ? "text" : "password"}
                value={authForm.password}
                onChange={(event) => onChangeForm({ ...authForm, password: event.target.value })}
                placeholder={authMode === "forgot" ? "Choose a fresh password" : "Enter your password"}
              />
              <button className="ghost-button small-button" type="button" onClick={onTogglePassword}>
                {authShowPassword ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          {authError ? <p className="inline-error">{authError}</p> : null}

          <button className="primary-button large-button" type="submit" disabled={authBusy}>
            {authBusy ? "Working..." : authMode === "signup" ? "Create account" : authMode === "login" ? "Log in" : "Update password"}
          </button>
        </form>
      </section>
    </div>
  );
}

function HomeScreen({
  currencyCode,
  currentUser,
  totalBalance,
  monthlyTotal,
  totalSpent,
  groups,
  recentActivity,
  onOpenExpenseSheet,
  onOpenSettlements,
  onSelectGroup,
}: {
  currencyCode: CurrencyCode;
  currentUser: Member;
  totalBalance: number;
  monthlyTotal: number;
  totalSpent: number;
  groups: GroupInsight[];
  recentActivity: ActivityItem[];
  onOpenExpenseSheet: () => void;
  onOpenSettlements: () => void;
  onSelectGroup: (groupId: string) => void;
}) {
  return (
    <main className="screen-stack home-screen">
      <section className="hero-card sticky-card">
        <div className="hero-header">
          <div>
            <p className="card-kicker">Current balance</p>
            <h2>{describeBalance(totalBalance, currencyCode)}</h2>
            <p className="muted-copy">No awkward math needed. Everything is already netted down to the simplest result.</p>
          </div>
          <AvatarBadge avatarId={currentUser.avatarId} flag={currentUser.flag} label={currentUser.name} large />
        </div>

        <div className="hero-balance-row">
          <BalancePill currencyCode={currencyCode} value={totalBalance} large />
          <div className="hero-actions">
            <button className="primary-button" type="button" onClick={onOpenExpenseSheet}>Add expense</button>
            <button className="ghost-button" type="button" onClick={onOpenSettlements}>Settle up</button>
          </div>
        </div>

        <div className="stats-strip">
          <SummaryCard label="This month" value={formatMoney(monthlyTotal, currencyCode)} helper="Recent shared spending" />
          <SummaryCard label="All time" value={formatMoney(totalSpent, currencyCode)} helper="Across every group" />
          <SummaryCard label="Groups" value={String(groups.length)} helper="Ready for quick access" />
        </div>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Your groups</p>
            <h3>Jump straight into what matters</h3>
          </div>
        </div>

        <div className="stack">
          {groups.map((insight) => (
            <button key={insight.group.id} className="group-card" type="button" onClick={() => onSelectGroup(insight.group.id)}>
              <div className="group-card-main">
                <div className="group-badge" style={{ background: insight.group.color }}>
                  <span>{insight.group.emoji}</span>
                </div>
                <div>
                  <strong>{insight.group.name}</strong>
                  <p className="muted-copy">{insight.expenseCount} expenses · {formatMoney(insight.totalSpent, currencyCode)}</p>
                </div>
              </div>
              <BalancePill currencyCode={currencyCode} value={insight.yourNet} />
            </button>
          ))}
        </div>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Recent activity</p>
            <h3>Fast enough to scan in a few seconds</h3>
          </div>
        </div>

        {recentActivity.length > 0 ? (
          <div className="stack">
            {recentActivity.map((item) => (
              <ActivityRow key={item.id} item={item} currencyCode={currencyCode} />
            ))}
          </div>
        ) : (
          <EmptyState title="No recent activity" description="Your newest expenses and settlements will appear here." />
        )}
      </section>
    </main>
  );
}

function ActivityScreen({
  currencyCode,
  groupedActivity,
}: {
  currencyCode: CurrencyCode;
  groupedActivity: ActivityGroup[];
}) {
  return (
    <main className="screen-stack">
      <section className="hero-card compact-hero sticky-card">
        <p className="card-kicker">Activity feed</p>
        <h2>A clean record of every shared moment</h2>
        <p className="muted-copy">Expenses, invites, and settlements are grouped into a clear mobile-friendly feed.</p>
      </section>

      {groupedActivity.length > 0 ? groupedActivity.map((group) => (
        <section className="section-card" key={group.label}>
          <div className="section-header"><h3>{group.label}</h3></div>
          <div className="stack">
            {group.items.map((item) => (
              <ActivityRow key={item.id} item={item} currencyCode={currencyCode} />
            ))}
          </div>
        </section>
      )) : (
        <section className="section-card">
          <EmptyState title="Nothing here yet" description="As soon as an expense is added, the feed becomes a fast, readable timeline." />
        </section>
      )}
    </main>
  );
}

function GroupScreen({
  currencyCode,
  groups,
  selectedGroupId,
  selectedInsight,
  members,
  groupExpenses,
  groupRelationships,
  groupSettlements,
  onSelectGroup,
  onOpenExpenseSheet,
  onEditExpense,
  onDeleteExpense,
}: {
  currencyCode: CurrencyCode;
  groups: Group[];
  selectedGroupId: string;
  selectedInsight: GroupInsight;
  members: Member[];
  groupExpenses: Expense[];
  groupRelationships: Relationship[];
  groupSettlements: SettlementSuggestion[];
  onSelectGroup: (groupId: string) => void;
  onOpenExpenseSheet: (groupId: string) => void;
  onEditExpense: (expense: Expense) => void;
  onDeleteExpense: (expenseId: string) => void;
}) {
  const selectedGroup = selectedInsight.group;
  const groupMembers = members.filter((member) => selectedGroup.memberIds.includes(member.id));

  return (
    <main className="screen-stack">
      <section className="hero-card sticky-card compact-hero">
        <div className="section-header no-divider">
          <div>
            <p className="card-kicker">Group details</p>
            <h2>{selectedGroup.name}</h2>
            <p className="muted-copy">One focused place for balances, expenses, and the shortest settlement path.</p>
          </div>
          <button className="primary-button" type="button" onClick={() => onOpenExpenseSheet(selectedGroup.id)}>Add expense</button>
        </div>

        <div className="chip-row">
          {groups.map((group) => (
            <button key={group.id} className={group.id === selectedGroupId ? "chip-button active" : "chip-button"} type="button" onClick={() => onSelectGroup(group.id)}>
              <span>{group.emoji}</span>
              <span>{group.name}</span>
            </button>
          ))}
        </div>

        <div className="stats-strip">
          <SummaryCard label="Group total" value={formatMoney(selectedInsight.totalSpent, currencyCode)} helper="Converted into your default currency" />
          <SummaryCard label="Your balance" value={formatMoney(selectedInsight.yourNet, currencyCode)} helper="Relative to this group only" />
          <SummaryCard label="Members" value={String(groupMembers.length)} helper="Visible and easy to scan" />
        </div>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Members</p>
            <h3>Balances inside this group</h3>
          </div>
        </div>

        <div className="stack">
          {groupRelationships.length > 0 ? groupRelationships.map((relationship) => (
            <article className="person-card" key={relationship.member.id}>
              <div className="person-meta">
                <AvatarBadge avatarId={relationship.member.avatarId} flag={relationship.member.flag} label={relationship.member.name} />
                <div>
                  <strong>{relationship.member.name}</strong>
                  <p className="muted-copy">
                    {relationship.net > 0.009
                      ? `${relationship.member.name} owes you`
                      : relationship.net < -0.009
                        ? `You owe ${relationship.member.name}`
                        : "All settled"}
                  </p>
                </div>
              </div>
              <BalancePill currencyCode={currencyCode} value={relationship.net} />
            </article>
          )) : <EmptyState title="All settled" description="This group has no remaining balances right now." />}
        </div>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Settlement suggestions</p>
            <h3>Less back-and-forth</h3>
          </div>
        </div>

        {groupSettlements.length > 0 ? (
          <div className="stack">
            {groupSettlements.map((suggestion) => (
              <article className="settlement-card" key={`${suggestion.from.id}-${suggestion.to.id}`}>
                <div>
                  <strong>{suggestion.from.name} pays {suggestion.to.name}</strong>
                  <p className="muted-copy">A cleaner path than multiple separate repayments.</p>
                </div>
                <strong>{formatMoney(suggestion.amount, currencyCode)}</strong>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No suggested repayments" description="This group is either fresh or already balanced." />
        )}
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Expenses</p>
            <h3>Recent group charges</h3>
          </div>
        </div>

        {groupExpenses.length > 0 ? (
          <div className="stack">
            {groupExpenses.map((expense) => (
              <article className="expense-card" key={expense.id}>
                <div className="expense-card-main">
                  <div className="expense-icon">{getCategory(expense.categoryId).icon}</div>
                  <div>
                    <strong>{expense.description}</strong>
                    <p className="muted-copy">{formatDate(expense.createdAt)} · {getCategory(expense.categoryId).label} · {formatMoney(expense.amount, expense.currencyCode)}</p>
                  </div>
                </div>
                <div className="expense-card-actions">
                  <button className="ghost-button small-button" type="button" onClick={() => onEditExpense(expense)}>Edit</button>
                  <button className="ghost-button small-button danger-text" type="button" onClick={() => onDeleteExpense(expense.id)}>Delete</button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No expenses yet" description="Add the first one and the whole group becomes much easier to understand." />
        )}
      </section>
    </main>
  );
}

function PeopleScreen({
  currencyCode,
  currentUserId,
  members,
  relationships,
  memberForm,
  inviteForm,
  invites,
  workspaceName,
  profileName,
  onChangeMemberForm,
  onAddMember,
  onRemoveMember,
  onChangeInviteForm,
  onCreateInvite,
  onCopyInvite,
}: {
  currencyCode: CurrencyCode;
  currentUserId: string;
  members: Member[];
  relationships: Relationship[];
  memberForm: MemberForm;
  inviteForm: InviteForm;
  invites: Invite[];
  workspaceName: string;
  profileName: string;
  onChangeMemberForm: (value: MemberForm | ((current: MemberForm) => MemberForm)) => void;
  onAddMember: (event: FormEvent<HTMLFormElement>) => void;
  onRemoveMember: (memberId: string) => void;
  onChangeInviteForm: (value: InviteForm | ((current: InviteForm) => InviteForm)) => void;
  onCreateInvite: (event: FormEvent<HTMLFormElement>) => void;
  onCopyInvite: (invite: Invite) => void | Promise<void>;
}) {
  return (
    <main className="screen-stack">
      <section className="hero-card sticky-card compact-hero">
        <p className="card-kicker">People</p>
        <h2>Every person feels like a real participant</h2>
        <p className="muted-copy">Profiles, flags, avatars, balances, and invite drafts all stay clear and lightweight.</p>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Member balances</p>
            <h3>Relative to you</h3>
          </div>
        </div>

        <div className="stack">
          {relationships.length > 0 ? relationships.map((relationship) => (
            <article className="person-card" key={relationship.member.id}>
              <div className="person-meta">
                <AvatarBadge avatarId={relationship.member.avatarId} flag={relationship.member.flag} label={relationship.member.name} />
                <div>
                  <strong>{relationship.member.name}</strong>
                  <p className="muted-copy">
                    {relationship.net > 0.009
                      ? `${relationship.member.name} owes you ${formatMoney(relationship.net, currencyCode)}`
                      : relationship.net < -0.009
                        ? `You owe ${relationship.member.name} ${formatMoney(Math.abs(relationship.net), currencyCode)}`
                        : "All settled"}
                  </p>
                </div>
              </div>
              <button className="ghost-button small-button" type="button" onClick={() => onRemoveMember(relationship.member.id)}>
                {relationship.member.id === currentUserId ? "Owner" : "Remove"}
              </button>
            </article>
          )) : <EmptyState title="No balances yet" description="Once you split an expense, each person gets a clean balance card." />}
        </div>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Invite collaborators</p>
            <h3>Email-ready collaboration</h3>
          </div>
        </div>

        <form className="stack" onSubmit={onCreateInvite}>
          <div className="field-grid">
            <label>
              Name
              <input value={inviteForm.name} onChange={(event) => onChangeInviteForm((current) => ({ ...current, name: event.target.value }))} placeholder="Optional name" />
            </label>
            <label>
              Email
              <input type="email" value={inviteForm.email} onChange={(event) => onChangeInviteForm((current) => ({ ...current, email: event.target.value }))} placeholder="friend@example.com" />
            </label>
          </div>
          <label>
            Message
            <input value={inviteForm.message} onChange={(event) => onChangeInviteForm((current) => ({ ...current, message: event.target.value }))} placeholder="Join me so shared costs stay simple." />
          </label>
          <button className="primary-button" type="submit">Create invite</button>
        </form>

        {invites.length > 0 ? (
          <div className="stack">
            {invites.map((invite) => (
              <article className="invite-card" key={invite.id}>
                <div>
                  <strong>{invite.name || invite.email}</strong>
                  <p className="muted-copy">{invite.email}</p>
                  <p className="invite-code">Invite code: {invite.id}</p>
                </div>
                <div className="invite-actions">
                  <a className="ghost-button small-button link-button" href={buildInviteMailto(invite, workspaceName, profileName)}>
                    Email invite
                  </a>
                  <button className="secondary-button small-button" type="button" onClick={() => onCopyInvite(invite)}>
                    Copy text
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="No invites yet" description="Create an invite and Fairshare will prepare the email text for you." />
        )}
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Add someone new</p>
            <h3>Create a member card</h3>
          </div>
        </div>

        <form className="stack" onSubmit={onAddMember}>
          <div className="field-grid">
            <label>
              Name
              <input value={memberForm.name} onChange={(event) => onChangeMemberForm((current) => ({ ...current, name: event.target.value }))} placeholder="New member name" />
            </label>
            <label>
              Email
              <input type="email" value={memberForm.email} onChange={(event) => onChangeMemberForm((current) => ({ ...current, email: event.target.value }))} placeholder="Optional email" />
            </label>
            <label>
              Flag
              <select value={memberForm.flag} onChange={(event) => onChangeMemberForm((current) => ({ ...current, flag: event.target.value }))}>
                {FLAGS.map((flag) => (
                  <option key={flag.label} value={flag.value}>{flag.value} {flag.label}</option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <p className="field-label">Avatar or object</p>
            <div className="avatar-grid">
              {AVATARS.map((avatar) => (
                <button key={avatar.id} type="button" className={memberForm.avatarId === avatar.id ? "avatar-tile active" : "avatar-tile"} onClick={() => onChangeMemberForm((current) => ({ ...current, avatarId: avatar.id }))}>
                  <AvatarBadge avatarId={avatar.id} label={avatar.label} small />
                  <span>{avatar.label}</span>
                </button>
              ))}
            </div>
          </div>

          <button className="primary-button" type="submit">Add member</button>
        </form>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">All members</p>
            <h3>The full workspace roster</h3>
          </div>
        </div>

        <div className="member-grid">
          {members.map((member) => (
            <article className="member-tile" key={member.id}>
              <AvatarBadge avatarId={member.avatarId} flag={member.flag} label={member.name} large />
              <strong>{member.name}</strong>
              <p className="muted-copy">{member.email || "No email added yet"}</p>
              <span className="status-badge">{member.id === currentUserId ? "You" : "Active"}</span>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function SettlementsScreen({
  currencyCode,
  relationships,
  settlements,
  onMarkSettled,
}: {
  currencyCode: CurrencyCode;
  relationships: Relationship[];
  settlements: SettlementSuggestion[];
  onMarkSettled: (suggestion: SettlementSuggestion) => void;
}) {
  return (
    <main className="screen-stack">
      <section className="hero-card sticky-card compact-hero">
        <p className="card-kicker">Settlements</p>
        <h2>Repayments made simple</h2>
        <p className="muted-copy">One place to settle balances with fewer transfers and more confidence.</p>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Suggested settlements</p>
            <h3>The shortest route to zero</h3>
          </div>
        </div>

        {settlements.length > 0 ? (
          <div className="stack">
            {settlements.map((suggestion) => (
              <article className="settlement-card" key={`${suggestion.from.id}-${suggestion.to.id}`}>
                <div>
                  <strong>{suggestion.from.name} pays {suggestion.to.name}</strong>
                  <p className="muted-copy">This collapses multiple smaller debts into one cleaner repayment.</p>
                </div>
                <div className="settlement-actions">
                  <strong>{formatMoney(suggestion.amount, currencyCode)}</strong>
                  <button className="primary-button small-button" type="button" onClick={() => onMarkSettled(suggestion)}>
                    Mark as settled
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="All settled" description="Nothing is left to repay right now." />
        )}
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="card-kicker">Debt graph</p>
            <h3>Who owes whom</h3>
          </div>
        </div>

        {relationships.length > 0 ? (
          <div className="stack">
            {relationships.map((relationship) => (
              <article className="graph-row" key={relationship.member.id}>
                <div className="person-meta">
                  <AvatarBadge avatarId={relationship.member.avatarId} flag={relationship.member.flag} label={relationship.member.name} />
                  <div>
                    <strong>{relationship.member.name}</strong>
                    <p className="muted-copy">
                      They owe you {formatMoney(relationship.theyOweYou, currencyCode)} · You owe them {formatMoney(relationship.youOweThem, currencyCode)}
                    </p>
                  </div>
                </div>
                <BalancePill currencyCode={currencyCode} value={relationship.net} />
              </article>
            ))}
          </div>
        ) : (
          <EmptyState title="Nothing to settle" description="Your debt graph becomes visible as soon as the first expense is added." />
        )}
      </section>
    </main>
  );
}

function SettingsScreen({
  profileDraft,
  onChangeProfileDraft,
  onSave,
  onLogout,
}: {
  profileDraft: ProfileDraft;
  onChangeProfileDraft: (value: ProfileDraft | ((current: ProfileDraft) => ProfileDraft)) => void;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onLogout: () => void;
}) {
  return (
    <main className="screen-stack">
      <section className="hero-card sticky-card compact-hero">
        <p className="card-kicker">Profile and settings</p>
        <h2>Quiet, polished control</h2>
        <p className="muted-copy">Appearance, currency, notifications, and identity all live in one calm place.</p>
      </section>

      <form className="section-card stack" onSubmit={onSave}>
        <div className="section-header">
          <div>
            <p className="card-kicker">Profile</p>
            <h3>Edit how you appear</h3>
          </div>
        </div>

        <div className="profile-preview">
          <AvatarBadge avatarId={profileDraft.avatarId} flag={profileDraft.flag} label={profileDraft.displayName} large />
          <div>
            <strong>{profileDraft.displayName || "Your name"}</strong>
            <p className="muted-copy">{profileDraft.email || "you@example.com"}</p>
          </div>
        </div>

        <div className="field-grid">
          <label>
            Display name
            <input value={profileDraft.displayName} onChange={(event) => onChangeProfileDraft((current) => ({ ...current, displayName: event.target.value }))} />
          </label>
          <label>
            Email
            <input type="email" value={profileDraft.email} onChange={(event) => onChangeProfileDraft((current) => ({ ...current, email: event.target.value }))} />
          </label>
          <label>
            Workspace name
            <input value={profileDraft.workspaceName} onChange={(event) => onChangeProfileDraft((current) => ({ ...current, workspaceName: event.target.value }))} />
          </label>
          <label>
            Default currency
            <select value={profileDraft.defaultCurrency} onChange={(event) => onChangeProfileDraft((current) => ({ ...current, defaultCurrency: event.target.value as CurrencyCode }))}>
              {CURRENCIES.map((currency) => (
                <option key={currency.code} value={currency.code}>{currency.code} · {currency.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div>
          <p className="field-label">Appearance</p>
          <div className="segmented-control">
            {(["light", "dark", "system"] as ThemeMode[]).map((mode) => (
              <button key={mode} className={profileDraft.themeMode === mode ? "segment active" : "segment"} type="button" onClick={() => onChangeProfileDraft((current) => ({ ...current, themeMode: mode }))}>
                {capitalize(mode)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="field-label">Flag</p>
          <div className="chip-row wrap-row">
            {FLAGS.map((flag) => (
              <button key={flag.label} className={profileDraft.flag === flag.value ? "chip-button active" : "chip-button"} type="button" onClick={() => onChangeProfileDraft((current) => ({ ...current, flag: flag.value }))}>
                <span>{flag.value}</span>
                <span>{flag.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="field-label">Avatar</p>
          <div className="avatar-grid">
            {AVATARS.map((avatar) => (
              <button key={avatar.id} className={profileDraft.avatarId === avatar.id ? "avatar-tile active" : "avatar-tile"} type="button" onClick={() => onChangeProfileDraft((current) => ({ ...current, avatarId: avatar.id }))}>
                <AvatarBadge avatarId={avatar.id} label={avatar.label} small />
                <span>{avatar.label}</span>
              </button>
            ))}
          </div>
        </div>

        <label className="switch-row">
          <span>
            <strong>Notifications</strong>
            <small>Soft reminders when balances change.</small>
          </span>
          <input type="checkbox" checked={profileDraft.notifications} onChange={(event) => onChangeProfileDraft((current) => ({ ...current, notifications: event.target.checked }))} />
        </label>

        <div className="settings-actions">
          <button className="primary-button" type="submit">Save settings</button>
          <button className="ghost-button" type="button" onClick={onLogout}>Log out</button>
        </div>
      </form>
    </main>
  );
}
