"use client";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { AuthProvider } from "./AuthProvider";

const endpoint = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || "https://api.mainnet-beta.solana.com";

/** Phantom (and any Wallet Standard wallet) is detected automatically — no adapter list, no popups. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={[]} autoConnect>
        <AuthProvider>{children}</AuthProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
