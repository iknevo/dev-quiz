import { Markdown } from "@/components/common/markdown";
import { LightbulbIcon } from "@/components/icons";

export function ExplanationPanel({ explanation }: { explanation: string }) {
  return (
    <div className="border-accent bg-accent/10 border-2 border-dashed p-3">
      <p className="pixel-label mb-2 flex items-center gap-2 text-xs">
        <LightbulbIcon className="pixelated size-6" aria-hidden="true" />
        Explanation
      </p>
      {explanation.trim() ? (
        <Markdown>{explanation}</Markdown>
      ) : (
        <p className="text-muted-foreground italic">The explanation appears here.</p>
      )}
    </div>
  );
}
