import { Home } from "@/components/home/Home";
import { requirePlayer } from "@/lib/auth/player";

export default async function Page() {
  await requirePlayer();
  return <Home />;
}
