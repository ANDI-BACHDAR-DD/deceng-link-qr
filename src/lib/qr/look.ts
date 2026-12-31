import type { Level } from "./matrix";

export type Shape = "rounded" | "dots" | "square";
/** Everything about a code that a person can choose, apart from what it says. */
export type Look = {
  shape: Shape;
  /** From the upper left corner to the lower right one. Twice the same colour is a plain code. */
  ink: readonly [string, string];
  paper: string;
  level: Level;
  /** A small square picture as a data address. */
  logo: string | null;
};

export const PALETTES: readonly { name: string; ink: readonly [string, string]; paper: string }[] = [
  { name: "Studio", ink: ["#3730a3", "#0e6f86"], paper: "#ffffff" },
  { name: "Ink", ink: ["#10131d", "#10131d"], paper: "#ffffff" },
  { name: "Leaf", ink: ["#14532d", "#047857"], paper: "#ffffff" },
  { name: "Berry", ink: ["#9d174d", "#6b21a8"], paper: "#ffffff" },
  { name: "Sea", ink: ["#1e3a8a", "#0369a1"], paper: "#eff6ff" },
  { name: "Coffee", ink: ["#4a2412", "#7c3a16"], paper: "#fff8ee" },
];
export const DEFAULT_LOOK: Look = { shape: "rounded", ink: ["#3730a3", "#0e6f86"], paper: "#ffffff", level: "M", logo: null };
/** For payments: as plain as a code can be. */
export const PLAIN_LOOK: Look = { shape: "square", ink: ["#000000", "#000000"], paper: "#ffffff", level: "M", logo: null };

/** A logo covers part of the code, so the code has to carry enough spare data to fill the gap. */
export const levelFor = ({ level, logo }: Pick<Look, "level" | "logo">): Level => (logo && (level === "L" || level === "M") ? "H" : level);

/** The side of the opening for a logo, in modules. Odd, like the code itself, so that it sits exactly in the middle. */
export const holeFor = (size: number, logo: string | null): number => (logo ? Math.floor((size * 0.22) / 2) * 2 + 1 : 0);

export const isHex = (value: string): boolean => /^#[0-9a-f]{6}$/i.test(value);

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
    const part = parseInt(hex.slice(at, at + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast. Below 1 the dots are lighter than the paper. */
export const contrast = (ink: string, paper: string): number => (luminance(paper) + 0.05) / (luminance(ink) + 0.05);

/** What is wrong with the colours, before any scanner has a look. */
export function colourProblem({ ink, paper }: Pick<Look, "ink" | "paper">): string | null {
  const weakest = Math.min(contrast(ink[0], paper), contrast(ink[1], paper));
  if (weakest < 1) return "Light dots on a dark background: many scanners refuse that. Swap the two.";
  if (weakest < 3.5) return "The dots are too close to the background. Choose a darker colour for them.";
  return null;
}

/** Reads a look that was kept on this device, and drops anything that doesn't belong there. */
export function parseLook(text: string | null): Look {
  try {
    const kept = JSON.parse(text ?? "") as Partial<Record<keyof Look, unknown>>;
    const ink = Array.isArray(kept.ink) ? kept.ink : [];
    return {
      shape: kept.shape === "dots" || kept.shape === "square" ? kept.shape : "rounded",
      ink: typeof ink[0] === "string" && typeof ink[1] === "string" && isHex(ink[0]) && isHex(ink[1]) ? [ink[0], ink[1]] : DEFAULT_LOOK.ink,
      paper: typeof kept.paper === "string" && isHex(kept.paper) ? kept.paper : DEFAULT_LOOK.paper,
      level: kept.level === "L" || kept.level === "Q" || kept.level === "H" ? kept.level : "M",
      logo: typeof kept.logo === "string" && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(kept.logo) ? kept.logo : null,
    };
  } catch {
    return DEFAULT_LOOK;
  }
}
