import Link from "next/link";
import { AppShell } from "@/components/shell/app-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <AppShell>
      <div className="grid min-h-[60dvh] place-items-center text-center"><div>
        <h1 className="text-[34px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[46px]">This link leads nowhere</h1>
        <p className="mx-auto mt-4 max-w-[46ch] leading-relaxed text-muted">The address may have a typo, or its owner took it down. Ask whoever sent it to you, or make a link of your own.</p>
        <Button asChild variant="primary" size="lg" className="mt-7"><Link href="/">Go to the studio</Link></Button>
      </div></div>
    </AppShell>
  );
}
