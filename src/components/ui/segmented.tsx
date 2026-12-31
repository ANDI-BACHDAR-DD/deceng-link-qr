"use client";

import { motion } from "framer-motion";
import { RadioGroup } from "radix-ui";
import { useId, type ReactNode } from "react";
import { cn, SPRING } from "@/lib/utils";

/** One choice out of a few, all of them in view. */
export function Segmented<T extends string>({ label, value, onChange, options, hint }: { label: string; value: T; onChange: (value: T) => void; options: readonly { value: T; label: ReactNode; name?: string; disabled?: boolean }[]; hint?: string }) {
  const id = useId();
  return (
    <div>
      <p id={id} className="mb-2 text-[13px] font-medium text-muted">{label}</p>
      <RadioGroup.Root aria-labelledby={id} value={value} onValueChange={(next) => onChange(next as T)} className="grid auto-cols-fr grid-flow-col gap-1 rounded-[14px] bg-well p-1">
        {options.map((option) => (
          <RadioGroup.Item key={option.value} value={option.value} disabled={option.disabled} aria-label={option.name} className={cn("relative h-10 rounded-[10px] px-1 text-[13.5px] font-semibold transition-colors disabled:opacity-35", value === option.value ? "text-ink" : "text-muted hover:text-ink")}>
            {value === option.value ? <motion.span layoutId={`${id}-thumb`} transition={SPRING} className="absolute inset-0 rounded-[10px] bg-raised-2 ring-1 ring-line-strong" /> : null}
            <span className="relative flex items-center justify-center gap-2 truncate">{option.label}</span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      {hint ? <p className="mt-2 text-[13px] leading-snug text-faint">{hint}</p> : null}
    </div>
  );
}
