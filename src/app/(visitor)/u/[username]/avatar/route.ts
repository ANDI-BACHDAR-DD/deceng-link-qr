import { bioByName } from "@/lib/bio/fetch";

/** The photo with an address of its own, which chat apps need for the preview of a link. */
export async function GET(_: Request, { params }: { params: Promise<{ username: string }> }): Promise<Response> {
  const bio = await bioByName((await params).username).catch(() => null);
  const photo = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(bio?.avatar_url ?? "");
  if (!photo?.[1] || !photo[2]) return new Response("Not found", { status: 404 });
  return new Response(Uint8Array.from(Buffer.from(photo[2], "base64")), { headers: { "Content-Type": photo[1], "Cache-Control": "public, max-age=300" } });
}
