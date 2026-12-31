"use client";

import { Copy, QrCode, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { Panel } from "@/components/ui/panel";
import { Segmented } from "@/components/ui/segmented";
import { SwitchField } from "@/components/ui/switch";
import type { ShortLink, Stats } from "@/lib/database.types";
import { destinationOf } from "@/lib/links/links";
import { cloud } from "@/lib/supabase";
import { useDraft } from "@/stores/draft";
import { useLinks } from "@/stores/links";
import { useUi } from "@/stores/ui";
import { Shares, VisitsChart } from "./visits-chart";

type Period = "7" | "30" | "90";
const DEVICES: Record<string, string> = { mobile: "Phone", desktop: "Computer", tablet: "Tablet", unknown: "Unknown" };

function countryName(code: string | null): string {
  if (!code) return "Unknown";
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

function Numbers({ link }: { link: ShortLink }) {
  const [period, setPeriod] = useState<Period>("30");
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    setFailed(false);
    const load = async () => {
      const db = await cloud();
      const { data, error } = await db.rpc("deceng_link_stats", { link: link.id, days: Number(period) as 7 | 30 | 90, zone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      if (error) throw error;
      if (current) setStats(data);
    };
    load().catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [link.id, period]);
  return (
    <div>
      <Segmented<Period> label="Visits in the last" value={period} onChange={setPeriod} options={[{ value: "7", label: "7 days" }, { value: "30", label: "30 days" }, { value: "90", label: "90 days" }]} />
      {failed ? <p role="alert" className="mt-5 text-sm font-medium text-rose-ink">The numbers couldn&apos;t be loaded. Check your connection.</p> : !stats ? <div className="h-[260px]" /> : (
        <div className="mt-5 space-y-7">
          <p className="text-[52px] leading-none font-extrabold tracking-[-0.05em]">{stats.total.toLocaleString("en-US")}</p>
          <VisitsChart days={stats.days} />
          {stats.total > 0 ? (
            <>
              <Shares title="Came from" total={stats.total} rows={stats.referrers.map(({ name, visits }) => ({ name: name ?? "Direct, an app or a QR code", visits }))} />
              <Shares title="Device" total={stats.total} rows={stats.devices.map(({ name, visits }) => ({ name: DEVICES[name ?? "unknown"] ?? "Unknown", visits }))} />
              <Shares title="Country" total={stats.total} rows={stats.countries.map(({ name, visits }) => ({ name: countryName(name), visits }))} />
            </>
          ) : <p className="text-sm leading-relaxed text-muted">Nobody came in this time. Previews that chat apps draw by themselves aren&apos;t counted.</p>}
        </div>
      )}
    </div>
  );
}

function Edit({ link, onGone }: { link: ShortLink; onGone: () => void }) {
  const { update, remove } = useLinks();
  const say = useUi((state) => state.say);
  const [address, setAddress] = useState(link.destination_url);
  const [title, setTitle] = useState(link.title ?? "");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const destination = destinationOf(address);
  const changed = destination !== link.destination_url || title.trim() !== (link.title ?? "");
  async function run(work: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await work();
      say(done);
    } catch (problem) {
      say(problem instanceof Error ? problem.message : "That didn't work. Try again");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="space-y-4">
      <SwitchField label={link.is_active ? "Link is on" : "Link is paused"} checked={link.is_active} onChange={(is_active) => void run(() => update(link.id, { is_active }), is_active ? "Link is on" : "Link paused")} />
      <Field label="Leads to" inputMode="url" autoComplete="off" spellCheck={false} value={address} onChange={(event) => setAddress(event.target.value)} />
      {!destination && address.trim() ? <p className="text-sm font-medium text-rose-ink">This isn&apos;t a web address.</p> : null}
      <Field label="Note for yourself" maxLength={120} autoComplete="off" value={title} onChange={(event) => setTitle(event.target.value)} />
      <Button size="lg" className="w-full" disabled={!changed || !destination || busy} onClick={() => destination && void run(() => update(link.id, { destination_url: destination, title: title.trim() || null }), "Changes saved")}>Save changes</Button>
      <div className="border-t pt-4">
        {sure ? (
          <div className="rounded-2xl bg-rose/12 p-4">
            <p className="text-sm leading-relaxed font-medium">Printed codes and posts with this link stop working, and its numbers are deleted. This can&apos;t be undone.</p>
            <div className="mt-3 flex gap-2"><Button variant="rose" disabled={busy} onClick={() => void run(async () => { await remove(link.id); onGone(); }, "Link deleted")}>Delete for good</Button><Button onClick={() => setSure(false)}>Keep it</Button></div>
          </div>
        ) : <Button variant="ghost" onClick={() => setSure(true)}><Trash2 strokeWidth={1.75} />Delete link</Button>}
      </div>
    </div>
  );
}

export function LinkPanel({ link, open, onClose }: { link: ShortLink | null; open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<"numbers" | "edit">("numbers");
  const router = useRouter();
  const say = useUi((state) => state.say);
  if (!link) return null;
  const address = `${location.origin}/s/${link.slug}`;
  return (
    <Panel open={open} onOpenChange={(next) => !next && onClose()} title={`/s/${link.slug}`} description={link.title ?? undefined} className="md:w-[460px]">
      <div className="mb-5 grid grid-cols-2 gap-2">
        <Button onClick={() => void navigator.clipboard.writeText(address).then(() => say("Link copied"), () => say("Copy it from the address bar"))}><Copy strokeWidth={2} />Copy link</Button>
        <Button onClick={() => { useDraft.getState().set(address); router.push("/tools/qr-studio"); }}><QrCode strokeWidth={2} />Make a QR</Button>
      </div>
      <Segmented label="Show" value={tab} onChange={setTab} options={[{ value: "numbers", label: "Visits" }, { value: "edit", label: "Settings" }]} />
      <div className="mt-6" data-hue="cyan">{tab === "numbers" ? <Numbers key={link.id} link={link} /> : <Edit key={`${link.id}${link.destination_url}${link.title}`} link={link} onGone={onClose} />}</div>
    </Panel>
  );
}
