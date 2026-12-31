import { contactFile, hasCard } from "@/lib/bio/bio";
import { bioByName } from "@/lib/bio/fetch";

/** A real file from a real address. Browsers inside Instagram and TikTok refuse files that a page makes by itself. */
export async function GET(request: Request, { params }: { params: Promise<{ username: string }> }): Promise<Response> {
  const bio = await bioByName((await params).username).catch(() => null);
  if (!bio || !hasCard(bio)) return new Response("Not found", { status: 404 });
  return new Response(contactFile(bio, `${new URL(request.url).origin}/@${bio.username}`), {
    headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": `inline; filename="${bio.username}.vcf"`, "Cache-Control": "no-store" },
  });
}
