/**
 * Safe rendering model for gym descriptions. The API stores plain text (Django TextField); some entries may
 * contain HTML-ish markup or markdown-lite. We NEVER inject HTML: input is reduced to plain text, then turned into
 * typed blocks that React renders as ordinary elements (so no XSS surface, no raw tags shown).
 */

export type Block =
  | { type: "heading"; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] };

const ENTITIES: Record<string, string> = { "&nbsp;": " ", "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'" };

/** HTML → text keeping structure: block-level tags become newlines, <li> becomes "- ", everything else dropped. */
export function htmlToPlain(input: string): string {
  let s = input.replace(/\r\n?/g, "\n");
  s = s.replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
  s = s.replace(/<\s*br\s*\/?>/gi, "\n");
  s = s.replace(/<\s*li[^>]*>/gi, "\n- ");
  s = s.replace(/<\s*h[1-6][^>]*>/gi, "\n\n## ");
  s = s.replace(/<\s*\/\s*(p|div|h[1-6]|ul|ol|li|section|article)\s*>/gi, "\n");
  s = s.replace(/<[^>]*>/g, "");
  s = s.replace(/&(nbsp|amp|lt|gt|quot|#39);/g, (m) => ENTITIES[m] ?? m);
  return s;
}

export function parseDescription(raw: string | null | undefined): Block[] {
  const text = htmlToPlain(String(raw ?? "")).replace(/[​-‍﻿]/g, "").trim();
  if (!text) return [];
  const blocks: Block[] = [];
  for (const chunk of text.split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    let para: string[] = [];
    let list: { ordered: boolean; items: string[] } | null = null;
    const flushPara = () => { if (para.length) { blocks.push({ type: "paragraph", text: para.join(" ") }); para = []; } };
    const flushList = () => { if (list) { blocks.push({ type: "list", ...list }); list = null; } };
    for (const line of lines) {
      const h = /^#{1,6}\s+(.+)$/.exec(line);
      const ul = /^[-*•–]\s+(.+)$/.exec(line);
      const ol = /^(?:\d+|[۰-۹]+)[.)\-]\s+(.+)$/.exec(line);
      if (h) { flushPara(); flushList(); blocks.push({ type: "heading", text: h[1] }); }
      else if (ul || ol) {
        flushPara();
        const ordered = !!ol;
        if (list && list.ordered !== ordered) flushList();
        if (!list) list = { ordered, items: [] };
        list.items.push((ul ?? ol)![1]);
      } else {
        flushList();
        // a short line ending with ":" before a list reads as a heading
        para.push(line);
      }
    }
    flushPara(); flushList();
  }
  // merge adjacent lists of the same kind (e.g. <li> blocks separated by blank lines)
  const merged: Block[] = [];
  for (const b of blocks) {
    const last = merged[merged.length - 1];
    if (b.type === "list" && last && last.type === "list" && last.ordered === b.ordered) last.items.push(...b.items);
    else merged.push(b);
  }
  return merged;
}
