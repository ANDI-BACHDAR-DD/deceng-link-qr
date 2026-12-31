import { About } from "@/components/hub/about";
import { Composer } from "@/components/hub/composer";
import { ToolBento } from "@/components/hub/tool-bento";

export default function StudioPage() {
  return (
    <div className="pt-2 lg:pt-3">
      <Composer />
      <section aria-labelledby="tools" className="mt-16 md:mt-24">
        <h2 id="tools" className="text-[30px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[42px]">Six tools in the studio</h2>
        <p className="mt-3 mb-7 max-w-[62ch] text-[15px] leading-relaxed text-muted sm:text-base">Four of them need no account. Short links and bio pages live online under your name, so they ask you to sign in.</p>
        <ToolBento />
      </section>
      <About />
    </div>
  );
}
