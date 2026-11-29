"use client";

import { useCallback, useRef, type ReactNode } from "react";
import Image from "next/image";
import { Aperture } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ease, timing } from "@/lib/motion";
import { AuthForm, type AuthMode } from "./AuthForm";
import { artwork, asset } from "@/data/asset-mapping";
import styles from "./auth.module.css";

export function AuthExperience({ mode, notice, available, token }: {
  mode: AuthMode;
  notice?: string;
  available?: boolean;
  token?: { hash: string; type: "email" | "recovery" };
}) {
  const previousMode = useRef(mode);
  const focusNewHeading = useCallback((nextMode: AuthMode, heading: HTMLHeadingElement) => {
    if (previousMode.current === nextMode) return;
    previousMode.current = nextMode;
    heading.focus();
  }, []);

  return <AuthScene>
    <AnimatePresence mode="wait">
      <AuthForm key={`${mode}:${notice ?? ""}`} mode={mode} notice={notice} available={available}
        token={token} onMount={focusNewHeading} />
    </AnimatePresence>
  </AuthScene>;
}

const image = asset(artwork.hero.assetId, "image") ?? asset(artwork.hero.fallbackId, "image");

export function AuthScene({ children }: { children: ReactNode }) {
  const reducedMotion = useReducedMotion();
  return (
    <main className={`${styles.page} page-gutter`} lang="en">
      <div className={styles.scenery} aria-hidden="true">
        {image && <Image src={image.src} alt="" fill fetchPriority="high" loading="eager" sizes="100vw" />}
      </div>
      <div className={styles.frame}>
        <motion.div className={`brand ${styles.brand}`} lang="th"
          initial={reducedMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : timing.panel, ease }}>
          <span className="brand-seal" aria-hidden="true"><Aperture size={21} strokeWidth={1.4} /></span>
          <span>ร่วมค้นพบ<span className="brand-accent">ไปกับหมวย</span></span>
        </motion.div>
        {children}
      </div>
    </main>
  );
}
