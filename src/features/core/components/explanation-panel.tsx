import type { QuestionReference } from "../types/content.types";

import { Markdown } from "@/components/common/markdown";
import { ExternalLinkIcon, LightbulbIcon } from "@/components/icons";

export function ExplanationPanel({
  explanation,
  references = [],
}: {
  explanation: string;
  references?: QuestionReference[];
}) {
  return (
    <div className="border-accent bg-accent/10 border-2 border-dashed p-3">
      <p className="pixel-label mb-2 flex items-center gap-2 text-xs">
        <LightbulbIcon className="pixelated size-6" aria-hidden="true" />
        Explanation
      </p>
      {explanation.trim() ? (
        <Markdown>{explanation}</Markdown>
      ) : (
        <p className="text-foreground italic">The explanation appears here.</p>
      )}
      {references.length > 0 && (
        <div className="border-accent/60 mt-3 border-t-2 border-dashed pt-3">
          <p className="pixel-label mb-1 text-xs">Learn more</p>
          <ul className="flex flex-col gap-1">
            {references.map((ref, i) => (
              <li key={i}>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4"
                >
                  {ref.title}
                  <ExternalLinkIcon className="size-6 shrink-0" aria-hidden="true" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
