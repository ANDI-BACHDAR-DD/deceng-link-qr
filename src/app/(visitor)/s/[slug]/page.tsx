import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { deviceOf, isSlug, siteOf } from "@/lib/links/links";
import { call } from "@/lib/rpc";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Short link", robots: { index: false } };

/** Looks the link up, counts the visit and sends the visitor on. Nothing is stored in the visitor's browser. */
export default async function ShortLinkPage({ params }: { params: Promise<{ slug: string }> }) {
  const slug = (await params).slug.toLowerCase();
  if (!isSlug(slug)) notFound();
  const visitor = await headers();
  // A browser that loads pages in advance hasn't visited them yet.
  const early = /prefetch|prerender/.test(`${visitor.get("sec-purpose")} ${visitor.get("purpose")}`);
  let destination: string | null;
  try {
    destination = await call("deceng_link_resolve", {
      link_slug: slug,
      device: early ? "bot" : deviceOf(visitor.get("user-agent"), visitor.get("sec-ch-ua-mobile")),
      referrer_host: siteOf(visitor.get("referer"), visitor.get("host")),
      country_code: visitor.get("x-vercel-ip-country"),
    });
  } catch {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <h1 className="text-[34px] leading-[1.05] font-extrabold tracking-[-0.045em]">One moment, please</h1>
          <p className="mx-auto mt-4 max-w-[42ch] leading-relaxed text-muted">The link can&apos;t be looked up right now. Try it again in a minute.</p>
          <a href={`/s/${slug}`} className="mt-7 inline-flex h-12 items-center rounded-[14px] bg-indigo-deep px-5 font-semibold text-white">Try again</a>
        </div>
      </main>
    );
  }
  if (!destination) notFound();
  redirect(destination);
}
