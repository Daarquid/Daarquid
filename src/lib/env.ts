import "server-only";

/** All server-side configuration in one place. Missing keys switch features to mock mode. */
export const env = {
  cgPlan: (process.env.CG_PLAN ?? "demo") as "demo" | "analyst" | "pro" | "public",
  cgKey: process.env.COINGECKO_API_KEY ?? "",
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  /** USE_MOCK_DB=1 forces the in-memory store (also used automatically when Supabase keys are missing). */
  mockDb: process.env.USE_MOCK_DB === "1",
  sessionSecret: process.env.SESSION_SECRET ?? "dev-only-insecure-session-secret-change-me",
  cronSecret: process.env.CRON_SECRET ?? "",
  rpcUrl: process.env.SOLANA_RPC_URL ?? "https://api.mainnet-beta.solana.com",
  jupiterKey: process.env.JUPITER_API_KEY ?? "",
  jupiterReferralAccount: process.env.JUPITER_REFERRAL_ACCOUNT ?? "",
  jupiterReferralFeeBps: Number(process.env.JUPITER_REFERRAL_FEE_BPS ?? 50),
  treasuryAddress: process.env.NEXT_PUBLIC_TREASURY_ADDRESS ?? "",
};

export const supabaseEnabled = () => !env.mockDb && !!env.supabaseUrl && !!env.supabaseServiceKey;
