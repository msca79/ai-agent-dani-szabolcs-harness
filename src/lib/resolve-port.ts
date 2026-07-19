export function resolvePort(rawPort: string | undefined, fallback = 3000): number {
  if (rawPort === undefined) return fallback;
  const parsed = Number(rawPort);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`Invalid PORT env var: "${rawPort}" is not a positive integer`);
  }
  return parsed;
}
