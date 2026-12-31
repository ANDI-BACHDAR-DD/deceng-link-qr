import { SITE } from "@/lib/site";

export function About() {
  const { author, sisters, repository } = SITE;
  const link = "font-semibold underline decoration-line-strong decoration-[1.5px] underline-offset-[5px] transition-colors hover:decoration-ink";
  const out = { target: "_blank", rel: "noopener noreferrer" } as const;
  return (
    <section id="about" aria-labelledby="about-title" className="mt-20 grid scroll-mt-24 gap-10 border-t pt-12 md:mt-28 md:grid-cols-[1.3fr_1fr] md:pt-16">
      <div>
        <p className="text-muted">Designed and built by</p>
        <h2 id="about-title" className="mt-2 max-w-[14ch] text-[34px] leading-[1.02] font-extrabold tracking-[-0.045em] sm:text-[50px]">{author.name}</h2>
      </div>
      <dl className="divide-y self-end border-y text-[15px] [&_dd]:text-right [&_div]:flex [&_div]:justify-between [&_div]:gap-6 [&_div]:py-3.5 [&_dt]:text-muted">
        <div><dt>Portfolio</dt><dd><a className={link} href={author.url} {...out}>andi-bachdar-dd.vercel.app</a></dd></div>
        <div><dt>Get in touch</dt><dd><a className={link} href={author.linkedin} {...out}>LinkedIn</a></dd></div>
        <div><dt>Source code</dt><dd><a className={link} href={repository} {...out}>GitHub</a></dd></div>
        {sisters.map((sister) => <div key={sister.name}><dt>For {sister.what}</dt><dd><a className={link} href={sister.url} {...out}>{sister.name}</a></dd></div>)}
      </dl>
    </section>
  );
}
