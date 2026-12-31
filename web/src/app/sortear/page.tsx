import type { Metadata } from "next";
import { AccessFrame } from "@/features/access/access-frame";
import { DrawCreation } from "@/features/draws/draw-creation";
export const metadata: Metadata = {
  title: "Sortear times | Futeio",
  robots: { index: false, follow: false },
};
export default function DrawCreationPage() {
  return (
    <AccessFrame wide>
      <DrawCreation />
    </AccessFrame>
  );
}
