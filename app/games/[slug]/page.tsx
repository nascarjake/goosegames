import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { arcadeGames, gamePageHref } from "../../data/arcade";
import { GameDetails } from "../../components/GameDetails";

export function generateStaticParams() { return arcadeGames.map(game => ({ slug: game.id })); }
export const dynamicParams = false;
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const game = arcadeGames.find(game => game.id === slug);
  if (!game) return { title: "Game not found" };
  return { title: game.title, description: game.description, alternates: { canonical: gamePageHref(game.id) } };
}

export default async function GamePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!arcadeGames.some(game => game.id === slug)) notFound();
  return <GameDetails gameId={slug} />;
}
