import { Mail, MessageCircle, Phone, UserRoundPlus } from "lucide-react";
import type { ReactNode } from "react";
import { hasCard, THEMES, type Bio } from "@/lib/bio/bio";
import { cn } from "@/lib/utils";
import { BioIcon } from "./bio-icon";

/** In the editor nothing leads away from the page, so links are drawn without an address. */
function Go({ href, preview, className, style, label, children }: { href: string; preview: boolean; className: string; style?: React.CSSProperties; label?: string; children: ReactNode }) {
  if (preview) return <span className={className} style={style}>{children}</span>;
  const web = /^https?:/.test(href);
  return <a href={href} aria-label={label} className={cn(className, "transition-transform duration-150 active:scale-[0.98]")} style={style} {...(web ? { target: "_blank", rel: "noopener noreferrer nofollow ugc" } : {})}>{children}</a>;
}

/** The public page. The editor shows the very same component, so what people see while they write is what visitors get. */
export function BioView({ bio, preview = false }: { bio: Bio; preview?: boolean }) {
  const theme = THEMES[bio.theme_accent];
  const { phone, email, company } = bio.vcard_json;
  const name = bio.display_name.trim() || "Your name";
  const initials = name.split(/\s+/).slice(0, 2).map((word) => Array.from(word)[0]).join("").toUpperCase();
  const plain = bio.links_json.filter(({ highlight }) => !highlight).length;
  let seen = 0;
  return (
    <div className="mx-auto flex min-h-full w-full max-w-[480px] flex-col px-4 pt-10 pb-8 text-[#10131d]">
      <div className="flex flex-col items-center text-center">
        {bio.avatar_url?.startsWith("data:image/") ? (
          // eslint-disable-next-line @next/next/no-img-element -- it is part of the page itself, so there is nothing to optimise
          <img src={bio.avatar_url} alt="" width={112} height={112} className="size-28 rounded-[36px] object-cover shadow-[0_18px_36px_-16px_rgb(16_19_29/0.45)]" />
        ) : (
          <div aria-hidden="true" className="grid size-28 place-items-center rounded-[36px] text-[38px] font-extrabold tracking-[-0.04em] text-white" style={{ background: theme.deep }}>{initials}</div>
        )}
        <h1 className="mt-5 text-[30px] leading-[1.05] font-extrabold tracking-[-0.045em] text-balance break-words">{name}</h1>
        {company ? <p className="mt-1.5 text-[15px] font-semibold" style={{ color: theme.deep }}>{company}</p> : null}
        {bio.bio ? <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed text-pretty break-words whitespace-pre-line text-[#454c60]">{bio.bio}</p> : null}
      </div>
      {hasCard(bio) ? (
        <div className="mt-6 flex flex-wrap gap-2">
          <Go preview={preview} href={`/@${bio.username}/contact.vcf`} className="flex h-14 min-w-[160px] grow-[99] items-center justify-center gap-2.5 rounded-[20px] text-[16px] font-bold text-white [&_svg]:size-5" style={{ background: theme.deep }}><UserRoundPlus strokeWidth={2} aria-hidden="true" />Save contact</Go>
          {/* On a narrow screen these move to the second row together. */}
          {phone || email ? <div className="flex grow gap-2">{[
            phone ? { href: `https://wa.me/${phone}`, label: "Write on WhatsApp", icon: <MessageCircle strokeWidth={1.9} aria-hidden="true" /> } : null,
            phone ? { href: `tel:+${phone}`, label: "Call", icon: <Phone strokeWidth={1.9} aria-hidden="true" /> } : null,
            email ? { href: `mailto:${email}`, label: "Write an email", icon: <Mail strokeWidth={1.9} aria-hidden="true" /> } : null,
          ].map((way) => (way ? <Go key={way.label} preview={preview} href={way.href} label={way.label} className="grid h-14 min-w-14 grow place-items-center rounded-[20px] [&_svg]:size-[22px]" style={{ background: theme.soft, color: theme.deep }}>{way.icon}</Go> : null))}</div> : null}
        </div>
      ) : null}
      {bio.links_json.length > 0 ? (
        <ul className="mt-3 grid grid-cols-2 gap-2.5">
          {bio.links_json.map((link) => {
            if (link.highlight) return (
              <li key={link.id} className="col-span-2"><Go preview={preview} href={link.url} className="flex min-h-[76px] items-center gap-4 rounded-[24px] px-5 py-4 text-[18px] font-bold tracking-[-0.02em]" style={{ background: theme.soft, color: theme.deep }}><BioIcon name={link.icon} className="size-6 shrink-0" /><span className="min-w-0 break-words">{link.label || "Name of the link"}</span></Go></li>
            );
            seen += 1;
            // The last one of an odd number takes the whole row, so that no hole is left.
            const alone = seen === plain && plain % 2 === 1;
            return (
              <li key={link.id} className={alone ? "col-span-2" : undefined}><Go preview={preview} href={link.url} className={cn("flex h-full rounded-[24px] bg-white p-4 text-[15px] leading-tight font-semibold shadow-[0_1px_2px_rgb(16_19_29/0.05),0_10px_24px_-18px_rgb(16_19_29/0.4)]", alone ? "min-h-[64px] items-center gap-3.5 px-5" : "min-h-[104px] flex-col justify-between gap-4")}><span style={{ color: theme.deep }}><BioIcon name={link.icon} className="size-6" /></span><span className="min-w-0 break-words">{link.label || "Name of the link"}</span></Go></li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
