import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api/axios";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { AnimatePresence, motion } from "framer-motion";

const PAGE_SIZE = 20;

type UserRow = {
  id: number;
  name: string;
  empCode: string | null;
  storeCode: string | null;
  role: {
    name: string;
  };
};

export default function SuperAdminUsersPage() {
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { user } = useAuth();
  const { confirm, ConfirmDialog } = useConfirm();

  const debounced = useDebounce(search, 300);

  // client-side pagination (simple & fast). If you prefer server paging,
  // add page/pageSize to the request and use returned total.
  const total = users.length;
  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return users.slice(start, start + PAGE_SIZE);
  }, [users, page]);

  useEffect(() => setPage(1), [debounced]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/super-admin/users", {
          params: { search: debounced },
        });
        setUsers(data.items ?? []);
      } catch (e: any) {
        toast.error(e?.response?.data?.message ?? "Failed to load users");
      } finally {
        setLoading(false);
      }
    })();
  }, [debounced]);

  async function toggleAdmin(u: UserRow, makeAdmin: boolean) {
    // guardrails
    const isSuperAdmin = u.role.name === "super_admin";
    const isMe = u.empCode === user.user.empCode;
    if (isSuperAdmin) {
      toast.error("You can’t change the owner’s role.");
      return;
    }
    if (isMe) {
      toast.error("You can’t modify your own role.");
      return;
    }

    const ok = await confirm({
      title: makeAdmin ? "Grant Admin access?" : "Revoke Admin access?",
      message: makeAdmin
        ? `Are you sure you want to grant Admin access to ${u.name}?`
        : `Are you sure you want to revoke Admin access from ${u.name}?`,
      confirmText: makeAdmin ? "Grant" : "Revoke",
      cancelText: "Cancel",
    });
    if (!ok) return;

    try {
      if (makeAdmin) {
        await api.post(`/super-admin/users/${u.id}/grant-admin`);
      } else {
        await api.post(`/super-admin/users/${u.id}/revoke-admin`);
      }
      toast.success(makeAdmin ? "Admin granted" : "Admin revoked");

      setUsers((prev) =>
        prev.map((x) =>
          x.id === u.id
            ? { ...x, role: makeAdmin ? { name: "admin" } : { name: "driver" } }
            : x
        )
      );
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Action failed");
    }
  }

  return (
    <div className="p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-xl font-semibold">Users</h1>

        <div className="flex items-center gap-2">
          <input
            className="border rounded px-3 py-2 w-72"
            placeholder="Search by name / emp code / store"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="border rounded overflow-hidden">
        {/* fixed height, vertical scroll, sticky header works because parent scrolls */}
        <div className="h-[65vh] overflow-y-auto">
          <div className="min-w-full overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="sticky top-0 z-10 bg-black text-white">
                <tr className="text-left">
                  <Th className="w-20">ID</Th>
                  <Th>Name</Th>
                  <Th>Emp Code</Th>
                  <Th>Store</Th>
                  <Th>Role</Th>
                  <Th className="text-right pr-4">Actions</Th>
                </tr>
              </thead>
              <tbody className="bg-white">
                {loading ? (
                  <TableSkeleton rows={8} cols={6} />
                ) : paged.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="p-10 text-center text-gray-500 text-sm"
                    >
                      No users found
                    </td>
                  </tr>
                ) : (
                  paged.map((u, idx) => {
                    const isAdmin = u.role.name === "admin";
                    const isSuperAdmin = u.role.name === "super_admin";
                    const isMe = u.empCode === user.user.empCode;

                    return (
                      !isMe && (
                        <tr
                          key={u.id}
                          className={`border-b ${
                            idx % 2 ? "bg-white" : "bg-gray-50/40"
                          }`}
                        >
                          <Td>{u.id}</Td>
                          <Td className="font-medium">{u.name}</Td>
                          <Td>{u.empCode ?? "—"}</Td>
                          <Td>{u.storeCode ?? "—"}</Td>
                          <Td>
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-full ${
                                isSuperAdmin
                                  ? "bg-purple-100 text-purple-700"
                                  : isAdmin
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {isSuperAdmin
                                ? "Super Admin"
                                : isAdmin
                                ? "Admin"
                                : "Driver"}
                            </span>
                          </Td>
                          <Td className="text-right pr-4">
                            {isSuperAdmin ? (
                              <span className="text-xs text-gray-400">
                                Owner
                              </span>
                            ) : isAdmin ? (
                              <button
                                className="px-3 py-1 rounded bg-red-600 text-white"
                                onClick={() => toggleAdmin(u, false)}
                              >
                                Revoke Admin
                              </button>
                            ) : (
                              <button
                                className="px-3 py-1 rounded bg-black text-white"
                                onClick={() => toggleAdmin(u, true)}
                              >
                                Make Admin
                              </button>
                            )}
                          </Td>
                        </tr>
                      )
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* pagination footer */}
        <div className="p-2 border-t flex items-center justify-end gap-2">
          <span className="text-sm text-gray-500">
            {total
              ? `${Math.min((page - 1) * PAGE_SIZE + 1, total)}–${Math.min(
                  page * PAGE_SIZE,
                  total
                )} of ${total}`
              : "0"}
          </span>
          <button
            className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Prev
          </button>
          <div className="px-2 text-sm">Page {page}</div>
          <button
            className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
            onClick={() => setPage((p) => (p * PAGE_SIZE < total ? p + 1 : p))}
            disabled={page * PAGE_SIZE >= total}
          >
            Next
          </button>
        </div>
      </div>
      {ConfirmDialog}
    </div>
  );
}

/* ---------- tiny bits ---------- */
function Th({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`px-3 py-2 text-xs font-semibold uppercase tracking-wide ${className}`}
    >
      {children}
    </th>
  );
}
function Td({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <td className={`px-3 py-2 align-top ${className}`}>{children}</td>;
}

function TableSkeleton({
  rows = 6,
  cols = 6,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <tr key={r} className="border-b">
          {Array.from({ length: cols }).map((_, c) => (
            <td key={c} className="px-3 py-2">
              <div className="h-4 w-full max-w-[12rem] bg-gray-200 rounded animate-pulse" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

function useDebounce<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

function useConfirm() {
  const [state, setState] = React.useState<{
    open: boolean;
    title: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
    resolve?: (ok: boolean) => void;
  }>({ open: false, title: "" });

  const confirm = (opts: {
    title: string;
    message?: string;
    confirmText?: string;
    cancelText?: string;
  }) =>
    new Promise<boolean>((resolve) => {
      setState({ open: true, resolve, ...opts });
    });

  const onClose = (ok: boolean) => {
    state.resolve?.(ok);
    setState((s) => ({ ...s, open: false }));
  };

  const ConfirmDialog = (
    <AnimatePresence>
      {state.open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => onClose(false)}
          />
          <motion.div
            className="relative w-full max-w-sm rounded bg-white p-4 shadow"
            initial={{ scale: 0.95, y: 10, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 10, opacity: 0 }}
          >
            <h3 className="text-lg font-semibold mb-2">{state.title}</h3>
            {state.message && (
              <p className="text-sm text-gray-600 mb-4">{state.message}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                className="px-3 py-1 rounded bg-gray-200"
                onClick={() => onClose(false)}
              >
                {state.cancelText ?? "Cancel"}
              </button>
              <button
                className="px-3 py-1 rounded bg-black text-white"
                onClick={() => onClose(true)}
              >
                {state.confirmText ?? "Confirm"}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return { confirm, ConfirmDialog };
}
