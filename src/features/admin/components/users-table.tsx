"use client";

import { useUserList } from "../hooks/use-admin-users";
import { toUserListInput, userSearchParams } from "../utils/user-search-params";
import Link from "next/link";
import { useQueryStates } from "nuqs";

import { OptionSelect } from "@/components/common/option-select";
import { PageHeader } from "@/components/common/page-header";
import { PixelFrame } from "@/components/common/pixel-frame";
import { RefreshButton } from "@/components/common/refresh-button";
import { UserAvatar } from "@/components/common/user-avatar";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { UserActions } from "./user-actions";
import { RoleBadge } from "@/features/core/components/role-badge";
import type { Role } from "@/features/core/types/user.types";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export function UsersTable({ currentUserId }: { currentUserId: string }) {
  const [params, setParams] = useQueryStates(userSearchParams);
  const debouncedQ = useDebouncedValue(params.q, 300);
  const { data, isFetching, isError, refetch } = useUserList(
    toUserListInput({ ...params, q: debouncedQ })
  );
  const filtered = Boolean(params.q || params.role || params.status);
  const setFilter = (patch: Partial<typeof params>) => void setParams({ ...patch, page: 1 });

  return (
    <>
      <PageHeader
        title="Users"
        description="Find players, manage admins, and ban accounts that break the rules."
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <SearchIcon
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-6 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            type="search"
            aria-label="Search name or email"
            placeholder="Search name or email…"
            className="pl-10"
            value={params.q}
            onChange={(event) => setFilter({ q: event.target.value })}
          />
        </div>
        <OptionSelect
          label="Role"
          allLabel="Any role"
          value={params.role}
          onChange={(role) => setFilter({ role: role as Role | null })}
          options={[
            { value: "admin", label: "Admins" },
            { value: "contributor", label: "Contributors" },
            { value: "user", label: "Players" },
          ]}
          className="w-36"
        />
        <OptionSelect
          label="Status"
          allLabel="Any status"
          value={params.status}
          onChange={(status) => setFilter({ status: status as "active" | "banned" | null })}
          options={[
            { value: "active", label: "Active" },
            { value: "banned", label: "Banned" },
          ]}
          className="w-36"
        />
        {filtered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilter({ q: "", role: null, status: null })}
          >
            Clear filters
          </Button>
        )}
      </div>

      <PixelFrame
        title={`users.db · ${data?.total ?? "…"}`}
        actions={<RefreshButton onRefresh={refetch} refreshing={isFetching} />}
      >
        {isError ? (
          <p className="text-destructive-strong py-10 text-center">Couldn&apos;t load users.</p>
        ) : data && data.items.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center">
            {filtered ? "No user matches these filters." : "No users yet."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="hidden text-right md:table-cell">Quizzes</TableHead>
                <TableHead className="hidden lg:table-cell">Joined</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data?.items.map((user) => {
                const isSelf = user.id === currentUserId;

                return (
                  <TableRow key={user.id}>
                    <TableCell className="max-w-xs whitespace-normal">
                      <Link
                        href={`/admin/users/${user.id}`}
                        className="flex items-center gap-3 underline-offset-4 hover:underline"
                      >
                        <span className="border-border size-10 shrink-0 overflow-hidden border-2">
                          <UserAvatar image={user.image} />
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate font-medium">
                            {user.name}
                            {isSelf && <span className="text-muted-foreground"> (you)</span>}
                          </span>
                          <span className="text-muted-foreground truncate text-xs">
                            {user.email}
                          </span>
                        </span>
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        <RoleBadge role={user.role} />
                        {user.banned && <Badge variant="destructive">banned</Badge>}
                        {!user.emailVerified && <Badge variant="outline">unverified</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-right tabular-nums md:table-cell">
                      {user.quizzes}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden lg:table-cell">
                      {dateFormat.format(user.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <UserActions user={user} isSelf={isSelf} showProfileLink />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}

        {data && data.pageCount > 1 && (
          <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Previous page"
              disabled={data.page <= 1}
              onClick={() => void setParams({ page: data.page - 1 })}
            >
              <ChevronLeftIcon />
            </Button>
            <span className="pixel-label text-xs">
              Page {data.page} / {data.pageCount}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              disabled={data.page >= data.pageCount}
              onClick={() => void setParams({ page: data.page + 1 })}
            >
              <ChevronRightIcon />
            </Button>
          </nav>
        )}
      </PixelFrame>
    </>
  );
}
