"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/input";
import { cloud, cloudConfigured } from "@/lib/supabase";
import { useAccount } from "@/stores/account";
import { explain } from "@/lib/account-errors";
import { AuthForm } from "./auth-form";

function NewPassword({ onDone }: { onDone: () => void }) {
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password") ?? "");
    setBusy(true);
    try {
      const { error } = await (await cloud()).auth.updateUser({ password });
      if (error) setMessage(explain(error.message));
      else onDone();
    } catch {
      setMessage(explain("network"));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-4">
      <h2 className="text-xl font-semibold tracking-[-0.02em]">Choose a new password</h2>
      <Field label="New password" name="password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters" required />
      {message ? <p role="alert" className="text-sm font-medium text-rose-ink">{message}</p> : null}
      <Button type="submit" variant="primary" size="lg" disabled={busy}>Save password</Button>
    </form>
  );
}

function Profile() {
  const { email, profile, totals, syncError, rename, signOut, refresh } = useAccount();
  const [status, setStatus] = useState<string | null>(null);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await rename(String(new FormData(event.currentTarget).get("name") ?? "").trim());
      setStatus("Name saved");
    } catch (problem) {
      setStatus(problem instanceof Error ? problem.message : "The name wasn't saved.");
    }
  }
  return (
    <div>
      <p className="text-sm text-muted">Signed in as</p>
      <p className="mt-0.5 text-lg font-semibold break-all">{email}</p>
      {syncError ? (
        <div className="mt-6 rounded-2xl bg-raised-2 p-4 text-sm leading-relaxed">
          Your account couldn&apos;t be loaded. The guest tools work without it.
          <Button size="sm" className="mt-3 flex" onClick={() => void refresh()}>Try again</Button>
        </div>
      ) : (
        <>
          <form key={profile?.full_name ?? ""} onSubmit={(event) => void save(event)} className="mt-6 flex items-end gap-2">
            <div className="flex-1"><Field label="Name" name="name" defaultValue={profile?.full_name ?? ""} maxLength={120} autoComplete="name" /></div>
            <Button type="submit" size="lg">Save</Button>
          </form>
          <p role="status" className="mt-2 min-h-5 text-[13px] text-muted">{status}</p>
          <dl className="mt-4 divide-y border-y text-[15px]">
            {([
              ["Short links", (totals?.links ?? 0).toLocaleString("en-US")],
              ["Visits to them", (totals?.clicks ?? 0).toLocaleString("en-US")],
              ["Bio page", totals?.username ? <a key="bio" href={`/@${totals.username}`} className="underline decoration-line-strong underline-offset-4 hover:decoration-ink">/@{totals.username}</a> : "None yet"],
            ] satisfies [string, ReactNode][]).map(([label, value]) => <div key={label} className="flex justify-between gap-4 py-3.5"><dt className="text-muted">{label}</dt><dd className="font-mono tabular-nums">{value}</dd></div>)}
          </dl>
        </>
      )}
      <Button className="mt-6" onClick={() => void signOut()}>Sign out</Button>
    </div>
  );
}

export function AccountView() {
  const status = useAccount((state) => state.status);
  const [choosePassword, setChoosePassword] = useState(false);
  useEffect(() => setChoosePassword(new URLSearchParams(location.search).get("view") === "password"), []);

  const kept: readonly [string, string][] = [
    ["Open to guests", "QR codes, QRIS with an amount, WhatsApp messages and secret notes"],
    ["Asks for an account", "Short links and bio pages, because they stay online under your name"],
    ["Never tied to you", "Secret notes. The database has no column for who wrote one"],
  ];
  return (
    <div className="grid grid-cols-1 gap-8 pt-4 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16 lg:pt-8">
      <div>
        <h1 className="text-[36px] leading-[1.02] font-extrabold tracking-[-0.05em] sm:text-[54px]">{status === "signed-in" ? "Your account" : "You're a guest, and that's fine"}</h1>
        <p className="mt-4 max-w-[56ch] text-[15px] leading-relaxed text-muted sm:text-[17px]">One account opens Deceng Link &amp; QR, Deceng PDF and Deceng Media.</p>
        <dl className="mt-8 max-w-[600px] divide-y border-y text-[15px]">
          {kept.map(([term, detail]) => <div key={term} className="grid gap-1 py-4 sm:grid-cols-[210px_1fr] sm:gap-6"><dt className="font-semibold">{term}</dt><dd className="leading-relaxed text-muted">{detail}</dd></div>)}
        </dl>
      </div>
      <section aria-label="Account" className="bento self-start rounded-[28px] p-6 sm:p-7">
        {!cloudConfigured ? (
          <div>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">Accounts aren&apos;t connected yet</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">This site runs in guest mode. Short links and bio pages need sign-in to be switched on.</p>
          </div>
        ) : status === "loading" ? (
          <p role="status" className="py-10 text-center text-sm text-muted">Opening your account…</p>
        ) : status === "guest" ? (
          <AuthForm />
        ) : choosePassword ? (
          <NewPassword onDone={() => { setChoosePassword(false); history.replaceState(null, "", "/account"); }} />
        ) : (
          <Profile />
        )}
      </section>
    </div>
  );
}
