export type FieldErrors<TField extends string> = Partial<Record<TField, string>>;

export function hasFieldErrors<TField extends string>(
  errors: FieldErrors<TField>,
) {
  return Object.values(errors).some(Boolean);
}

export function requiredText(
  value: string,
  emptyMessage: string,
  minLength = 1,
  shortMessage?: string,
) {
  const trimmed = value.trim();
  if (!trimmed) return emptyMessage;
  if (trimmed.length < minLength) {
    return shortMessage ?? emptyMessage;
  }
  return undefined;
}
