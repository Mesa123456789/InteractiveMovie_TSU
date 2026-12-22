"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { useMovieStore } from "@/stores/useMovieStore";
import { SignOutForm } from "@/components/auth/SignOutForm";

export function Navbar() {
  const path = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (useMovieStore.getState().replay) useMovieStore.getState().clearReplay();
  }, []);
  useEffect(() => {
    const close = () => {
      if (menuRef.current) menuRef.current.open = false;
    };
    const onPointerDown = (event: PointerEvent) => {
      if (menuRef.current?.open && event.target instanceof Node && !menuRef.current.contains(event.target)) close();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  const items = [{ href: "/", text: "หน้าหลัก" }, { href: "/journey", text: "การเดินทาง" }];
  return (
    <header className="site-header">
      {path === "/" && (
        <span className="nav-title">
          {/* eslint-disable-next-line @next/next/no-img-element -- small SVG stamp from Figma */}
          <img src="/figma/stamp/wei-stamp.svg" alt="" />
          ร่วมค้นพบไปกับหมวย
        </span>
      )}
      <nav aria-label="เมนูหลัก" className="main-nav">
        {items.map(({ href, text }) => (
          <Link key={href} href={href} aria-current={href === path ? "page" : undefined} onClick={() => { if (menuRef.current) menuRef.current.open = false; }}>
            {text}{href === path && <motion.span className="nav-line" layoutId="nav-line" />}
          </Link>
        ))}
      </nav>
      <details className="profile-menu" ref={menuRef}>
        <summary className="icon-button profile-link" aria-label="บัญชีผู้เล่น" title="บัญชีผู้เล่น">
          <UserRound size={19} strokeWidth={1.65} aria-hidden="true" />
        </summary>
        <div className="account-menu-actions">
          <Link href="/research" className="action text block">การเข้าร่วมวิจัย</Link>
          <SignOutForm />
        </div>
      </details>
    </header>
  );
}
