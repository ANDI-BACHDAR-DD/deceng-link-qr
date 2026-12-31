"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { keep, recall } from "@/lib/keep";
import { DEFAULT_LOOK, levelFor, parseLook, type Look } from "@/lib/qr/look";
import { encode } from "@/lib/qr/matrix";
import { build, EMPTY, prefill, type ContentType, type Fields } from "@/lib/qr/payload";
import { useDraft } from "@/stores/draft";
import { CardPanel } from "./card-panel";
import { CodeSheet } from "./code-sheet";
import { ContentForm } from "./content-form";
import { LookPanel } from "./look-panel";

const KEY = "deceng-link-look";

export function StudioTool() {
  const [type, setType] = useState<ContentType>("link");
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [look, setLook] = useState<Look>(DEFAULT_LOOK);

  useEffect(() => {
    const draft = prefill(useDraft.getState().take());
    if (draft) {
      setType(draft.type);
      setFields(draft.fields);
    }
    setLook(parseLook(recall(KEY)));
  }, []);

  // Colours and logo belong to a brand, so they are there again next time. What the codes say is not kept.
  const changeLook = useCallback((change: Partial<Look>) => setLook((now) => {
    const next = { ...now, ...change };
    keep(KEY, JSON.stringify(next));
    return next;
  }), []);

  const built = useMemo(() => build(type, fields[type]), [type, fields]);
  const level = levelFor(look);
  const matrix = useMemo(() => (built.payload === null ? null : encode(built.payload, level)), [built, level]);
  const effect = built.payload === null ? "" : built.effect;

  return (
    <div className="mt-6 lg:mt-8">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_400px] xl:grid-cols-[minmax(0,1fr)_440px]">
        {/* On a phone the two panels and the code are three rows of the same grid, so the code can stay in view beside both. */}
        <div className="contents lg:block lg:space-y-4">
          <ContentForm type={type} onType={setType} fields={fields} onFields={setFields} problem={built.payload === null ? built.problem : null} />
          <LookPanel look={look} onLook={changeLook} />
        </div>
        <CodeSheet payload={built.payload} matrix={matrix} effect={effect} look={look} name={`qr-${type}`} />
      </div>
      <CardPanel type={type} fields={fields} matrix={matrix} look={look} name={`qr-${type}`} />
    </div>
  );
}
