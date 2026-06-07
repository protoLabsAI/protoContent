/**
 * SlashCommandList — the floating `/` palette, rendered by @tiptap/suggestion.
 * Arrow keys navigate, Enter selects, Escape closes.
 */

import { type Ref, useCallback, useEffect, useImperativeHandle, useState } from "react";

import type { SlashCommandItem } from "./extensions/slash-commands";

export interface SlashCommandListRef {
  onKeyDown: (props: { event: KeyboardEvent }) => boolean;
}

export function SlashCommandList({
  items,
  command,
  ref,
}: {
  items: SlashCommandItem[];
  command: (item: SlashCommandItem) => void;
  ref?: Ref<SlashCommandListRef>;
}) {
  const [sel, setSel] = useState(0);

  useEffect(() => setSel(0), [items]);

  const pick = useCallback(
    (i: number) => {
      const item = items[i];
      if (item) command(item);
    },
    [items, command],
  );

  useImperativeHandle(ref, () => ({
    onKeyDown: ({ event }) => {
      if (event.key === "ArrowUp") {
        setSel((p) => (p - 1 + items.length) % items.length);
        return true;
      }
      if (event.key === "ArrowDown") {
        setSel((p) => (p + 1) % items.length);
        return true;
      }
      if (event.key === "Enter") {
        pick(sel);
        return true;
      }
      return event.key === "Escape";
    },
  }));

  if (items.length === 0) {
    return (
      <div className="slash-menu">
        <div className="slash-empty">No commands</div>
      </div>
    );
  }

  return (
    <div className="slash-menu">
      {items.map((item, i) => (
        <button
          key={item.id}
          className={i === sel ? "slash-item slash-item--sel" : "slash-item"}
          onClick={() => pick(i)}
          onMouseEnter={() => setSel(i)}
        >
          <span className="slash-item__label">{item.label}</span>
          <span className="slash-item__desc">{item.description}</span>
          <span className="slash-item__ai">AI</span>
        </button>
      ))}
    </div>
  );
}
