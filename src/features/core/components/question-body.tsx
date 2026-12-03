import type { QuestionCode } from "../types/content.types";

import { CodeBlock } from "@/components/common/code-block";
import { Markdown } from "@/components/common/markdown";

/** The prompt (Markdown) and its optional code snippet. */
export function QuestionBody({ prompt, code }: { prompt: string; code?: QuestionCode | null }) {
  return (
    <>
      {prompt.trim() ? (
        <Markdown className="text-lg">{prompt}</Markdown>
      ) : (
        <p className="text-muted-foreground italic">The prompt appears here.</p>
      )}
      {code?.source.trim() && <CodeBlock source={code.source} lang={code.lang} />}
    </>
  );
}
