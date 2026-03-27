import { Button } from "@/components/ui/button";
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
  onOpenExpense,
  onOpenSettlements,
  onOpenGroup,
  onOpenActivity,
  onOpenGroups,
}: {
  balance: number;
  currency: CurrencyCode;
  monthlySpend: number;
  totalExpenses: number;
  groups: GroupSummary[];
  activity: ActivityItem[];
  onOpenExpense: () => void;
  onOpenSettlements: () => void;
  onOpenGroup: (groupId: string) => void;
  onOpenActivity: () => void;
  onOpenGroups: () => void;
}) {
  return (
    <div className="space-y-5">
      <BalanceCard amount={balance} currency={currency} onAddExpense={onOpenExpense} onSettleUp={onOpenSettlements} />

      <div className="grid gap-4 sm:grid-cols-3">
        <QuickStatCard label="This month" value={formatCurrency(monthlySpend, currency)} helper="Shared spending this month" />
        <QuickStatCard label="Total expenses" value={formatCurrency(totalExpenses, currency)} helper="Across every active group" />
        <QuickStatCard label="Active groups" value={String(groups.length)} helper="Fast access from one screen" />
      </div>

      <section className="space-y-4">
        <SectionHeader title="Recent activity" subtitle="The latest changes that matter" action={<Button variant="ghost" size="sm" onClick={onOpenActivity}>View all</Button>} />
        <div className="space-y-3">
          {activity.length ? activity.slice(0, 4).map((item) => <ActivityCard key={item.id} item={item} currency={currency} />) : <EmptyState title="No recent activity yet" description="Your latest expenses and settlements will appear here." action={<Button variant="outline" onClick={onOpenExpense}>Add your first expense</Button>} />}
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader title="Groups" subtitle="Open the context you care about most" />
        <div className="space-y-3">
          {groups.length ? groups.map((group) => <GroupCard key={group.group.id} summary={group} currency={currency} onOpen={() => onOpenGroup(group.group.id)} />) : <EmptyState title="No groups yet" description="Create your first group to start splitting beautifully." action={<Button onClick={onOpenGroups}>Open groups</Button>} />}
        </div>
      </section>
    </div>
  );
}
