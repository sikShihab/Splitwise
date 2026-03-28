"use client";

import { useEffect, useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SpendBrandSuggestions, getSuggestedCategories } from "@/components/shared/spend-ideas";
import { ChipSelector, SplitMethodTabs, SplitPreviewPanel } from "@/components/shared/selectors";
import { buildSplitPreview } from "@/lib/expense-logic";
import { currencyOptions } from "@/lib/utils";
import { CountryCode, CurrencyCode, Expense, Group, Member, SplitMethod } from "@/types/domain";
import { generateId } from "@/lib/utils";

const formSchema = z.object({
  amount: z.number().positive("Add an amount."),
  description: z.string().min(2, "Add a description."),
  category: z.string().min(1, "Choose a category."),
  paidBy: z.string().min(1, "Choose who paid."),
  groupId: z.string().min(1, "Choose a group."),
  splitMethod: z.enum(["equal", "exact", "percentage"]),
  participants: z.array(z.string()).min(1, "Pick at least one participant."),
  currency: z.enum(["AUD", "USD", "BDT", "EUR"]),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

export function ExpenseSheet({
  open,
  onOpenChange,
  members,
  groups,
  currency,
  currentUserId,
  currentUserFlag,
  currentGroupId,
  onAddExpense,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: Member[];
  groups: Group[];
  currency: CurrencyCode;
  currentUserId: string;
  currentUserFlag: CountryCode;
  currentGroupId: string;
  onAddExpense: (expense: Expense) => void | Promise<void>;
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [amountInput, setAmountInput] = useState("");
  const [shareInputs, setShareInputs] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      amount: 0,
      description: "",
      category: "General",
      paidBy: currentUserId,
      groupId: currentGroupId || groups[0]?.id || "",
      splitMethod: "equal",
      participants: [],
      currency,
      notes: "",
    },
  });

  const values = form.watch();
  const activeGroup = useMemo(() => groups.find((group) => group.id === values.groupId) ?? groups[0], [groups, values.groupId]);
  const availableMembers = useMemo(() => members.filter((member) => activeGroup?.memberIds.includes(member.id)), [activeGroup, members]);
  const splitDetails = useMemo(() => Object.fromEntries(values.participants.map((participantId) => [participantId, Number(shareInputs[participantId] ?? 0)])), [values.participants, shareInputs]);
  const preview = buildSplitPreview(Number(amountInput || 0), values.participants, values.splitMethod, values.splitMethod === "equal" ? {} : splitDetails, values.currency);
  const memberMap = Object.fromEntries(members.map((member) => [member.id, member]));
  const suggestedCategories = useMemo(() => getSuggestedCategories(currentUserFlag), [currentUserFlag]);

  useEffect(() => {
    if (open) {
      form.reset({
        amount: 0,
        description: "",
        category: "General",
        paidBy: currentUserId,
        groupId: currentGroupId || groups[0]?.id || "",
        splitMethod: "equal",
        participants: (groups.find((group) => group.id === (currentGroupId || groups[0]?.id))?.memberIds ?? []).length ? groups.find((group) => group.id === (currentGroupId || groups[0]?.id))!.memberIds : [],
        currency,
        notes: "",
      });
      setAmountInput("");
      setShareInputs({});
      setShowAdvanced(false);
      setFormError(null);
    }
  }, [currency, currentGroupId, currentUserId, form, groups, open]);

  useEffect(() => {
    if (!activeGroup) {
      return;
    }
    form.setValue("participants", activeGroup.memberIds, { shouldValidate: true });
    if (!activeGroup.memberIds.includes(values.paidBy)) {
      form.setValue("paidBy", activeGroup.memberIds[0] ?? currentUserId, { shouldValidate: true });
    }
  }, [activeGroup?.id]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Add expense</p>
          <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Add expense</h3>
          <p className="text-sm text-[color:var(--muted-foreground)]">Start with the basics.</p>
        </SheetHeader>

        <form
          className="mt-6 space-y-5"
          onSubmit={form.handleSubmit(async (data) => {
            setFormError(null);
            const amountValue = Number(amountInput);
            if (!amountInput.trim() || !Number.isFinite(amountValue) || amountValue <= 0) {
              form.setError("amount", { type: "manual", message: "Add an amount." });
              return;
            }
            if (!preview.valid) {
              setFormError(preview.error ?? "Check the split before saving.");
              return;
            }
            try {
              await onAddExpense({
                id: generateId("expense"),
                description: data.description,
                amount: amountValue,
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
              onOpenChange(false);
            } catch {
              setFormError("We could not save that expense. Try again.");
            }
          })}
        >
          <div className="rounded-[28px] bg-[color:var(--surface-elevated)] p-5">
            <label className="text-sm font-medium text-[color:var(--muted-foreground)]">Amount</label>
            <div className="mt-3 flex items-center gap-3 rounded-3xl border border-[color:var(--border)] bg-[color:var(--card)] px-4 py-3">
              <span className="rounded-full bg-[color:var(--surface)] px-3 py-1.5 text-sm font-medium text-[color:var(--muted-foreground)]">{values.currency}</span>
              <input
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={amountInput}
                onChange={(event) => {
                  const sanitized = event.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1");
                  setAmountInput(sanitized);
                  form.setValue("amount", sanitized ? Number(sanitized) : 0, { shouldValidate: true, shouldDirty: true });
                  if (form.formState.errors.amount) {
                    form.clearErrors("amount");
                  }
                }}
                className="w-full bg-transparent text-4xl font-semibold tracking-tight text-[color:var(--foreground)] outline-none placeholder:text-[color:var(--muted-foreground)]/50"
              />
            </div>
            {form.formState.errors.amount ? <p className="mt-2 text-sm text-[color:var(--danger)]">{form.formState.errors.amount.message}</p> : null}
          </div>

          <div className="grid gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">What was it for?</label>
              <Input placeholder="Lunch, groceries, fuel" {...form.register("description")} />
              {form.formState.errors.description ? <p className="text-sm text-[color:var(--danger)]">{form.formState.errors.description.message}</p> : null}
            </div>

            <div className="space-y-3 rounded-[24px] border border-[color:var(--border)] bg-[color:var(--card)] p-4">
              <p className="text-sm font-medium text-[color:var(--foreground)]">Suggestions</p>
              <SpendBrandSuggestions
                country={currentUserFlag}
                onSelect={(brand) => {
                  form.setValue("description", brand.name, { shouldValidate: true, shouldDirty: true });
                  form.setValue("category", brand.category, { shouldValidate: true, shouldDirty: true });
                }}
              />
              <div className="flex flex-wrap gap-2">
                {suggestedCategories.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      form.setValue("category", category, { shouldValidate: true, shouldDirty: true });
                      setShowAdvanced(true);
                    }}
                    className={`rounded-full border px-3 py-2 text-sm font-medium transition ${values.category === category ? "border-[color:var(--primary)] bg-[color:var(--secondary)] text-[color:var(--foreground)]" : "border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--muted-foreground)] hover:border-[color:var(--primary)]"}`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-[color:var(--foreground)]">Group</label>
              <Select value={values.groupId || undefined} onValueChange={(value) => form.setValue("groupId", value, { shouldValidate: true })}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a group" />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((group) => <SelectItem key={group.id} value={group.id}>{`${group.emoji} ${group.name}`}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <button type="button" onClick={() => setShowAdvanced((current) => !current)} className="flex w-full items-center justify-between rounded-2xl border border-[color:var(--border)] bg-[color:var(--card)] px-4 py-3 text-left text-sm font-medium text-[color:var(--foreground)] hover:border-[color:var(--primary)] hover:bg-[color:var(--surface)]">
            <span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" /> Advanced options</span>
            <span className="text-[color:var(--muted-foreground)]">{showAdvanced ? "Hide" : "Show"}</span>
          </button>

          {showAdvanced ? (
            <div className="space-y-5 rounded-[28px] border border-[color:var(--border)] bg-[color:var(--surface-elevated)] p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[color:var(--foreground)]">Category</label>
                  <Input placeholder="General" {...form.register("category")} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[color:var(--foreground)]">Currency</label>
                  <Select value={values.currency} onValueChange={(value) => form.setValue("currency", value as CurrencyCode, { shouldValidate: true })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose currency" />
                    </SelectTrigger>
                    <SelectContent>
                      {currencyOptions.map((option) => <SelectItem key={option.code} value={option.code}>{option.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[color:var(--foreground)]">Paid by</label>
                  <Select value={values.paidBy || undefined} onValueChange={(value) => form.setValue("paidBy", value, { shouldValidate: true })}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose who paid" />
                    </SelectTrigger>
                    <SelectContent>
                      {availableMembers.map((member) => <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-[color:var(--foreground)]">Split method</label>
                  <SplitMethodTabs value={values.splitMethod as SplitMethod} onChange={(next) => form.setValue("splitMethod", next, { shouldValidate: true })} />
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-sm font-medium text-[color:var(--foreground)]">Split with</label>
                <ChipSelector
                  members={availableMembers}
                  selectedIds={values.participants}
                  onToggle={(memberId) => {
                    const next = values.participants.includes(memberId) ? values.participants.filter((id) => id !== memberId) : [...values.participants, memberId];
                    form.setValue("participants", next, { shouldValidate: true });
                  }}
                />
              </div>

              {values.splitMethod !== "equal" ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {values.participants.map((participantId) => (
                    <div key={participantId} className="space-y-2">
                      <label className="text-sm font-medium text-[color:var(--foreground)]">{memberMap[participantId]?.name}</label>
                      <Input type="number" step="0.01" placeholder={values.splitMethod === "percentage" ? "0" : "0.00"} value={shareInputs[participantId] ?? ""} onChange={(event) => setShareInputs((current) => ({ ...current, [participantId]: event.target.value }))} />
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="space-y-2">
                <label className="text-sm font-medium text-[color:var(--foreground)]">Notes</label>
                <Textarea placeholder="Add a note" {...form.register("notes")} />
              </div>
            </div>
          ) : null}

          <SplitPreviewPanel preview={preview} members={memberMap} currency={values.currency} />
          {formError ? <p className="text-sm text-[color:var(--danger)]">{formError}</p> : null}

          <div className="flex gap-3">
            <Button variant="secondary" type="button" className="flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" className="flex-1" disabled={!groups.length}>Save expense</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
