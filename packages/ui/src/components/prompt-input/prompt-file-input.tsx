"use client";

import type { Ref } from "react";

import { usePrompt } from "./prompt-context";

/**
 * The unseen file input behind the paper clip and the + menu's „Datei anhängen“. It stands beside
 * its key and not in the menu, which is gone from the page by the time a file is chosen.
 */
export function PromptFileInput({ ref }: { ref: Ref<HTMLInputElement> }) {
  const prompt = usePrompt("PromptFileInput");
  return (
    <input
      ref={ref}
      type="file"
      multiple
      hidden
      tabIndex={-1}
      accept={prompt.accept}
      data-slot="prompt-input-file"
      onChange={(event) => {
        prompt.addFiles([...(event.target.files ?? [])]);
        // So the same file can be chosen again.
        event.target.value = "";
        prompt.focusText();
      }}
    />
  );
}
