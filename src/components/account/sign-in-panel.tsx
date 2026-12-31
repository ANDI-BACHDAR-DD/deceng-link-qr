"use client";

import type { ReactNode } from "react";
import { cloudConfigured } from "@/lib/supabase";
import { AuthForm } from "./auth-form";

/** Stands where a tool needs to know whose things it keeps. The person stays on the page, and so does what they typed. */
export function SignInPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label="Sign in" className="bento rounded-[28px] p-5 sm:p-7">
      <h2 className="text-[22px] leading-tight font-extrabold tracking-[-0.035em]">{title}</h2>
      <p className="mt-2 mb-6 text-[14.5px] leading-relaxed text-muted">{children}</p>
      {cloudConfigured ? <AuthForm /> : <p className="text-sm text-muted">This copy of the site has no accounts connected.</p>}
    </section>
  );
}
