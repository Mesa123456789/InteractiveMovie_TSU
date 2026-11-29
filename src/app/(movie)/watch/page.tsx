import { MoviePlayer } from "@/components/player/MoviePlayer";
import { requirePlayer } from "@/lib/auth/player";

export default async function Page() {
  await requirePlayer();
  return <MoviePlayer />;
}
