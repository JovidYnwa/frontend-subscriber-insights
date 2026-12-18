type ClassValue = string | number | bigint | null | undefined | boolean | ClassValue[] | Record<string, unknown> | ((...args: never[]) => unknown);

export function cn(...inputs: ClassValue[]): string {
  const out: string[] = [];
  for (const v of inputs) {
    if (!v || v === true || typeof v === "function") continue;
    if (typeof v === "string" || typeof v === "number" || typeof v === "bigint") out.push(String(v));
    else if (Array.isArray(v)) {
      const s = cn(...v);
      if (s) out.push(s);
    } else for (const [k, on] of Object.entries(v)) if (on) out.push(k);
  }
  return out.join(" ");
}
