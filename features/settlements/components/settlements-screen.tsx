import { EmptyState, SectionHeader, SettlementCard } from "@/components/shared/cards";
import { CurrencyCode, Member, Settlement } from "@/types/domain";

export function SettlementsScreen({
  settlements,
  members,
  currency,
  onMarkSettled,
}: {
  settlements: Array<Settlement & { title?: string }>;
  members: Member[];
  currency: CurrencyCode;
  onMarkSettled: (settlementId: string) => void;
}) {
  const memberNames = Object.fromEntries(members.map((member) => [member.id, member.name]));

  return (
    <div className="space-y-4">
      <SectionHeader title="Settlements" subtitle="The easiest path to getting everything back to zero" />
      {settlements.length ? settlements.map((settlement) => (
        <SettlementCard key={settlement.id} settlement={settlement} members={memberNames} currency={currency} onMarkSettled={settlement.status === "pending" ? () => onMarkSettled(settlement.id) : undefined} />
      )) : <EmptyState title="All settled" description="Nothing is waiting for repayment right now." />}
    </div>
  );
}
