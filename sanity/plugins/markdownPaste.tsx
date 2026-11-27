"use client";

import {useMemo} from "react";
import {BehaviorPlugin} from "@portabletext/editor/plugins";
import {defineBehavior, raise} from "@portabletext/editor/behaviors";
import {getFocusTextBlock} from "@portabletext/editor/selectors";
import {markdownToPortableText} from "@portabletext/markdown";
import type {PortableTextBlock} from "@portabletext/editor";

const TABLE_ROW = /^\|.+\|/;
const TABLE_DIVIDER = /^\|?[\s|:.-]*-{3,}[\s|:.-]*\|?$/;

function hasMarkdownTable(text: string): boolean {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length - 1; i++) {
    const row = lines[i]?.trim() ?? "";
    const divider = lines[i + 1]?.trim() ?? "";
    if (TABLE_ROW.test(row) && TABLE_DIVIDER.test(divider)) return true;
  }
  return false;
}

function remapStyles(blocks: PortableTextBlock[]): PortableTextBlock[] {
  return blocks.map((block) => {
    if (block._type !== "block" || !("style" in block) || typeof block.style !== "string") {
      return block;
    }
    const style = block.style;
    if (style === "h1") return {...block, style: "h2"};
    if (style === "h4" || style === "h5" || style === "h6") return {...block, style: "h3"};
    return block;
  });
}

/**
 * When pasted plain text contains a GFM markdown table, convert the whole
 * clipboard to Portable Text (including tables) instead of dumping pipes as text.
 */
export function MarkdownTablePastePlugin() {
  const behaviors = useMemo(
    () => [
      defineBehavior({
        on: "clipboard.paste",
        guard: ({snapshot, event}) => {
          const focusTextBlock = getFocusTextBlock(snapshot);
          if (!focusTextBlock) return false;

          // Only root-level body paste — leave cell / nested editors alone.
          if (focusTextBlock.path.length !== 1) return false;

          const text = event.originEvent.dataTransfer.getData("text/plain");
          if (!text || !hasMarkdownTable(text)) return false;

          try {
            const blocks = remapStyles(markdownToPortableText(text) as PortableTextBlock[]);
            if (!blocks.length) return false;
            return {blocks};
          } catch {
            return false;
          }
        },
        actions: [
          (_, {blocks}) => [
            raise({
              type: "insert.blocks",
              blocks,
              placement: "auto",
            }),
          ],
        ],
      }),
    ],
    [],
  );

  return <BehaviorPlugin behaviors={behaviors} />;
}
