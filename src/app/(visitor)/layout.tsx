import type { ReactNode } from "react";

/** Pages that people open from a link. They came for one thing, so there is no menu around it. */
export default function VisitorLayout({ children }: { children: ReactNode }) {
  return children;
}
