import { Leaderboard } from "@/components/Leaderboard";
import { listTokens } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function Home() {
  return <Leaderboard initialTokens={listTokens("All")} />;
}
