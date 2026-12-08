/**
 * Token-2022 scaledUiAmount: UI amount = raw / 10^decimals × multiplier.
 * The multiplier is read live from the mint; it can switch to `newMultiplier`
 * at `newMultiplierEffectiveTimestamp` (e.g. OpenAI ×1.486 after its split).
 */
export type ScaledConfig = { multiplier: string; newMultiplier: string; newMultiplierEffectiveTimestamp: number };

export function effectiveMultiplier(cfg: ScaledConfig | null | undefined, nowSec = Math.floor(Date.now() / 1000)): number {
  if (!cfg) return 1;
  const m = Number(cfg.multiplier);
  const n = Number(cfg.newMultiplier);
  const ts = Number(cfg.newMultiplierEffectiveTimestamp);
  const v = ts > 0 && nowSec >= ts ? n : m;
  return Number.isFinite(v) && v > 0 ? v : 1;
}

export function rawToUi(raw: bigint | string | number, decimals: number, multiplier: number): number {
  return (Number(raw) / 10 ** decimals) * multiplier;
}

export function uiToRaw(ui: number, decimals: number, multiplier: number): bigint {
  return BigInt(Math.floor((ui / multiplier) * 10 ** decimals));
}
