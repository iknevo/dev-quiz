"use client";

import { useContributeCategories, useSubmissionMutations } from "../hooks/use-contribute";

import { toast } from "@/components/ui/toast";

import { QuestionEditor, questionEditorDefaults } from "@/features/core/components/question-editor";
import type { Question } from "@/features/core/types/content.types";
import { useNavigate } from "@/hooks/use-navigate";
import { toastError } from "@/utils/toast-error";

/** The live question, prefilled: whatever the contributor changes becomes a proposed edit. */
export function ProposeEditForm({ question }: { question: Question }) {
  const navigate = useNavigate();
  const { data: published } = useContributeCategories();
  const { proposeEdit } = useSubmissionMutations();
  // Its current category stays available even if it's unpublished.
  const categories = published.some((c) => c.id === question.categoryId)
    ? published
    : [{ id: question.categoryId, name: "Current category" }, ...published];

  return (
    <QuestionEditor
      defaultValues={questionEditorDefaults({ ...question, status: undefined })}
      categories={categories}
      label="Propose an edit"
      frameTitle="question.edit"
      submitLabel="Propose edit"
      cancelHref="/contribute/questions"
      onSave={async (values) => {
        try {
          const { id } = await proposeEdit.mutateAsync({ id: question.id, values });

          toast.add({
            type: "success",
            title: "Edit sent for review",
            description: "The live question stays as it is until an admin approves.",
          });
          navigate(`/contribute/submissions/${id}`);
        } catch (error) {
          toastError("Couldn't propose the edit", error);

          return false;
        }

        return true;
      }}
    />
  );
}
