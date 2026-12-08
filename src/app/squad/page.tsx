import { Suspense } from "react";
import { SquadScreen } from "./SquadScreen";

export const metadata = { title: "My squad" };
export default function Page() {
  return (
    <Suspense>
      <SquadScreen />
    </Suspense>
  );
}
