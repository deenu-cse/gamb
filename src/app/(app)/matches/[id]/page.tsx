import { MatchView } from "@/components/match/match-view";

export default async function MatchPage({ params }: PageProps<"/matches/[id]">) {
  const { id } = await params;
  return <MatchView id={id} />;
}
