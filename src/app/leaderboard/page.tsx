import { Suspense } from "react";
import { LeaderboardScreen } from "./LeaderboardScreen";

export const metadata = { title: "Leaderboard" };
export default function Page() {
  return (
    <Suspense>
      <LeaderboardScreen />
    </Suspense>
  );
}
