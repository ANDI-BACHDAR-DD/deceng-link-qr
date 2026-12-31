"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap font-semibold transition-[background-color,border-color,color,scale,opacity] duration-150 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-indigo-deep text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.22),0_10px_28px_-12px_rgb(99_102_241/0.8)] hover:bg-indigo-deeper",
        // Dark on emerald: white would be hard to read on it.
        emerald: "bg-emerald text-[#03150e] shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_10px_28px_-14px_rgb(16_185_129/0.9)] hover:bg-[#1cc991]",
        rose: "bg-[#be123c] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2),0_10px_28px_-12px_rgb(244_63_94/0.8)] hover:bg-[#9f1239]",
        secondary: "border border-line-strong bg-track text-ink hover:bg-raised-2",
        ghost: "text-muted hover:bg-raised-2 hover:text-ink",
        ink: "bg-ink text-canvas hover:opacity-90",
        // On the white sheet that holds a code, whatever the theme.
        paper: "bg-[#eef0f6] text-[#10131d] hover:bg-[#e0e4ee]",
        "paper-ink": "bg-[#10131d] text-white hover:bg-[#262b3b]",
      },
      size: {
        sm: "h-9 rounded-[10px] px-3 text-[13px] [&_svg]:size-4",
        md: "h-11 rounded-xl px-4 text-sm [&_svg]:size-[18px]",
        lg: "h-12 rounded-[14px] px-5 text-[15px] [&_svg]:size-5",
        icon: "size-10 rounded-xl [&_svg]:size-[18px]",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export function Button({ className, variant, size, asChild = false, type, ...props }: ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button";
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...(asChild ? {} : { type: type ?? "button" })} {...props} />;
}
