"use client";

import { motion, useIsPresent } from "motion/react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { FormEventHandler, ReactNode, Ref } from "react";
import { Action } from "@/components/ui/Action";
import { ease, timing } from "@/lib/motion";
import { Dots } from "@/components/ui/Loading";
import { authCopy } from "./auth-copy";
import styles from "./auth.module.css";

export const authItem = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: timing.panel, ease } },
};

export function AuthPanel({ heading, subtitle, headingRef, action, onSubmit, busy, children }: {
  heading: string;
  subtitle?: string;
  headingRef?: Ref<HTMLHeadingElement>;
  action: (data: FormData) => void;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  busy: boolean;
  children: ReactNode;
}) {
  const isPresent = useIsPresent();
  const reducedMotion = useReducedMotion();
  return (
    <motion.form className={styles.form} aria-labelledby="auth-heading" aria-busy={busy} inert={!isPresent}
      action={action} onSubmit={onSubmit} initial={reducedMotion ? false : "hidden"} animate="visible" exit="exit"
      variants={{
        hidden: {},
        visible: { transition: { delayChildren: reducedMotion ? 0 : 0.06, staggerChildren: reducedMotion ? 0 : 0.045 } },
        exit: { opacity: 0, y: reducedMotion ? 0 : -5, transition: { duration: reducedMotion ? 0 : timing.feedback, ease } },
      }}>
      <motion.header className={styles.heading} variants={authItem}>
        <h1 id="auth-heading" ref={headingRef} tabIndex={-1}>{heading}</h1>
        {subtitle && <p>{subtitle}</p>}
      </motion.header>
      {children}
    </motion.form>
  );
}

export function AuthSubmit({ children, pending, disabled }: { children: ReactNode; pending: boolean; disabled?: boolean }) {
  const reducedMotion = useReducedMotion();
  return <Action variant="primary" type="submit" className={styles.submit} disabled={disabled || pending} aria-busy={pending || undefined}
    whileHover={undefined} whileTap={reducedMotion ? undefined : { scale: 0.985 }}>
    <span className="action-label">{children as ReactNode}</span>
    {pending && <span className="action-pending"><Dots /><span className="sr-only">กำลังดำเนินการ…</span></span>}
  </Action>;
}

export function AuthFeedback({ error, message }: { error?: string; message?: string }) {
  return <div id="auth-feedback" className={styles.feedback}>
    <p role="alert">{error && <span key={error}>{authCopy(error)}</span>}</p>
    <p role="status">{message && <span key={message}>{authCopy(message)}</span>}</p>
  </div>;
}
