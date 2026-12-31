"use client";

import { motion, MotionConfig } from "framer-motion";
import { House, LayoutGrid, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { SITE } from "@/lib/site";
import { TOOLS } from "@/lib/tools";
import { cn, SPRING } from "@/lib/utils";
import { useAccount } from "@/stores/account";
import { useUi } from "@/stores/ui";
import { CommandMenu } from "./command-menu";
import { InstallButton } from "./install";
import { Runtime } from "./runtime";
import { ThemeToggle } from "./theme-toggle";
import { Toast } from "./toast";

const TABS = [{ href: "/", label: "Studio" }, ...TOOLS.map((tool) => ({ href: `/tools/${tool.slug}`, label: tool.short }))];

/** The six tools are always in sight. A lit pill slides to the one that is open. */
function Tabs({ path }: { path: string }) {
  return (
    <nav aria-label="Tools" className="hidden rounded-full border bg-well p-1 lg:flex">
      {TABS.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={cn("relative rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors", path === href ? "text-ink" : "text-muted hover:text-ink")}>
          {path === href ? <motion.span layoutId="tab" transition={SPRING} className="absolute inset-0 rounded-full bg-raised-2 ring-1 ring-line-strong" /> : null}
          <span className="relative">{label}</span>
        </Link>
      ))}
    </nav>
  );
}

function AccountPill() {
  const status = useAccount((state) => state.status);
  const name = useAccount((state) => state.profile?.full_name || state.email);
  return (
    <Link href="/account" className="flex h-10 items-center gap-2 rounded-full border bg-well px-3.5 text-[13.5px] font-semibold transition-colors hover:border-line-strong hover:bg-raised-2" aria-label={status === "signed-in" ? `Account of ${name ?? "you"}` : "Guest. Sign in"}>
      <UserRound className="size-4 text-muted" strokeWidth={2} aria-hidden="true" />
      <span className="max-w-[12ch] truncate">{status === "signed-in" ? (name ?? "Account").split(/[\s@]/)[0] : "Guest"}</span>
    </Link>
  );
}

function Header({ path }: { path: string }) {
  const openCommand = useUi((state) => state.setCommandOpen);
  return (
    <header className="sticky top-0 z-30 h-16 lg:h-[76px]">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -bottom-3 -z-10 bg-canvas/75 backdrop-blur-xl" style={{ maskImage: "linear-gradient(#000 62%, transparent)" }} />
      <div className="mx-auto grid h-full max-w-[1320px] grid-cols-[1fr_auto] items-center gap-4 px-4 sm:px-6 lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" className="flex items-center gap-2.5 justify-self-start rounded-lg text-[17px] font-extrabold tracking-[-0.035em] whitespace-nowrap"><Logo className="size-8" />{SITE.name}</Link>
        <Tabs path={path} />
        <div className="flex items-center gap-1.5 justify-self-end">
          <InstallButton className="hidden rounded-full xl:inline-flex" />
          <button type="button" onClick={() => openCommand(true)} aria-label="Find a tool" title="Find a tool (Ctrl K)" className="hidden size-10 place-items-center rounded-full text-muted transition-colors hover:bg-raised-2 hover:text-ink lg:grid"><Search className="size-[18px]" strokeWidth={1.75} /></button>
          <ThemeToggle className="rounded-full" />
          <span className="hidden sm:block"><AccountPill /></span>
        </div>
      </div>
    </header>
  );
}

/** For one hand: the three places within reach of a thumb. */
function Dock({ path }: { path: string }) {
  const openCommand = useUi((state) => state.setCommandOpen);
  const signedIn = useAccount((state) => state.status === "signed-in");
  const item = "relative flex h-14 flex-1 flex-col items-center justify-center gap-1 rounded-[20px] text-[11.5px] font-semibold text-muted transition-colors aria-[current=page]:text-ink [&_svg]:relative [&_svg]:size-[21px]";
  const lit = <motion.span layoutId="dock" transition={SPRING} className="absolute inset-0 rounded-[20px] bg-raised-2" />;
  const inTool = path.startsWith("/tools/");
  return (
    <nav aria-label="Main" className="bento bento-thick fixed inset-x-4 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[400px] gap-1 rounded-[26px] p-1.5 lg:hidden">
      <Link href="/" className={item} aria-current={path === "/" ? "page" : undefined}>{path === "/" ? lit : null}<House strokeWidth={1.75} /><span className="relative">Studio</span></Link>
      <button type="button" className={item} onClick={() => openCommand(true)} aria-current={inTool ? "page" : undefined}>{inTool ? lit : null}<LayoutGrid strokeWidth={1.75} /><span className="relative">Tools</span></button>
      <Link href="/account" className={item} aria-current={path === "/account" ? "page" : undefined}>{path === "/account" ? lit : null}<UserRound strokeWidth={1.75} /><span className="relative">{signedIn ? "Account" : "Guest"}</span></Link>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <MotionConfig reducedMotion="user">
      <Runtime />
      <a href="#content" className="sr-only z-[70] rounded-xl bg-ink px-4 py-2 text-canvas focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <div aria-hidden="true" className="mesh pointer-events-none absolute inset-x-0 top-0 h-[900px]" />
      <div className="relative flex min-h-dvh flex-col overflow-x-clip">
        <Header path={path} />
        <main id="content" className="mx-auto w-full max-w-[1320px] flex-1 px-4 pb-[calc(120px+env(safe-area-inset-bottom))] sm:px-6 lg:pb-16">{children}</main>
      </div>
      <Dock path={path} />
      <CommandMenu />
      <Toast />
    </MotionConfig>
  );
}
