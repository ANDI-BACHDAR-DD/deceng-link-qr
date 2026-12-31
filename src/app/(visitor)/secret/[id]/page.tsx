import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SecretViewer } from "@/components/tool/secret/secret-viewer";
import { isNoteId } from "@/lib/secret/crypto";

// The same words for every note, so that the preview in a chat says nothing about it.
export const metadata: Metadata = { title: "A secret for you", description: "Somebody sent you a note that can be opened once.", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function SecretPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isNoteId(id)) notFound();
  return <SecretViewer id={id} />;
}
