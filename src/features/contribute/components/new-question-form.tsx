"use client";

import { useContributeCategories, useSubmissionMutations } from "../hooks/use-contribute";
import { useRouter } from "next/navigation";

import { PixelFrame } from "@/components/common/pixel-frame";
import { toast } from "@/components/ui/toast";

import { QuestionEditor, questionEditorDefaults } from "@/features/core/components/question-editor";
import { toastError } from "@/utils/toast-error";

/** A new question for a live category, sent straight to review. */
export function NewQuestionForm() {
  const router = useRouter();
  const { data: categories } = useContributeCategories();
  const { submitQuestion } = useSubmissionMutations();

  if (categories.length === 0) {
    return (
      <PixelFrame title="no categories">
        <p>There are no live categories yet. Propose one first.</p>
      </PixelFrame>
    );
  }

  return (
    <QuestionEditor
      defaultValues={questionEditorDefaults(null, categories[0].id)}
      categories={categories}
      label="New question"
      frameTitle="question.new"
      submitLabel="Submit for review"
      addAnotherLabel="Submit and write another"
      cancelHref="/contribute"
      onSave={async (values, mode) => {
        try {
          const { id } = await submitQuestion.mutateAsync(values);

          toast.add({
            type: "success",
            title: "Sent for review",
            description: "An admin will approve it or send it back with a note.",
          });
          if (mode === "close") router.push(`/contribute/submissions/${id}`);
        } catch (error) {
          toastError("Couldn't submit the question", error);

          return false;
        }

        return true;
      }}
    />
  );
}
