import { cn } from "@/lib/utils";

/** The message as it will look in the chat, with what WhatsApp makes of *stars*, _lines_ and ~waves~. */
export function Bubble({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~|\{\{[^{}]+\}\})/g);
  return (
    <p className={cn("w-fit max-w-full rounded-2xl rounded-tr-md bg-emerald/18 px-4 py-3 text-[14.5px] leading-relaxed break-words whitespace-pre-wrap", className)}>
      {parts.map((part, index) => {
        const inner = part.slice(1, -1);
        if (/^\*.+\*$/.test(part)) return <strong key={index}>{inner}</strong>;
        if (/^_.+_$/.test(part)) return <em key={index}>{inner}</em>;
        if (/^~.+~$/.test(part)) return <s key={index}>{inner}</s>;
        if (part.startsWith("{{")) return <mark key={index} className="rounded-md bg-rose/20 px-1 font-mono text-[0.9em] text-rose-ink">{part}</mark>;
        return part;
      })}
    </p>
  );
}
