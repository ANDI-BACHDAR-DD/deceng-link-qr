# Deceng Link & QR

QR codes, QRIS with the amount filled in, WhatsApp messages from a spreadsheet, short links, bio pages and notes that destroy themselves, in one app. Sister app of [Deceng PDF](https://deceng-pdf.vercel.app) and [Deceng Media](https://deceng-media.vercel.app).

> **Status: phase 1 of 4.** The studio turns links, phone numbers, Wi-Fi logins, places and text into QR codes that never expire. Accounts, the database and the installable app are in place. The six tools arrive in phases 2 to 4, and their pages say so.

| Tool | What it does | Account | Phase |
|---|---|---|---|
| QR studio | Codes with your colours and logo, PNG, SVG and printable table cards | No | 2 |
| QRIS with amount | Turns a static merchant QRIS into one with the bill filled in | No | 2 |
| WhatsApp queue | Chat without saving a number, or work through an Excel or CSV list | No | 3 |
| Secret note | AES-256-GCM in the browser, readable once | No | 3 |
| Short links | Editable links with visits by day, device and site | Yes | 4 |
| Bio page | `/@username` with links and a contact card | Yes | 4 |

## How it fits together

```mermaid
flowchart LR
  subgraph browser[Your browser]
    P[Pasted text] --> D[detect: link, number, Wi-Fi, place, QRIS, text]
    D --> E[QR matrix] --> S[PNG, SVG]
    N[Secret note, phase 3] --> A[AES-256-GCM]
    A -. key stays in the # part of the link .-> L[Secret link]
  end
  O[Signed-in owner] -->|views, row-level security| DB[(Supabase<br/>schema deceng_link)]
  V[Visitor] -->|four functions, one row at a time| DB
  A -->|unreadable text only| DB
```

- **Guests never contact the account server.** The Supabase client is loaded when somebody opens the account page or has a session.
- **Codes are static.** The content is in the code itself, so there is nothing that could expire.
- **Codes are drawn to be read.** The shape of the dots and corners was chosen by testing with zxing, OpenCV and jsQR on small, tilted, dim and blurred pictures. See [`src/lib/qr/draw.ts`](src/lib/qr/draw.ts).

## Database

[`supabase/migrations`](supabase/migrations) creates the schema `deceng_link` with `profiles`, `short_links`, `link_clicks`, `bio_profiles` and `secret_notes`. The app shares a Supabase project with its sister apps, so one account opens all three.

- Owners read and write their own rows through views with `security_invoker`. Nobody can write a click count.
- Visitors can't read any table. They have four functions: resolve a link, open a bio page by its exact name, store an encrypted note, open a note.
- Opening a note is `DELETE ... RETURNING`, so two people who press the button together can't both get it.
- Supabase's security advisor lists these four functions as callable by `anon` with `SECURITY DEFINER`. That is on purpose: they are the only door for visitors, and each returns at most one row.

[`src/db/schema.ts`](src/db/schema.ts) describes the same tables for Drizzle and gives the app its types. A test compares it with the migrations.

## Run it

```bash
npm install
cp .env.example .env.local   # optional: without it the app runs in guest mode
npm run dev
```

| Variable | Needed for |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Accounts |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Accounts. The publishable key works too |

There is no service-role key and no database password: the policies and functions above do that work.

For sign-in, add `https://<your site>/auth/callback` to the redirect URLs in Supabase under Authentication, URL Configuration.

```bash
npm run typecheck && npm run lint && npm test && npm run build
```

The database tests run the real migrations on Postgres in WebAssembly, and ask as a guest, as the owner and as somebody else.

## Made by

[Andi Bachdar Dachlan Daimina](https://andi-bachdar-dd.vercel.app) ([LinkedIn](https://www.linkedin.com/in/andi-bachdar-dd-62084a380))
