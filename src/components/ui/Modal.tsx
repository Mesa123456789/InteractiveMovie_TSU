"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { duration, ease, timing } from "@/lib/motion";

export function Modal({ label, close, children, className = "" }: { label: string; close: () => void; children: ReactNode; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // The window leaves before the page takes over again: `close` runs once the exit has finished.
  const [open, setOpen] = useState(true);
  const dismiss = () => setOpen(false);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return <dialog ref={dialog} aria-label={label} className={"modal " + className} onCancel={(event) => { event.preventDefault(); dismiss(); }}
    onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}>
    <AnimatePresence onExitComplete={close}>{open && <motion.div className="modal-inner" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10, transition: { duration: duration.exit, ease } }} transition={{ duration: timing.panel, ease }}>
      {children}
      <button type="button" className="icon-button modal-close" aria-label="ปิดหน้าต่าง" onClick={dismiss}><X /></button>
    </motion.div>}</AnimatePresence>
  </dialog>;
}
