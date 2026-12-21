"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState, useActionState, useEffect, useRef, type ComponentProps } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { confirmEmail, register, requestReset, signIn, updatePassword } from "@/lib/auth/actions";
import { AuthFeedback, authItem, AuthPanel, AuthSubmit } from "./AuthPanel";
import styles from "./auth.module.css";

const views = {
  login: { heading: "ยินดีต้อนรับกลับมา", subtitle: "การเดินทางของคุณรออยู่ที่นี่", submit: "เข้าสู่ระบบ", action: signIn },
  register: { heading: "เริ่มต้นการเดินทาง", subtitle: undefined, submit: "สร้างบัญชี", action: register },
  reset: {
    heading: "Reset Password", subtitle: "Enter the email address associated with your account.",
    submit: "Send Reset Link", action: requestReset,
  },
  confirm: {
    heading: "Verify Your Email", subtitle: "Confirm your email address to continue to sign in.",
    submit: "Verify Email", action: confirmEmail,
  },
  recover: {
    heading: "Confirm Password Reset", subtitle: "Confirm that you want to set a new password.",
    submit: "Continue", action: confirmEmail,
  },
  update: {
    heading: "Choose a New Password", subtitle: "Use a new password to secure your account.",
    submit: "Update Password", action: updatePassword,
  },
};

export type AuthMode = keyof typeof views;

export function AuthField({ label, name, invalid, ...input }: ComponentProps<"input"> & {
  label: string;
  name: string;
  invalid?: boolean;
}) {
  const [visible, show] = useState(false);
  const id = `auth-${name}`;
  return <motion.div className={styles.field} variants={authItem}>
    <label htmlFor={id}>{label}</label>
    <input id={id} name={name} aria-invalid={invalid || undefined}
      aria-describedby={invalid ? "auth-feedback" : undefined} required {...input} type={visible ? "text" : input.type} />
    {input.type === "password" && <button type="button" className={styles.eye} aria-label={visible ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"} aria-controls={id} onClick={() => show(!visible)}>{visible ? <EyeOff size={20}/> : <Eye size={20}/>}</button>}
  </motion.div>;
}

export function AuthForm({ mode, onMount, notice, available = true, token }: {
  mode: AuthMode;
  onMount: (mode: AuthMode, heading: HTMLHeadingElement) => void;
  notice?: string;
  available?: boolean;
  token?: { hash: string; type: "email" | "recovery" };
}) {
  const view = views[mode];
  const [result, action, pending] = useActionState(view.action, {});
  const heading = useRef<HTMLHeadingElement>(null);
  const createPassword = mode === "register" || mode === "update";
  const emailLink = mode === "confirm" || mode === "recover";

  useEffect(() => {
    if (heading.current) onMount(mode, heading.current);
  }, [mode, onMount]);

  return <AuthPanel heading={view.heading} subtitle={view.subtitle} headingRef={heading} action={action} busy={pending}>
    <div className={styles.fields}>
      {!emailLink && mode !== "update" && <AuthField label="อีเมล" name="email" type="email"
        autoComplete={mode === "login" ? "username" : "email"} placeholder="you@example.com" maxLength={254}
        invalid={result.field === "email"} />}
      {(mode === "login" || createPassword) && <AuthField label={mode === "update" ? "New password" : "รหัสผ่าน"}
        name="password" type="password" autoComplete={createPassword ? "new-password" : "current-password"}
        minLength={createPassword ? 6 : undefined} maxLength={1024} invalid={result.field === "password"} />}
      {createPassword && <AuthField label="ยืนยันรหัสผ่าน" name="confirmPassword" type="password"
        autoComplete="new-password" minLength={6} maxLength={1024} invalid={result.field === "confirmPassword"} />}
      {token && <>
        <input type="hidden" name="token_hash" value={token.hash} />
        <input type="hidden" name="type" value={token.type} />
      </>}
    </div>

    {mode === "login" && <motion.div className={styles.options} variants={authItem}>
      <Link className={styles.link} href="/login?view=reset" scroll={false}>ลืมรหัสผ่าน?</Link>
    </motion.div>}

    <motion.div className={styles.actions} variants={authItem}>
      <AuthSubmit pending={pending} disabled={!available}>{view.submit}</AuthSubmit>
      <AuthFeedback error={result.error} message={result.success || notice} />
      <div className={styles.footer}>
        {mode === "login" && <span>ยังไม่มีบัญชี?　<Link className={styles.link} href="/login?view=register" scroll={false}>สร้างบัญชี</Link></span>}
        {mode === "register" && <p>มีบัญชีแล้ว? <Link className={styles.link} href="/login" scroll={false}>เข้าสู่ระบบ</Link></p>}
        {(mode === "reset" || mode === "confirm") && <Link className={styles.link} href="/login" scroll={false}>กลับไปเข้าสู่ระบบ</Link>}
        {(mode === "recover" || mode === "update") && <Link className={styles.link} href="/login?view=reset">Request a New Reset Link</Link>}
      </div>
    </motion.div>
  </AuthPanel>;
}
