"use client";

import { useSubmissionMutations } from "../hooks/use-contribute";
import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/toast";

import { ProposedCategoryForm } from "./proposed-category-form";
import { toastError } from "@/utils/toast-error";

/** Step one of a proposed category: its details. Questions are added on the next screen. */
export function NewCategory() {
  const router = useRouter();
  const { createCategory } = useSubmissionMutations();

  return (
    <ProposedCategoryForm
      submitLabel="Create draft and add questions"
      onSave={async (values) => {
        try {
          const { id } = await createCategory.mutateAsync(values);

          toast.add({ type: "success", title: "Draft created", description: values.name });
          router.push(`/contribute/submissions/${id}`);
        } catch (error) {
          toastError("Couldn't create the draft", error);
        }
      }}
    />
  );
}
