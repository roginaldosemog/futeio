import type { Metadata } from "next";
import { AccessFrame } from "@/features/access/access-frame";
import { Roster } from "@/features/players/roster";

export const metadata: Metadata = {
  title: "Jogadores | Futeio",
  robots: { index: false, follow: false },
};
export default function RosterPage() {
  return (
    <AccessFrame wide>
      <Roster />
    </AccessFrame>
  );
}
