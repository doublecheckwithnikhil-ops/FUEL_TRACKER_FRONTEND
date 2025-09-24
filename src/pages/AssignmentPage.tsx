import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { api } from "../api/axios";
import { AnimatePresence, motion } from "framer-motion";

/* ===================== Types ===================== */
type Driver = {
  id: number;
  name: string;
  empCode: string | null;
  storeCode: string | null;
};
type Vehicle = {
  id: number;
  vehicleNumber: string | null;
  assignedDriverId: number | null;
};
type PetroCard = {
  id: number;
  cardNumber?: string;
  assignedToId: number | null;
};

/* ===================== Page ===================== */
export default function AdminAssignmentsPage() {
  const [tab, setTab] = useState<"vehicles" | "cards">("vehicles");

  // Drivers
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [driverSearch, setDriverSearch] = useState("");
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);

  // Right side search
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [cardSearch, setCardSearch] = useState("");

  // Data
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [cards, setCards] = useState<PetroCard[]>([]);
  const [loading, setLoading] = useState(false);

  // per-tab paging (client-side)
  const PAGE_SIZE = 12;
  const [vPage, setVPage] = useState(1);
  const [cPage, setCPage] = useState(1);

  const debouncedDriverSearch = useDebounce(driverSearch, 300);
  const debouncedVehicleSearch = useDebounce(vehicleSearch, 300);
  const debouncedCardSearch = useDebounce(cardSearch, 300);

  // reset page when tab/search/driver changes
  useEffect(() => setVPage(1), [debouncedVehicleSearch, selectedDriver, tab]);
  useEffect(() => setCPage(1), [debouncedCardSearch, selectedDriver, tab]);

  const vTotal = vehicles.length;
  const cTotal = cards.length;

  const vPaged = useMemo(() => {
    const start = (vPage - 1) * PAGE_SIZE;
    return vehicles.slice(start, start + PAGE_SIZE);
  }, [vehicles, vPage]);

  const cPaged = useMemo(() => {
    const start = (cPage - 1) * PAGE_SIZE;
    return cards.slice(start, start + PAGE_SIZE);
  }, [cards, cPage]);

  const { confirm, ConfirmDialog } = useConfirm();

  /* ------------ Load drivers ------------ */
  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/admin/drivers", {
          params: { search: debouncedDriverSearch, take: 50 },
        });
        setDrivers(data.drivers ?? []);
      } catch (e: any) {
        toast.error(e?.response?.data?.message ?? "Failed to load drivers");
      }
    })();
  }, [debouncedDriverSearch]);

  /* ------------ Load assets for selected driver + tab ------------ */
  useEffect(() => {
    if (!selectedDriver) {
      setVehicles([]);
      setCards([]);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        if (tab === "vehicles") {
          const [availableRes, allRes] = await Promise.all([
            api.get("/admin/vehicles", {
              params: {
                available: true,
                search: debouncedVehicleSearch,
                page: 1,
                pageSize: 50,
              },
            }),
            api.get("/admin/vehicles", {
              params: { search: "", page: 1, pageSize: 200 },
            }),
          ]);
          const available: Vehicle[] = (availableRes.data.items ?? []).map(
            (v: any) => ({
              id: v.id,
              vehicleNumber: v.vehicleNumber ?? "",
              assignedDriverId: v.assignedDriverId ?? null,
            })
          );
          const all: Vehicle[] = (allRes.data.items ?? []).map((v: any) => ({
            id: v.id,
            vehicleNumber: v.vehicleNumber ?? "",
            assignedDriverId: v.assignedDriverId ?? null,
          }));
          const mine = all.filter(
            (v) => v.assignedDriverId === selectedDriver.id
          );
          setVehicles(dedupeById([...mine, ...available]));
        } else {
          const [availableRes, allRes] = await Promise.all([
            api.get("/admin/petrocards", {
              params: {
                available: true,
                search: debouncedCardSearch,
                page: 1,
                pageSize: 50,
              },
            }),
            api.get("/admin/petrocards", {
              params: { search: "", page: 1, pageSize: 200 },
            }),
          ]);
          const norm = (c: any): PetroCard => ({
            id: c.id,
            cardNumber: c.cardNumber ?? "",
            assignedToId:
              c.assignedToDriverId ??
              c.issuedToDriverId ??
              c.assignedToId ??
              null,
          });
          const available: PetroCard[] = (
            availableRes.data.items ??
            availableRes.data.cards ??
            []
          ).map(norm);
          const all: PetroCard[] = (
            allRes.data.items ??
            allRes.data.cards ??
            []
          ).map(norm);
          const mine = all.filter((c) => c.assignedToId === selectedDriver.id);
          setCards(dedupeById([...mine, ...available]));
        }
      } catch (e: any) {
        toast.error(e?.response?.data?.message ?? "Failed to load.");
      } finally {
        setLoading(false);
      }
    })();
  }, [tab, selectedDriver, debouncedVehicleSearch, debouncedCardSearch]);

  /* ------------ Actions ------------ */
  async function assignVehicle(vehicleId: number) {
    if (!selectedDriver) return toast.error("Select a driver first.");

    const ok = await confirm({
      title: "Assign vehicle?",
      message: "Are you sure you want to assign this vehicle to the driver?",
      confirmText: "Assign",
    });
    if (!ok) return;

    try {
      await api.post("/admin/assignments/vehicle", {
        vehicleId,
        userId: selectedDriver.id,
      });
      toast.success("Vehicle assigned");
      setSelectedDriver({ ...selectedDriver });
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Assign failed");
    }
  }

  async function deassignVehicle(vehicleId: number) {
    const ok = await confirm({
      title: "Unassign vehicle?",
      message: "This vehicle will no longer belong to the driver.",
      confirmText: "Unassign",
    });
    if (!ok) return;

    try {
      await api.delete(`/admin/assignments/vehicle/${vehicleId}`);
      toast.success("Vehicle de-assigned");
      if (selectedDriver) setSelectedDriver({ ...selectedDriver });
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "De-assign failed");
    }
  }

  async function assignCard(cardId: number) {
    if (!selectedDriver) return toast.error("Select a driver first.");

    const ok = await confirm({
      title: "Assign card?",
      message: "Are you sure you want to assign this card to the driver?",
      confirmText: "Assign",
    });
    if (!ok) return;
    try {
      await api.post("/admin/assignments/petrocard", {
        cardId,
        userId: selectedDriver.id,
      });
      toast.success("Card assigned");
      setSelectedDriver({ ...selectedDriver });
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Assign failed");
    }
  }

  async function deassignCard(cardId: number) {
    const ok = await confirm({
      title: "Unassign card?",
      message: "This card will no longer belong to the driver.",
      confirmText: "Unassign",
    });
    if (!ok) return;

    try {
      await api.delete(`/admin/assignments/petrocard/${cardId}`);
      toast.success("Card un-assigned");
      if (selectedDriver) setSelectedDriver({ ...selectedDriver });
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Un-assign failed");
    }
  }

  /* ------------ UI ------------ */
  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-xl font-semibold">Assignments</h1>

        <div className="inline-flex rounded bg-gray-100 p-1 w-max">
          <button
            className={`px-3 py-1 rounded text-sm ${
              tab === "vehicles" ? "bg-white shadow" : "text-gray-600"
            }`}
            onClick={() => setTab("vehicles")}
          >
            Vehicles
          </button>
          <button
            className={`px-3 py-1 rounded text-sm ${
              tab === "cards" ? "bg-white shadow" : "text-gray-600"
            }`}
            onClick={() => setTab("cards")}
          >
            Petro Cards
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Left: Driver picker */}
        <aside className="lg:col-span-1">
          <div className="border rounded-lg overflow-hidden">
            <div className="p-3 border-b bg-gray-50">
              <div className="text-sm font-medium">Select Driver</div>
              <input
                value={driverSearch}
                onChange={(e) => setDriverSearch(e.target.value)}
                placeholder="Search by name / code / store"
                className="mt-2 w-full border rounded px-3 py-2"
              />
            </div>

            <div className="max-h-[45vw] sm:max-h-[35vw] lg:max-h-[28vw] overflow-y-auto">
              {drivers.length === 0 ? (
                <div className="p-4 text-sm text-gray-500">No drivers</div>
              ) : (
                <ul className="divide-y">
                  {drivers.map((d) => (
                    <li key={d.id}>
                      <button
                        onClick={() => setSelectedDriver(d)}
                        className={`w-full text-left px-3 py-2 hover:bg-gray-50 ${
                          selectedDriver?.id === d.id ? "bg-gray-100" : ""
                        }`}
                      >
                        <div className="font-medium text-sm leading-5">
                          {d.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          {d.empCode ?? "—"} · {d.storeCode ?? "—"}
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </aside>

        {/* Right: Results */}
        <section className="lg:col-span-2">
          <div className="border rounded-lg overflow-hidden">
            {/* Right panel header (sticky) */}
            <div className="p-3 border-b bg-white sticky top-0 z-10">
              {!selectedDriver ? (
                <div className="text-sm text-gray-500">
                  Pick a driver to manage assignments.
                </div>
              ) : (
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                  <div className="font-semibold">
                    {tab === "vehicles" ? "Vehicles" : "Petro Cards"} ·{" "}
                    {selectedDriver.name}
                  </div>
                  <div className="flex gap-2">
                    {tab === "vehicles" ? (
                      <input
                        value={vehicleSearch}
                        onChange={(e) => setVehicleSearch(e.target.value)}
                        placeholder="Search vehicle number…"
                        className="w-full md:w-72 border rounded px-3 py-2"
                      />
                    ) : (
                      <input
                        value={cardSearch}
                        onChange={(e) => setCardSearch(e.target.value)}
                        placeholder="Search card number…"
                        className="w-full md:w-72 border rounded px-3 py-2"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Scrollable content area with height in vw */}
            <div className="h-[60vw] sm:h-[45vw] lg:h-[32vw] overflow-y-auto">
              {!selectedDriver ? (
                <div className="p-6 text-gray-500">No driver selected.</div>
              ) : loading ? (
                <TableSkeleton />
              ) : tab === "vehicles" ? (
                <ResponsiveTable
                  columns={[
                    { key: "id", label: "#" },
                    { key: "vehicleNumber", label: "Vehicle Number" },
                    { key: "status", label: "Status" },
                    {
                      key: "actions",
                      label: "Actions",
                      align: "right",
                      width: "w-48",
                    },
                  ]}
                >
                  {vPaged.length === 0 ? (
                    <EmptyRow colSpan={4} text="No vehicles found" />
                  ) : (
                    vPaged.map((v, idx) => {
                      const assigned = v.assignedDriverId === selectedDriver.id;
                      const statusClass = assigned
                        ? "bg-blue-100 text-blue-700"
                        : v.assignedDriverId
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-green-100 text-green-700";
                      const statusLabel = assigned
                        ? "Assigned to this driver"
                        : v.assignedDriverId
                        ? "Assigned"
                        : "Available";
                      return (
                        <tr
                          key={v.id}
                          className={idx % 2 ? "bg-white" : "bg-gray-50/30"}
                        >
                          <Td>{v.id}</Td>
                          <Td>
                            <span className="font-medium">
                              {v.vehicleNumber || "—"}
                            </span>
                          </Td>
                          <Td>
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-full ${statusClass}`}
                            >
                              {statusLabel}
                            </span>
                          </Td>
                          <Td className="text-right">
                            <div className="inline-flex items-center gap-2">
                              {!v.assignedDriverId && (
                                <button
                                  className="px-3 py-1 rounded bg-black text-white"
                                  onClick={() => assignVehicle(v.id)}
                                >
                                  Assign
                                </button>
                              )}
                              {assigned && (
                                <button
                                  className="px-3 py-1 rounded bg-red-600 text-white"
                                  onClick={() => deassignVehicle(v.id)}
                                >
                                  Un-assign
                                </button>
                              )}
                            </div>
                          </Td>
                        </tr>
                      );
                    })
                  )}
                </ResponsiveTable>
              ) : (
                <ResponsiveTable
                  columns={[
                    { key: "id", label: "#" },
                    { key: "cardNumber", label: "Card Number" },
                    { key: "status", label: "Status" },
                    {
                      key: "actions",
                      label: "",
                      align: "right",
                      width: "w-48",
                    },
                  ]}
                >
                  {cPaged.length === 0 ? (
                    <EmptyRow colSpan={4} text="No cards found" />
                  ) : (
                    cPaged.map((c, idx) => {
                      const assigned = c.assignedToId === selectedDriver.id;
                      const statusClass = assigned
                        ? "bg-blue-100 text-blue-700"
                        : c.assignedToId
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-green-100 text-green-700";
                      const statusLabel = assigned
                        ? "Assigned to this driver"
                        : c.assignedToId
                        ? "Assigned"
                        : "Available";
                      return (
                        <tr
                          key={c.id}
                          className={idx % 2 ? "bg-white" : "bg-gray-50/30"}
                        >
                          <Td>{c.id}</Td>
                          <Td>
                            <span className="font-medium">
                              {c.cardNumber || "—"}
                            </span>
                          </Td>
                          <Td>
                            <span
                              className={`text-[11px] px-2 py-0.5 rounded-full ${statusClass}`}
                            >
                              {statusLabel}
                            </span>
                          </Td>
                          <Td className="text-right">
                            <div className="inline-flex items-center gap-2">
                              {!c.assignedToId && (
                                <button
                                  className="px-3 py-1 rounded bg-black text-white"
                                  onClick={() => assignCard(c.id)}
                                >
                                  Assign
                                </button>
                              )}
                              {assigned && (
                                <button
                                  className="px-3 py-1 rounded bg-red-600 text-white"
                                  onClick={() => deassignCard(c.id)}
                                >
                                  Un-assign
                                </button>
                              )}
                            </div>
                          </Td>
                        </tr>
                      );
                    })
                  )}
                </ResponsiveTable>
              )}
            </div>

            {/* Footer pagination (sticky) */}
            {selectedDriver && (
              <div className="p-2 border-t bg-white sticky bottom-0">
                {tab === "vehicles" ? (
                  <Pager
                    page={vPage}
                    total={vTotal}
                    pageSize={PAGE_SIZE}
                    onPrev={() => setVPage((p) => Math.max(1, p - 1))}
                    onNext={() =>
                      setVPage((p) => (p * PAGE_SIZE < vTotal ? p + 1 : p))
                    }
                  />
                ) : (
                  <Pager
                    page={cPage}
                    total={cTotal}
                    pageSize={PAGE_SIZE}
                    onPrev={() => setCPage((p) => Math.max(1, p - 1))}
                    onNext={() =>
                      setCPage((p) => (p * PAGE_SIZE < cTotal ? p + 1 : p))
                    }
                  />
                )}
              </div>
            )}
          </div>
        </section>
      </div>

      {ConfirmDialog}
    </div>
  );
}

/* ===================== Reusable bits ===================== */

function ResponsiveTable({
  columns,
  children,
}: {
  columns: {
    key: string;
    label: string;
    align?: "left" | "right";
    width?: string;
  }[];
  children: React.ReactNode;
}) {
  return (
    <div className="relative max-h-[65vh] overflow-y-auto overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className={[
                  "px-3 py-2 text-xs font-semibold uppercase tracking-wide",
                  c.align === "right" ? "text-right" : "text-left",
                  c.width ?? "",
                  // make it sticky:
                  "sticky top-0 z-10 bg-black text-white",
                  // optional: add a subtle divider shadow so it reads as an overlay
                  "shadow-sm",
                ].join(" ")}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>

        <tbody className="bg-white">{children}</tbody>
      </table>
    </div>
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

function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-8 text-center text-gray-500">
        {text}
      </td>
    </tr>
  );
}

function Pager({
  page,
  total,
  pageSize,
  onPrev,
  onNext,
}: {
  page: number;
  total: number;
  pageSize: number;
  onPrev: () => void;
  onNext: () => void;
}) {
  const from = Math.min((page - 1) * pageSize + 1, Math.max(total, 1));
  const to = Math.min(page * pageSize, total);
  const canPrev = page > 1;
  const canNext = page * pageSize < total;

  return (
    <div className="flex items-center justify-end gap-2">
      <span className="text-sm text-gray-500">
        {total === 0 ? "0–0 of 0" : `${from}–${to} of ${total}`}
      </span>
      <button
        className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
        onClick={onPrev}
        disabled={!canPrev}
      >
        Prev
      </button>
      <div className="px-2 text-sm">Page {page}</div>
      <button
        className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
        onClick={onNext}
        disabled={!canNext}
      >
        Next
      </button>
    </div>
  );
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

/* ------------ helpers ------------ */
function useDebounce<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

function dedupeById<T extends { id: number }>(arr: T[]): T[] {
  const seen = new Set<number>();
  const out: T[] = [];
  for (const item of arr) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      out.push(item);
    }
  }
  return out;
}

function TableSkeleton({
  rows = 8,
  cols = 4,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div className="p-4">
      <div className="animate-pulse space-y-2">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid grid-cols-12 gap-2">
            {Array.from({ length: cols }).map((_, c) => (
              <div
                key={c}
                className="h-4 bg-gray-200 rounded col-span-3 sm:col-span-2"
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
