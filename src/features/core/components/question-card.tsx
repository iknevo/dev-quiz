import type { Difficulty, QuestionType } from "../types/content.constants";
import type { QuestionCode, QuestionOption, QuestionReference } from "../types/content.types";

import { PixelFrame } from "@/components/common/pixel-frame";

import { ExplanationPanel } from "./explanation-panel";
import { OptionRow } from "./option-row";
import { QuestionBody } from "./question-body";
import { QuestionHeader } from "./question-header";

export type QuestionCardData = {
  type: QuestionType;
  prompt: string;
  code?: QuestionCode | null;
  options: QuestionOption[];
  correctOptionIds: string[];
  explanation: string;
  difficulty: Difficulty;
  tags?: string[];
  references?: QuestionReference[];
};

/** Read-only question with the answer revealed: the admin's live preview. */
export function QuestionCard({
  question,
  title = "question.preview",
  className,
}: {
  question: QuestionCardData;
  title?: string;
  className?: string;
}) {
  return (
    <PixelFrame title={title} className={className}>
      <div className="flex flex-col gap-4">
        <QuestionHeader
          type={question.type}
          difficulty={question.difficulty}
          tags={question.tags}
        />
        <QuestionBody prompt={question.prompt} code={question.code} />
        <ol className="flex flex-col gap-2" aria-label="Options">
          {question.options.map((option, i) => (
            <OptionRow
              key={option.id}
              index={i}
              text={option.text}
              state={question.correctOptionIds.includes(option.id) ? "correct" : "idle"}
            />
          ))}
        </ol>
        <ExplanationPanel explanation={question.explanation} references={question.references} />
      </div>
    </PixelFrame>
  );
}
