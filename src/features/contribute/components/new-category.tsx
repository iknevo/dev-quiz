"use client";

import { useSubmissionMutations } from "../hooks/use-contribute";

import { toast } from "@/components/ui/toast";

import { ProposedCategoryForm } from "./proposed-category-form";
import { useNavigate } from "@/hooks/use-navigate";
import { toastError } from "@/utils/toast-error";

/** Step one of a proposed category: its details. Questions are added on the next screen. */
export function NewCategory() {
  const navigate = useNavigate();
  const { createCategory } = useSubmissionMutations();

  return (
    <ProposedCategoryForm
      submitLabel="Create draft and add questions"
      onSave={async (values) => {
        try {
          const { id } = await createCategory.mutateAsync(values);

          toast.add({ type: "success", title: "Draft created", description: values.name });
          navigate(`/contribute/submissions/${id}`);
        } catch (error) {
          toastError("Couldn't create the draft", error);
        }
      }}
    />
  );
}
