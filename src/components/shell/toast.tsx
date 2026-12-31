"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { SPRING } from "@/lib/utils";
import { useUi } from "@/stores/ui";

export function Toast() {
  const toast = useUi((state) => state.toast);
  const hush = useUi((state) => state.hush);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hush, 2600);
    return () => clearTimeout(timer);
  }, [toast, hush]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 bottom-[calc(100px+env(safe-area-inset-bottom))] z-[60] flex justify-center lg:bottom-8">
      <AnimatePresence mode="popLayout">
        {toast ? <motion.p key={toast.id} initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6 }} transition={SPRING} className="max-w-[480px] rounded-full bg-ink px-5 py-3 text-sm font-semibold text-canvas shadow-float">{toast.text}</motion.p> : null}
      </AnimatePresence>
    </div>
  );
}
