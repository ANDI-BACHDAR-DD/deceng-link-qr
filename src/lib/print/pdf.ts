import { canvasOf } from "@/lib/qr/draw";
import { drawCard, type Card } from "./card";

export type Paper = "a6" | "tent";
/** In millimetres. A tent is a sheet of A4 with the card on both halves, folded in the middle so that it stands. */
export const FACE: Record<Paper, { width: number; height: number }> = { a6: { width: 105, height: 148 }, tent: { width: 210, height: 148.5 } };

const DOTS_PER_MM = 14;

export async function cardFace(paper: Paper, card: Card, dotsPerMm = DOTS_PER_MM): Promise<HTMLCanvasElement> {
  const { width, height } = FACE[paper];
  return drawCard(Math.round(width * dotsPerMm), Math.round(height * dotsPerMm), card);
}

function upsideDown(face: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, context } = canvasOf(face.width, face.height);
  context.translate(face.width, face.height);
  context.rotate(Math.PI);
  context.drawImage(face, 0, 0);
  return canvas;
}

export async function cardPdf(paper: Paper, card: Card, title: string): Promise<Blob> {
  const [{ jsPDF }, face] = await Promise.all([import("jspdf"), cardFace(paper, card)]);
  const { width, height } = FACE[paper];
  const picture = (canvas: HTMLCanvasElement) => canvas.toDataURL("image/jpeg", 0.94);
  const document_ = new jsPDF({ unit: "mm", format: paper === "a6" ? [width, height] : "a4", orientation: "portrait", compress: true });
  document_.setProperties({ title, creator: "Deceng Link & QR" });
  if (paper === "a6") {
    document_.addImage(picture(face), "JPEG", 0, 0, width, height);
  } else {
    document_.addImage(picture(upsideDown(face)), "JPEG", 0, 0, width, height);
    document_.addImage(picture(face), "JPEG", 0, height, width, height);
    document_.setDrawColor(150);
    document_.setLineWidth(0.15);
    document_.setLineDashPattern([2, 2], 0);
    // Only at the edges, where the fold begins and ends.
    document_.line(0, height, 7, height);
    document_.line(width - 7, height, width, height);
  }
  return document_.output("blob");
}
