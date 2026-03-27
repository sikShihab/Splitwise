import { ReceiptText } from "lucide-react";
import { EmptyState, SectionHeader, ActivityCard } from "@/components/shared/cards";
import { ActivityItem, CurrencyCode } from "@/types/domain";

export function ActivityScreen({ groupedActivity, currency }: { groupedActivity: Array<{ label: string; activity: ActivityItem[] }>; currency: CurrencyCode }) {
  return (
    <div className="space-y-6">
      <SectionHeader title="Activity" />
      {groupedActivity.length ? groupedActivity.map((group) => (
        <section key={group.label} className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">{group.label}</h3>
          <div className="space-y-3">
            {group.activity.map((item) => <ActivityCard key={item.id} item={item} currency={currency} />)}
          </div>
        </section>
      )) : <EmptyState title="No activity yet" description="It shows up here." icon={<ReceiptText className="h-6 w-6" />} />}
    </div>
  );
}
