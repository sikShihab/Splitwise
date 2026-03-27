export function isMissingSupabaseTableError(message?: string | null) {
  const normalized = message?.toLowerCase() ?? "";
  return normalized.includes("schema cache")
    || normalized.includes("could not find the table")
    || normalized.includes("relation \"public.")
    || normalized.includes("does not exist");
}
