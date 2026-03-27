"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ChipSelector, SplitMethodTabs, SplitPreviewPanel } from "@/components/shared/selectors";
import { buildSplitPreview } from "@/lib/expense-logic";
import { CurrencyCode, Expense, Group, Member, SplitMethod } from "@/types/domain";
import { generateId } from "@/lib/utils";

const formSchema = z.object({
  amount: z.number().positive("Add an amount."),
  description: z.string().min(2, "Add a description."),
  category: z.string().min(1, "Choose a category."),
  paidBy: z.string().min(1, "Choose who paid."),
  groupId: z.string().min(1, "Choose a group."),
  splitMethod: z.enum(["equal", "exact", "percentage"]),
  participants: z.array(z.string()).min(1, "Pick at least one participant."),
  currency: z.enum(["AUD", "USD", "BDT"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function ExpenseSheet({
  open,
  onOpenChange,
  members,
  groups,
  currency,
  onAddExpense,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[];
  groups: Group[];
  currency: CurrencyCode;
  onAddExpense: (expense: Expense) => void;
}) {
  const [shareInputs, setShareInputs] = useState<Record<string, string>>({});
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: 0,
      description: "",
      category: "Groceries",
      paidBy: members[0]?.id ?? "",
      groupId: groups[0]?.id ?? "",
      splitMethod: "equal",
      participants: groups[0]?.memberIds ?? members.map((member) => member.id),
      currency,
      notes: "",
    },
  });

  const values = form.watch();
  const availableMembers = useMemo(() => members.filter((member) => {
    const activeGroup = groups.find((group) => group.id === values.groupId) ?? groups[0];
    return activeGroup?.memberIds.includes(member.id);
  }), [groups, members, values.groupId]);
  const splitDetails = useMemo(
    () => Object.fromEntries(values.participants.map((participantId) => [participantId, Number(shareInputs[participantId] ?? 0)])),
    [values.participants, shareInputs],
  );
  const preview = buildSplitPreview(Number(values.amount || 0), values.participants, values.splitMethod, splitDetails, values.currency);
  const memberMap = Object.fromEntries(members.map((member) => [member.id, member]));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Add expense</p>
          <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Fast, elegant expense capture</h3>
          <p className="text-sm text-[color:var(--muted-foreground)]">Amount first, live split preview, and fewer taps on mobile.</p>
        </SheetHeader>

        <form
          className="mt-6 space-y-5"
          onSubmit={form.handleSubmit((data) => {
            onAddExpense({
              id: generateId("expense"),
              description: data.description,
              amount: data.amount,
              currency: data.currency,
              category: data.category,
              paidBy: data.paidBy,
              participants: data.participants,
              splitMethod: data.splitMethod,
              splitDetails: data.splitMethod === "equal" ? {} : splitDetails,
              notes: data.notes,
              groupId: data.groupId,
              date: new Date().toISOString(),
              createdAt: new Date().toISOString(),
            });
            form.reset({
              amount: 0,
              description: "",
              category: "Groceries",
              paidBy: members[0]?.id ?? "",
              groupId: groups[0]?.id ?? "",
              splitMethod: "equal",
              participants: groups[0]?.memberIds ?? members.map((member) => member.id),
              currency,
              notes: "",
            });
            setShareInputs({});
            onOpenChange(false);
          })}
        >
          <div className="rounded-[28px] bg-[color:var(--surface-elevated)] p-5">
            <label className="text-sm font-medium text-[color:var(--muted-foreground)]">Amount</label>
            <div className="mt-3 flex items-center gap-3 rounded-3xl border border-[color:var(--border)] bg-[color:var(--card)] px-4 py-3">
              <span className="text-sm font-medium text-[color:var(--muted-foreground)]">{values.currency}</span>
              <input type="number" step="0.01" className="w-full bg-transparent text-4xl font-semibold tracking-tight text-[color:var(--foreground)] outline-none" {...form.register("amount", { valueAsNumber: true })} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">Description</label>
              <Input placeholder="Dinner, rent, fuel, internet..." {...form.register("description")} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">Category</label>
              <Input placeholder="Groceries" {...form.register("category")} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">Group</label>
              <select className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]" {...form.register("groupId")}>
                {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">Paid by</label>
              <select className="h-12 w-full rounded-2xl border border-[color:var(--input)] bg-[color:var(--surface)] px-4 text-sm text-[color:var(--foreground)]" {...form.register("paidBy")}>
                {availableMembers.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium text-[color:var(--foreground)]">Split with</label>
            <ChipSelector
              members={availableMembers}
              selectedIds={values.participants}
              onToggle={(memberId) => {
                const next = values.participants.includes(memberId)
                  ? values.participants.filter((id) => id !== memberId)
                  : [...values.participants, memberId];
                form.setValue("participants", next, { shouldValidate: true });
              }}
            />
          </div>

          <div className="space-y-3">
            <label className="text-sm font-medium text-[color:var(--foreground)]">Split method</label>
            <SplitMethodTabs value={values.splitMethod as SplitMethod} onChange={(next) => form.setValue("splitMethod", next, { shouldValidate: true })} />
          </div>

          {values.splitMethod !== "equal" ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {values.participants.map((participantId) => (
                <div key={participantId} className="space-y-2">
                  <label className="text-sm font-medium text-[color:var(--foreground)]">{memberMap[participantId]?.name}</label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder={values.splitMethod === "percentage" ? "0" : "0.00"}
                    value={shareInputs[participantId] ?? ""}
                    onChange={(event) => setShareInputs((current) => ({ ...current, [participantId]: event.target.value }))}
                  />
                </div>
              ))}
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="text-sm font-medium text-[color:var(--foreground)]">Notes</label>
            <Textarea placeholder="Optional context or receipt note" {...form.register("notes")} />
          </div>

          <SplitPreviewPanel preview={preview} members={memberMap} currency={values.currency} />

          <div className="flex gap-3">
            <Button variant="secondary" type="button" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" className="flex-1">Save expense</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

