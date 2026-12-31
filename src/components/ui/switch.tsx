"use client";

import { Switch } from "radix-ui";
import { useId } from "react";

export function SwitchField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <label htmlFor={id} className="text-[14.5px] font-medium">{label}</label>
      <Switch.Root id={id} checked={checked} onCheckedChange={onChange} className="relative h-7 w-12 shrink-0 rounded-full bg-line-strong transition-colors data-[state=checked]:bg-indigo">
        <Switch.Thumb className="block size-[22px] translate-x-[3px] rounded-full bg-white shadow-[0_1px_4px_rgb(0_0_0/0.4)] transition-transform duration-200 data-[state=checked]:translate-x-[23px]" />
      </Switch.Root>
    </div>
  );
}
