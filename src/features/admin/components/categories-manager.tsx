"use client";

import { useAdminCategories, useCategoryMutations } from "../hooks/use-admin-categories";
import Link from "next/link";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import {
  ChevronDownIcon,
  ChevronUpIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "@/components/ui/toast";

import { CategoryDialog } from "./category-dialog";
import { CategoryIcon } from "@/features/core/components/category-icon";
import type { CategoryWithCounts } from "@/features/core/types/content.types";
import { toastError } from "@/utils/toast-error";

export function CategoriesManager() {
  const { data: categories, isFetching, refetch } = useAdminCategories();
  const { setPublished, move, remove } = useCategoryMutations();
  const [editing, setEditing] = useState<CategoryWithCounts | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<CategoryWithCounts | null>(null);

  const openForm = (category: CategoryWithCounts | null) => {
    setEditing(category);
    setFormOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleting) return;

    try {
      await remove.mutateAsync({ id: deleting.id });
      toast.add({ type: "success", title: "Category deleted", description: deleting.name });
      setDeleting(null);
    } catch (error) {
      toastError("Couldn't delete the category", error);
    }
  };

  return (
    <>
      <PageHeader
        title="Categories"
        description="Group questions by topic. Order here is the order players see."
        actions={
          <Button onClick={() => openForm(null)}>
            <PlusIcon />
            New category
          </Button>
        }
      />

      <PixelFrame
        title={`categories.db · ${categories.length}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {categories.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <p className="text-muted-foreground">No categories yet.</p>
            <Button variant="outline" onClick={() => openForm(null)}>
              <PlusIcon />
              Create the first one
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-20">Order</TableHead>
                <TableHead>Category</TableHead>
                <TableHead className="text-right">Questions</TableHead>
                <TableHead>Published</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {categories.map((category, i) => (
                <TableRow key={category.id}>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${category.name} up`}
                        disabled={i === 0 || move.isPending}
                        onClick={() => move.mutate({ id: category.id, direction: "up" })}
                      >
                        <ChevronUpIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${category.name} down`}
                        disabled={i === categories.length - 1 || move.isPending}
                        onClick={() => move.mutate({ id: category.id, direction: "down" })}
                      >
                        <ChevronDownIcon />
                      </Button>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <CategoryIcon icon={category.icon} color={category.color} />
                      <div className="min-w-0">
                        <p className="font-medium">{category.name}</p>
                        <p className="text-muted-foreground font-mono text-xs">/{category.slug}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Link
                      href={`/admin/questions?category=${category.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      <span className="font-medium">{category.counts.published}</span>
                      <span className="text-muted-foreground">
                        {" "}
                        live · {category.counts.draft} draft
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Switch
                      aria-label={`Publish ${category.name}`}
                      checked={category.isPublished}
                      onCheckedChange={(isPublished) =>
                        setPublished.mutate(
                          { id: category.id, isPublished },
                          { onError: (error) => toastError("Couldn't update", error) }
                        )
                      }
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${category.name}`}
                        onClick={() => openForm(category)}
                      >
                        <PencilIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${category.name}`}
                        onClick={() => setDeleting(category)}
                      >
                        <TrashIcon />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </PixelFrame>

      <CategoryDialog open={formOpen} onOpenChange={setFormOpen} category={editing} />

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "category"}?`}
        description={
          deleting?.counts.total
            ? `It still has ${deleting.counts.total} question(s). Delete or move them first.`
            : "This can't be undone."
        }
        confirmLabel="Delete"
        pending={remove.isPending}
        onConfirm={confirmDelete}
      />
    </>
  );
}
