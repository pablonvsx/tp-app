const DECIMAL = /^\d+([.,]\d+)?$/;

/** Parses a user-typed positive decimal, accepting a comma or a dot. Returns null otherwise. */
export function parseDecimal(input: string): number | null {
  const text = input.trim();
  if (!DECIMAL.test(text)) return null;
  return Number(text.replace(',', '.'));
}
