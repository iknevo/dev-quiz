"use client";

import { useAdminCategories } from "../hooks/use-admin-categories";
import { useQuestionMutations } from "../hooks/use-admin-questions";
import Link from "next/link";

import { PixelFrame } from "@/components/common/pixel-frame";
import { buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

import { QuestionEditor, questionEditorDefaults } from "@/features/core/components/question-editor";
import type { Question } from "@/features/core/types/content.types";
import type { QuestionValues } from "@/features/core/types/question.schema";
import { useNavigate } from "@/hooks/use-navigate";
import { toastError } from "@/utils/toast-error";

/** An admin's direct create or edit: saves straight to the live question. */
export function QuestionForm({ question }: { question?: Question | null }) {
  const navigate = useNavigate();
  const { data: categories } = useAdminCategories();
  const { create, update } = useQuestionMutations();

  if (categories.length === 0) {
    return (
      <PixelFrame title="no categories">
        <div className="flex flex-col items-start gap-3">
          <p>Questions belong to a category. Create one first.</p>
          <Link href="/admin/categories" className={buttonVariants()}>
            Go to categories
          </Link>
        </div>
      </PixelFrame>
    );
  }

  return (
    <QuestionEditor
      defaultValues={
        question
          ? questionEditorDefaults(question)
          : { ...questionEditorDefaults(null, categories[0].id), status: "draft" }
      }
      categories={categories}
      showStatus
      label={question ? "Edit question" : "New question"}
      submitLabel={question ? "Save" : "Create"}
      addAnotherLabel={question ? undefined : "Create and add another"}
      cancelHref="/admin/questions"
      onSave={async (values, mode) => {
        // showStatus validates with questionInputSchema: a category and a status are set.
        const data = values as QuestionValues;

        try {
          if (question) await update.mutateAsync({ id: question.id, values: data });
          else await create.mutateAsync(data);
        } catch (error) {
          toastError("Couldn't save the question", error);

          return false;
        }

        toast.add({
          type: "success",
          title: question ? "Question saved" : "Question created",
          description:
            data.status === "published" ? "It's live for players." : `Saved as ${data.status}.`,
        });
        if (mode === "close") navigate("/admin/questions");

        return true;
      }}
    />
  );
}
