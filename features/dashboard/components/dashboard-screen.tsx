import { Layers3, ReceiptText, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ActivityCard, BalanceCard, EmptyState, GroupCard, QuickStatCard, SectionHeader } from "@/components/shared/cards";
import { ActivityItem, CurrencyCode, GroupSummary } from "@/types/domain";
import { formatCurrency } from "@/lib/utils";

export function DashboardScreen({
  balance,
  currency,
  monthlySpend,
  totalExpenses,
  groups,
  activity,
  onboarding,
  reminders,
  onOpenExpense,
  onOpenSettlements,
  onOpenGroup,
  onOpenActivity,
  onOpenGroups,
  onOpenPeople,
}: {
  balance: number;
  currency: CurrencyCode;
  monthlySpend: number;
  totalExpenses: number;
  groups: GroupSummary[];
  activity: ActivityItem[];
  onboarding: { completed: number; total: number; hasGroup: boolean; hasPerson: boolean; hasExpense: boolean };
  reminders: Array<{ id: string; title: string; description: string; actionLabel: string; onAction: () => void; onDismiss: () => void }>;
  onOpenExpense: () => void;
  onOpenSettlements: () => void;
  onOpenGroup: (groupId: string) => void;
  onOpenActivity: () => void;
  onOpenGroups: () => void;
  onOpenPeople: () => void;
}) {
  const recentActivity = activity.slice(0, 3);
  const nextStep = !onboarding.hasGroup
    ? { title: "Create a group", actionLabel: "Create group", onAction: onOpenGroups, icon: Layers3 }
    : !onboarding.hasPerson
      ? { title: "Add a person", actionLabel: "Open people", onAction: onOpenPeople, icon: UserPlus }
      : !onboarding.hasExpense
        ? { title: "Add an expense", actionLabel: "Add expense", onAction: onOpenExpense, icon: ReceiptText }
        : null;

  const NextIcon = nextStep?.icon;

  return (
    <div className="space-y-6">
      {nextStep && NextIcon ? (
        <Card className="overflow-hidden border border-[color:var(--border)] bg-[color:var(--card)]">
          <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-[color:var(--secondary)] text-[color:var(--primary)]">
                <NextIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight text-[color:var(--foreground)]">{nextStep.title}</h2>
                <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{onboarding.completed} of {onboarding.total} done</p>
              </div>
            </div>
            <Button onClick={nextStep.onAction}><NextIcon className="mr-2 h-4 w-4" />{nextStep.actionLabel}</Button>
          </CardContent>
        </Card>
      ) : null}

      {reminders.length ? (
        <div className="grid gap-3 lg:grid-cols-2">
          {reminders.map((reminder) => (
            <Card key={reminder.id} className="border border-[color:var(--border)] bg-[color:var(--surface-elevated)]">
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-[color:var(--foreground)]">{reminder.title}</p>
                  <p className="mt-1 text-sm text-[color:var(--muted-foreground)]">{reminder.description}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" onClick={reminder.onAction}>{reminder.actionLabel}</Button>
                  <Button size="icon" variant="ghost" onClick={reminder.onDismiss} aria-label="Dismiss reminder">×</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      <BalanceCard amount={balance} currency={currency} onAddExpense={onOpenExpense} onSettleUp={onOpenSettlements} />

      <div className="grid gap-4 sm:grid-cols-3">
        <QuickStatCard label="This month" value={formatCurrency(monthlySpend, currency)} helper="Shared spend" />
        <QuickStatCard label="Total" value={formatCurrency(totalExpenses, currency)} helper="Tracked so far" />
        <QuickStatCard label="Groups" value={String(groups.length)} helper="Active now" />
      </div>

      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="space-y-4">
          <SectionHeader title="Recent activity" action={<Button variant="ghost" size="sm" onClick={onOpenActivity}>All</Button>} />
          <div className="space-y-3">
            {recentActivity.length ? recentActivity.map((item) => <ActivityCard key={item.id} item={item} currency={currency} />) : <EmptyState title="No activity yet" description="Add your first expense." icon={<ReceiptText className="h-6 w-6" />} action={<Button onClick={onOpenExpense}><ReceiptText className="mr-2 h-4 w-4" />Add expense</Button>} />}
          </div>
        </div>

        <div className="space-y-4">
          <SectionHeader title="Groups" action={groups.length ? <Button variant="ghost" size="sm" onClick={onOpenGroups}>All</Button> : undefined} />
          <div className="space-y-3">
            {groups.length ? groups.slice(0, 3).map((group) => <GroupCard key={group.group.id} summary={group} currency={currency} onOpen={() => onOpenGroup(group.group.id)} />) : <EmptyState title="No groups yet" description="Create your first group." icon={<Layers3 className="h-6 w-6" />} action={<Button onClick={onOpenGroups}><Layers3 className="mr-2 h-4 w-4" />Create group</Button>} />}
          </div>
        </div>
      </section>
    </div>
  );
}
