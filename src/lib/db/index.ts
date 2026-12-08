import "server-only";
import { supabaseEnabled } from "../env";
import { memoryStore } from "./memory";
import { supabaseStore } from "./supabase";
import type { Store } from "./types";

let store: Store | null = null;
export function db(): Store {
  return (store ??= supabaseEnabled() ? supabaseStore() : memoryStore());
}
export type * from "./types";
