"use client";

import React, { useEffect, useRef } from "react";
import type { VagueTermHit, VerifiedItem } from "@/types/brief";

interface OriginalPaneProps {
  rawText: string;
  followUpTexts?: string[];
  followUpVagueHits?: VagueTermHit[][];
  items: VerifiedItem[];
  vagueHits: VagueTermHit[];
  activeItemId: string | null;
}

interface TextSegment {
  text: string;
  kind: "plain" | "confirmed" | "unclear";
  itemId: string | null;
  isActive: boolean;
}

function renderHighlightedBlock(
  text: string,
  turnItems: VerifiedItem[],
  turnVagueHits: VagueTermHit[],
  activeItemId: string | null,
  activeSpanRef: React.MutableRefObject<HTMLSpanElement | null>
) {
  const spans: Array<{
    start: number;
    end: number;
    kind: "confirmed" | "unclear";
    itemId: string | null;
  }> = [];

  for (const item of turnItems) {
    if (
      item.startOffset !== null &&
      item.endOffset !== null &&
      item.endOffset > item.startOffset &&
      (item.status === "confirmed" || item.status === "unclear")
    ) {
      spans.push({
        start: item.startOffset,
        end: item.endOffset,
        kind: item.status,
        itemId: item.id,
      });
    }
  }

  for (const hit of turnVagueHits) {
    spans.push({
      start: hit.startOffset,
      end: hit.endOffset,
      kind: "unclear",
      itemId: null,
    });
  }

  spans.sort((a, b) => a.start - b.start || a.end - b.end);

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const span of spans) {
    if (span.start < cursor) {
      if (span.itemId && span.itemId === activeItemId && span.end > cursor) {
        segments.push({
          text: text.slice(cursor, span.end),
          kind: span.kind,
          itemId: span.itemId,
          isActive: true,
        });
        cursor = span.end;
      }
      continue;
    }

    if (span.start > cursor) {
      segments.push({
        text: text.slice(cursor, span.start),
        kind: "plain",
        itemId: null,
        isActive: false,
      });
    }

    segments.push({
      text: text.slice(span.start, span.end),
      kind: span.kind,
      itemId: span.itemId,
      isActive: span.itemId !== null && span.itemId === activeItemId,
    });
    cursor = span.end;
  }

  if (cursor < text.length) {
    segments.push({
      text: text.slice(cursor),
      kind: "plain",
      itemId: null,
      isActive: false,
    });
  }

  return segments.map((seg, idx) => {
    if (seg.kind === "plain") {
      return <React.Fragment key={idx}>{seg.text}</React.Fragment>;
    }

    const baseClass =
      seg.kind === "confirmed"
        ? "bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-500 rounded-xs px-0.5"
        : "bg-amber-100/90 text-amber-950 border-b-2 border-amber-500 rounded-xs px-0.5";

    const activeClass = seg.isActive
      ? "ring-2 ring-blue-600 ring-offset-1 bg-blue-100 text-slate-950 font-medium"
      : "";

    return (
      <span
        key={idx}
        ref={seg.isActive ? activeSpanRef : undefined}
        className={`${baseClass} ${activeClass} transition-colors`}
      >
        {seg.text}
      </span>
    );
  });
}

export function OriginalPane({
  rawText,
  followUpTexts = [],
  followUpVagueHits = [],
  items,
  vagueHits,
  activeItemId,
}: OriginalPaneProps) {
  const activeSpanRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (activeItemId && activeSpanRef.current) {
      activeSpanRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeItemId]);

  const turn0Items = items.filter((i) => !i.sourceTurn || i.sourceTurn === 0);

  return (
    <section
      aria-labelledby="original-pane-heading"
      className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-4 py-3 rounded-t-xl">
        <h2
          id="original-pane-heading"
          className="text-xs font-bold uppercase tracking-wider text-slate-600"
        >
          Original Client Request (Immutable)
        </h2>
        <span className="text-xs text-slate-500">{rawText.length} chars</span>
      </div>

      <div className="p-4 text-sm leading-7 text-slate-800 whitespace-pre-wrap break-words max-h-[540px] overflow-y-auto space-y-4">
        <div>
          {renderHighlightedBlock(
            rawText,
            turn0Items,
            vagueHits,
            activeItemId,
            activeSpanRef
          )}
        </div>

        {followUpTexts.map((replyText, idx) => {
          const turnNum = idx + 1;
          const turnItems = items.filter((i) => i.sourceTurn === turnNum);
          const turnVague = followUpVagueHits[idx] ?? [];
          return (
            <div
              key={turnNum}
              className="rounded-lg border border-blue-200 bg-blue-50/40 p-3"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 mb-1">
                Client Follow-up Reply #{turnNum}
              </div>
              <div className="text-sm leading-6 text-slate-800">
                {renderHighlightedBlock(
                  replyText,
                  turnItems,
                  turnVague,
                  activeItemId,
                  activeSpanRef
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 border-t border-slate-100 bg-slate-50/50 px-4 py-2.5 text-xs text-slate-600 rounded-b-xl">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-200 border border-emerald-500"
            aria-hidden="true"
          />
          Confirmed quote
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs bg-amber-200 border border-amber-500"
            aria-hidden="true"
          />
          Unclear / vague term
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs bg-blue-100 border border-blue-600"
            aria-hidden="true"
          />
          Selected evidence
        </span>
      </div>
    </section>
  );
}
