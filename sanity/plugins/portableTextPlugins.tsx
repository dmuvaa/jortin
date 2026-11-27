"use client";

import type {PortableTextPluginsProps} from "sanity";
import {MarkdownTablePastePlugin} from "./markdownPaste";

export function PortableTextEditorPlugins(props: PortableTextPluginsProps) {
  return (
    <>
      {props.renderDefault({
        ...props,
        plugins: {
          ...props.plugins,
          table: {enabled: true},
        },
      })}
      <MarkdownTablePastePlugin />
    </>
  );
}
