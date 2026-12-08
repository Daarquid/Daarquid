import { Suspense } from "react";
import { PickScreen } from "./PickScreen";

export const metadata = { title: "Pick your squad" };

export default function Page() {
  return (
    <Suspense>
      <PickScreen />
    </Suspense>
  );
}
