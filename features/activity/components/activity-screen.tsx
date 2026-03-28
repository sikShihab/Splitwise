"use client";

import { useMemo } from "react";
import { ReceiptText } from "lucide-react";
import { EmptyState, SectionHeader, ActivityCard } from "@/components/shared/cards";
import { SearchField } from "@/components/shared/selectors";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { usePersistedState } from "@/hooks/use-persisted-state";
import { ActivityItem, CurrencyCode } from "@/types/domain";

export function ActivityScreen({ userId, groupedActivity, currency }: { userId: string; groupedActivity: Array<{ label: string; activity: ActivityItem[] }>; currency: CurrencyCode }) {
  const [query, setQuery] = usePersistedState(getActivityPreferenceKey(userId, "query"), "");
  const [filter, setFilter] = usePersistedState<"all" | "expense" | "settlement" | "invite">(getActivityPreferenceKey(userId, "filter"), "all");
  const [sort, setSort] = usePersistedState<"newest" | "oldest">(getActivityPreferenceKey(userId, "sort"), "newest");

  const filteredGroups = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    const flat = groupedActivity.flatMap((group) => group.activity);
    const filtered = flat.filter((item) => {
      const matchesQuery = !normalizedQuery || `${item.title} ${item.subtitle}`.toLowerCase().includes(normalizedQuery);
      const matchesFilter = filter === "all" || item.type === filter;
      return matchesQuery && matchesFilter;
    }).sort((left, right) => sort === "newest"
      ? Date.parse(right.timestamp) - Date.parse(left.timestamp)
      : Date.parse(left.timestamp) - Date.parse(right.timestamp));

    return filtered.reduce<Array<{ label: string; activity: ActivityItem[] }>>((accumulator, item) => {
      const label = new Date(item.timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
      const existing = accumulator.find((entry) => entry.label === label);
      if (existing) {
        existing.activity.push(item);
      } else {
        accumulator.push({ label, activity: [item] });
      }
      return accumulator;
    }, []);
  }, [filter, groupedActivity, query, sort]);

  return (
    <div className="space-y-6">
      <SectionHeader title="Activity" subtitle="Search and sort updates when the list gets busy." />

      <div className="grid gap-3 lg:grid-cols-[1.3fr_0.7fr_0.7fr]">
        <SearchField value={query} onChange={setQuery} placeholder="Search activity" />
        <Select value={filter} onValueChange={(value) => setFilter(value as typeof filter)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All activity</SelectItem>
            <SelectItem value="expense">Expenses</SelectItem>
            <SelectItem value="settlement">Settlements</SelectItem>
            <SelectItem value="invite">Invites</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(value) => setSort(value as typeof sort)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="oldest">Oldest first</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredGroups.length ? filteredGroups.map((group) => (
        <section key={group.label} className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.22em] text-[color:var(--muted-foreground)]">{group.label}</h3>
          <div className="space-y-3">
            {group.activity.map((item) => <ActivityCard key={item.id} item={item} currency={currency} />)}
          </div>
        </section>
      )) : <EmptyState title="No activity yet" description={query || filter !== "all" ? "Try a different search or filter." : "It shows up here."} icon={<ReceiptText className="h-6 w-6" />} />}
    </div>
  );
}

function getActivityPreferenceKey(userId: string, field: "query" | "filter" | "sort") {
  return `fairshare.activity.${field}:${userId}`;
}
