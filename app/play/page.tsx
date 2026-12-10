import { Suspense } from "react";
import { GameDetailsFromQuery } from "../components/GameDetails";

export default function PlayPage() {
  return <Suspense fallback={null}><GameDetailsFromQuery /></Suspense>;
}
