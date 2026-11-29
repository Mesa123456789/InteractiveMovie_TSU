import { redirect } from "next/navigation";
import { requirePlayer } from "@/lib/auth/player";

export default async function Page() {
  await requirePlayer();
  redirect("/");
}
