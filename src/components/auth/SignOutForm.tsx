"use client";

import { useActionState } from "react";
import { signOut } from "@/lib/auth/actions";

export function SignOutForm() {
  const [result, action, pending] = useActionState(signOut, {});
  return <form action={action} className="sign-out-form" lang="th">
    <button className="action text" disabled={pending}>{pending ? "กำลังออกจากระบบ…" : "ออกจากระบบ"}</button>
    <p role="status">{result.error}</p>
  </form>;
}
