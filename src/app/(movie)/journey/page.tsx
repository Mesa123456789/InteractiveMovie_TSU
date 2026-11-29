import { Journey } from "@/features/journey/Journey";
import { requirePlayer } from "@/lib/auth/player";

export default async function Page() {
  await requirePlayer();
  return <Journey />;
}
