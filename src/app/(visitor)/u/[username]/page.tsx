import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BioView } from "@/components/bio/bio-view";
import { THEMES } from "@/lib/bio/bio";
import { bioByName } from "@/lib/bio/fetch";
import { SITE } from "@/lib/site";

type Props = { params: Promise<{ username: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const bio = await bioByName((await params).username).catch(() => null);
  if (!bio) return { title: "Not found", robots: { index: false } };
  const description = bio.bio ?? `Links and contact of ${bio.display_name}`;
  const path = `/@${bio.username}`;
  const images = bio.avatar_url?.startsWith("data:image/") ? [{ url: `${path}/avatar`, width: 320, height: 320 }] : [];
  return { title: { absolute: bio.display_name }, description, alternates: { canonical: path }, openGraph: { type: "profile", title: bio.display_name, description, url: path, siteName: SITE.name, images }, twitter: { card: "summary" } };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const bio = await bioByName((await params).username).catch(() => null);
  return { themeColor: bio ? THEMES[bio.theme_accent].page : "#080a0f", width: "device-width", initialScale: 1, viewportFit: "cover" };
}

export default async function BioPage({ params }: Props) {
  const bio = await bioByName((await params).username);
  if (!bio) notFound();
  return (
    // One look for everybody: the page belongs to its owner, and not to the settings of the visitor.
    <main data-theme="light" className="flex min-h-dvh flex-col pb-[env(safe-area-inset-bottom)]" style={{ background: THEMES[bio.theme_accent].page }}>
      <div className="flex-1"><BioView bio={bio} /></div>
      <p className="pb-6 text-center text-[13px] text-[#5a6176]"><Link href="/tools/biolink" prefetch={false} className="font-semibold underline decoration-[#10131d]/20 underline-offset-4 hover:text-[#10131d]">Make a page like this</Link></p>
    </main>
  );
}
