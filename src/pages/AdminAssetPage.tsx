import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { api } from "../api/axios";
import { FaAngleDown } from "react-icons/fa";

/* ===================== Types ===================== */
type Vehicle = {
  id: number;
  vehicleNumber: string;
  size?: string | null;
  tankSize?: string | null;
  owner?: string | null;
  ownType?: "OWNED" | "RENTED" | null;
  modelNumber?: string | null;
  fuelType?: string | null;
  assignedDriverId: number | null;
};

type VehicleForm = {
  id?: number;
  vehicleNumber: string;
  size: string;
  tankSize: string;
  owner: string;
  ownType: "OWNED" | "RENTED" | "";
  modelNumber: string;
  fuelType: string;
};

type Card = {
  id: number;
  cardNumber: string;
  wallet: string; // "IOCL" | "HPCL"
  issuedToDriverId: number | null;
};

type CardForm = {
  id?: number;
  cardNumber: string;
  wallet: string;
};

/* ===================== Page ===================== */
export default function AdminAssetsPage() {
  const [tab, setTab] = useState<"vehicles" | "cards">("vehicles");

  // list state
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [loading, setLoading] = useState(false);

  // wallet filter (Cards tab)
  const [wallet, setWallet] = useState<"" | "IOCL" | "HPCL">("");

  // data
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vTotal, setVTotal] = useState(0);

  const [cards, setCards] = useState<Card[]>([]);
  const [cTotal, setCTotal] = useState(0);

  // modals
  const [vehicleOpen, setVehicleOpen] = useState(false);
  const [cardOpen, setCardOpen] = useState(false);

  // forms
  const [vForm, setVForm] = useState<VehicleForm>(initVehicleForm());
  const [cForm, setCForm] = useState<CardForm>({
    cardNumber: "",
    wallet: "IOCL",
  });

  const { confirm, ConfirmDialog } = useConfirm();

  const debouncedSearch = useDebounce(search, 300);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        if (tab === "vehicles") {
          const { data } = await api.get("/admin/vehicles", {
            params: { search: debouncedSearch, page, pageSize },
          });
          setVehicles(data.items ?? []);
          setVTotal(data.total ?? 0);
        } else {
          const { data } = await api.get("/admin/petrocards", {
            params: {
              search: debouncedSearch,
              wallet: wallet || undefined,
              page,
              pageSize,
            },
          });
          setCards(data.items ?? []);
          setCTotal(data.total ?? 0);
        }
      } catch (e: any) {
        toast.error(e?.response?.data?.message ?? "Failed to load");
      } finally {
        setLoading(false);
      }
    })();
  }, [tab, debouncedSearch, page, pageSize, wallet]);

  // reset pagination when filters change tab/wallet
  useEffect(() => {
    setPage(1);
  }, [tab, wallet]);

  const total = tab === "vehicles" ? vTotal : cTotal;
  const canPrev = page > 1;
  const canNext = page * pageSize < total;

  // under forms:
  const [vErrors, setVErrors] = useState<Record<string, string>>({});
  const [cErrors, setCErrors] = useState<Record<string, string>>({});

  /* ===================== Handlers ===================== */
  function openCreateVehicle() {
    setVForm(initVehicleForm());
    setVErrors({});
    setVehicleOpen(true);
  }
  function openEditVehicle(v: Vehicle) {
    setVErrors({});
    setVForm({
      id: v.id,
      vehicleNumber: v.vehicleNumber ?? "",
      size: v.size ?? "",
      tankSize: v.tankSize ?? "",
      owner: v.owner ?? "",
      ownType: (v.ownType as any) ?? "",
      modelNumber: v.modelNumber ?? "",
      fuelType: v.fuelType ?? "",
    });
    setVehicleOpen(true);
  }
  async function saveVehicle() {
    const nextForm: VehicleForm = {
      ...vForm,
      vehicleNumber: vForm.vehicleNumber ?? "",
      size: vForm.size ?? "",
      tankSize: vForm.tankSize ?? "",
      owner: vForm.owner ?? "",
      ownType: vForm.ownType ?? "",
      modelNumber: vForm.modelNumber ?? "",
      fuelType: vForm.fuelType ?? "",
    };
    const errs = validateVehicle(nextForm);
    setVErrors(errs);
    if (Object.keys(errs).length) {
      toast.error("Please fill all required fields.");
      return;
    }

    const payload = {
      vehicleNumber: nextForm.vehicleNumber.trim(),
      size: nextForm.size.trim(),
      tankSize: nextForm.tankSize.trim(),
      owner: nextForm.owner.trim(),
      ownType: nextForm.ownType,
      modelNumber: nextForm.modelNumber.trim(),
      fuelType: nextForm.fuelType.trim(),
    };

    const ok = await confirm({
      title: vForm.id ? "Update vehicle?" : "Create vehicle?",
      message: vForm.id
        ? `Save changes to ${payload.vehicleNumber}?`
        : `Add vehicle ${payload.vehicleNumber}?`,
      confirmText: vForm.id ? "Update" : "Create",
    });
    if (!ok) return;

    try {
      if (vForm.id) {
        await api.put(`/admin/vehicles/${vForm.id}`, payload);
        toast.success("Vehicle updated");
      } else {
        await api.post(`/admin/vehicles`, payload);
        toast.success("Vehicle created");
      }
      setVehicleOpen(false);
      const { data } = await api.get("/admin/vehicles", {
        params: { search: debouncedSearch, page, pageSize },
      });
      setVehicles(data.items ?? []);
      setVTotal(data.total ?? 0);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Save failed");
    }
  }

  async function deleteVehicle(id: number) {
    const ok = await confirm({
      title: "Delete vehicle?",
      message: "This cannot be undone.",
      confirmText: "Delete",
    });
    if (!ok) return;

    try {
      await api.delete(`/admin/vehicles/${id}`);
      toast.success("Vehicle deleted");
      const { data } = await api.get("/admin/vehicles", {
        params: { search: debouncedSearch, page, pageSize },
      });
      setVehicles(data.items ?? []);
      setVTotal(data.total ?? 0);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Delete failed");
    }
  }

  async function saveCard() {
    const nextForm: CardForm = {
      ...cForm,
      cardNumber: cForm.cardNumber ?? "",
      wallet: cForm.wallet ?? "",
    };
    const errs = validateCard(nextForm);
    setCErrors(errs);
    if (Object.keys(errs).length) {
      toast.error("Please fill all required fields.");
      return;
    }

    const ok = await confirm({
      title: cForm.id ? "Update card?" : "Create card?",
      message: cForm.id
        ? `Save changes to ${nextForm.cardNumber}?`
        : `Add card ${nextForm.cardNumber}?`,
      confirmText: cForm.id ? "Update" : "Create",
    });
    if (!ok) return;

    try {
      if (cForm.id) {
        await api.put(`/admin/petrocards/${cForm.id}`, {
          cardNumber: cForm.cardNumber.trim(),
          wallet: cForm.wallet,
        });
        toast.success("Card updated");
      } else {
        await api.post(`/admin/petrocards`, {
          cardNumber: cForm.cardNumber.trim(),
          wallet: cForm.wallet,
        });
        toast.success("Card created");
      }
      setCardOpen(false);
      const { data } = await api.get("/admin/petrocards", {
        params: {
          search: debouncedSearch,
          wallet: wallet || undefined,
          page,
          pageSize,
        },
      });
      setCards(data.items ?? []);
      setCTotal(data.total ?? 0);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Save failed");
    }
  }

  async function deleteCard(id: number) {
    const ok = await confirm({
      title: "Delete card?",
      message: "This cannot be undone.",
      confirmText: "Delete",
    });
    if (!ok) return;

    try {
      await api.delete(`/admin/petrocards/${id}`);
      toast.success("Card deleted");
      const { data } = await api.get("/admin/petrocards", {
        params: {
          search: debouncedSearch,
          wallet: wallet || undefined,
          page,
          pageSize,
        },
      });
      setCards(data.items ?? []);
      setCTotal(data.total ?? 0);
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? "Delete failed");
    }
  }

  function openCreateCard() {
    setCErrors({});
    setCForm({ id: undefined, cardNumber: "", wallet: "IOCL" });
    setCardOpen(true);
  }
  function openEditCard(c: Card) {
    setCErrors({});
    setCForm({
      id: c.id,
      cardNumber: c.cardNumber,
      wallet: c.wallet || "IOCL",
    });
    setCardOpen(true);
  }

  function validateVehicle(f: VehicleForm) {
    const errors: Record<string, string> = {};
    if (!f.vehicleNumber?.trim()) errors.vehicleNumber = "Required";
    if (!f.size?.trim()) errors.size = "Required";
    if (!f.tankSize?.trim()) errors.tankSize = "Required";
    if (!f.owner?.trim()) errors.owner = "Required";
    if (!f.ownType) errors.ownType = "Required";
    if (!f.modelNumber?.trim()) errors.modelNumber = "Required";
    if (!f.fuelType?.trim()) errors.fuelType = "Required";
    return errors;
  }

  function validateCard(f: CardForm) {
    const errors: Record<string, string> = {};
    if (!f.cardNumber?.trim()) errors.cardNumber = "Required";
    if (!f.wallet?.trim()) errors.wallet = "Required";
    return errors;
  }

  // const vehicleInvalid = !!Object.keys(
  //   validateVehicle({
  //     ...vForm,
  //     vehicleNumber: vForm.vehicleNumber ?? "",
  //     size: vForm.size ?? "",
  //     tankSize: vForm.tankSize ?? "",
  //     owner: vForm.owner ?? "",
  //     ownType: vForm.ownType ?? "",
  //     modelNumber: vForm.modelNumber ?? "",
  //     fuelType: vForm.fuelType ?? "",
  //   })
  // ).length;

  // const cardInvalid = !!Object.keys(
  //   validateCard({
  //     ...cForm,
  //     cardNumber: cForm.cardNumber ?? "",
  //     wallet: cForm.wallet ?? "",
  //   })
  // ).length;

  /* ===================== UI ===================== */
  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold">Assets</h1>
          <div className="flex rounded bg-gray-100 p-1">
            <TabButton
              active={tab === "vehicles"}
              onClick={() => setTab("vehicles")}
            >
              Vehicles
            </TabButton>
            <TabButton active={tab === "cards"} onClick={() => setTab("cards")}>
              Petro Cards
            </TabButton>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === "cards" && (
            <WalletSelect
              value={wallet}
              onChange={(v) => setWallet(v as any)}
            />
          )}
          <input
            className="border rounded px-3 py-2 w-64"
            placeholder={`Search ${
              tab === "vehicles" ? "vehicle number" : "card number"
            }…`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {tab === "vehicles" ? (
            <PrimaryBtn onClick={openCreateVehicle}>Create Vehicle</PrimaryBtn>
          ) : (
            <PrimaryBtn onClick={openCreateCard}>Create Card</PrimaryBtn>
          )}
        </div>
      </div>

      {/* Table */}
      <TableFrame>
        {tab === "vehicles" ? (
          <TableVehicles
            items={vehicles}
            loading={loading}
            onEdit={openEditVehicle}
            onDelete={deleteVehicle}
          />
        ) : (
          <TableCards
            items={cards}
            loading={loading}
            onEdit={openEditCard}
            onDelete={deleteCard}
          />
        )}
      </TableFrame>

      {/* Pagination */}
      <div className="flex items-center justify-end gap-2">
        <span className="text-sm text-gray-500">{total} total</span>
        <button
          className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
          disabled={!canPrev}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Prev
        </button>
        <div className="px-2 text-sm">Page {page}</div>
        <button
          className="px-3 py-1 rounded bg-gray-200 disabled:opacity-50"
          disabled={!canNext}
          onClick={() => setPage((p) => p + 1)}
        >
          Next
        </button>
      </div>

      {/* Modals */}
      <Modal
        open={vehicleOpen}
        onClose={() => {
          setVehicleOpen(false);
          setVErrors({});
        }}
        title={vForm.id ? "Edit Vehicle" : "Create Vehicle"}
      >
        <div className="space-y-3">
          <Field label="Vehicle Number">
            <input
              required
              className={`w-full border rounded px-3 py-2 ${
                vErrors.vehicleNumber ? "border-red-500" : ""
              }`}
              value={vForm.vehicleNumber}
              onChange={(e) => {
                setVForm((f) => ({ ...f, vehicleNumber: e.target.value }));
                if (vErrors.vehicleNumber)
                  setVErrors((x) => ({ ...x, vehicleNumber: "" }));
              }}
            />
            {vErrors.vehicleNumber && (
              <p className="text-xs text-red-600 mt-1">
                {vErrors.vehicleNumber}
              </p>
            )}
          </Field>

          <div className="grid md:grid-cols-2 gap-3">
            <Field label="Size">
              <input
                required
                className={`w-full border rounded px-3 py-2 ${
                  vErrors.size ? "border-red-500" : ""
                }`}
                value={vForm.size ?? ""}
                onChange={(e) => {
                  setVForm((f) => ({ ...f, size: e.target.value }));
                  if (vErrors.size) setVErrors((x) => ({ ...x, size: "" }));
                }}
              />
              {vErrors.size && (
                <p className="text-xs text-red-600 mt-1">{vErrors.size}</p>
              )}
            </Field>
            <Field label="Tank Size (free text)">
              <input
                className={`w-full border rounded px-3 py-2 ${
                  vErrors.tankSize ? "border-red-500" : ""
                }`}
                placeholder="e.g. 60 L"
                required
                value={vForm.tankSize ?? ""}
                onChange={(e) => {
                  setVForm((f) => ({ ...f, tankSize: e.target.value }));
                  if (vErrors.tankSize)
                    setVErrors((x) => ({ ...x, tankSize: "" }));
                }}
              />
              {vErrors.tankSize && (
                <p className="text-xs text-red-600 mt-1">{vErrors.tankSize}</p>
              )}
            </Field>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <Field label="Owner">
              <input
                className={`w-full border rounded px-3 py-2 ${
                  vErrors.owner ? "border-red-500" : ""
                }`}
                value={vForm.owner ?? ""}
                required
                onChange={(e) => {
                  setVForm((f) => ({ ...f, owner: e.target.value }));
                  if (vErrors.owner) setVErrors((x) => ({ ...x, owner: "" }));
                }}
              />
              {vErrors.owner && (
                <p className="text-xs text-red-600 mt-1">{vErrors.owner}</p>
              )}
            </Field>
            <Field label="Own Type">
              <select
                required
                className={`w-full border rounded px-3 py-2 ${
                  vErrors.ownType ? "border-red-500" : ""
                }`}
                value={vForm.ownType ?? ""}
                onChange={(e) => {
                  setVForm((f) => ({ ...f, ownType: e.target.value as any }));
                  if (vErrors.ownType)
                    setVErrors((x) => ({ ...x, ownType: "" }));
                }}
              >
                <option value="">— Select —</option>
                <option value="OWNED">OWNED</option>
                <option value="RENTED">RENTED</option>
              </select>
              {vErrors.ownType && (
                <p className="text-xs text-red-600 mt-1">{vErrors.ownType}</p>
              )}
            </Field>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <Field label="Model Number">
              <input
                className={`w-full border rounded px-3 py-2 ${
                  vErrors.modelNumber ? "border-red-500" : ""
                }`}
                value={vForm.modelNumber ?? ""}
                required
                onChange={(e) => {
                  setVForm((f) => ({ ...f, modelNumber: e.target.value }));
                  if (vErrors.modelNumber)
                    setVErrors((x) => ({ ...x, modelNumber: "" }));
                }}
              />
              {vErrors.modelNumber && (
                <p className="text-xs text-red-600 mt-1">
                  {vErrors.modelNumber}
                </p>
              )}
            </Field>
            <Field label="Fuel Type">
              <input
                className={`w-full border rounded px-3 py-2 ${
                  vErrors.fuelType ? "border-red-500" : ""
                }`}
                placeholder="Diesel / Petrol / CNG / EV"
                value={vForm.fuelType ?? ""}
                onChange={(e) => {
                  setVForm((f) => ({ ...f, fuelType: e.target.value }));
                  if (vErrors.fuelType)
                    setVErrors((x) => ({ ...x, fuelType: "" }));
                }}
              />
              {vErrors.fuelType && (
                <p className="text-xs text-red-600 mt-1">{vErrors.fuelType}</p>
              )}
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              className="px-3 py-2 rounded bg-gray-200"
              onClick={() => setVehicleOpen(false)}
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.98 }}
              className="px-3 py-2 rounded bg-black text-white"
              onClick={saveVehicle}
            >
              {vForm.id ? "Update" : "Create"}
            </motion.button>
          </div>
        </div>
      </Modal>

      <Modal
        open={cardOpen}
        onClose={() => {
          setCardOpen(false);
          setCErrors({});
        }}
        title={cForm.id ? "Edit Card" : "Create Card"}
      >
        <div className="space-y-3">
          <Field label="Card Number">
            <input
              className={`w-full border rounded px-3 py-2 ${
                cErrors.cardNumber ? "border-red-500" : ""
              }`}
              value={cForm.cardNumber}
              required
              onChange={(e) => {
                setCForm((f) => ({ ...f, cardNumber: e.target.value }));
                if (cErrors.cardNumber)
                  setCErrors((x) => ({ ...x, cardNumber: "" }));
              }}
            />
            {cErrors.cardNumber && (
              <p className="text-xs text-red-600 mt-1">{cErrors.cardNumber}</p>
            )}
          </Field>
          <Field label="Wallet">
            <select
              className={`w-full border rounded px-3 py-2 ${
                cErrors.wallet ? "border-red-500" : ""
              }`}
              value={cForm.wallet}
              onChange={(e) => {
                setCForm((f) => ({ ...f, wallet: e.target.value }));
                if (cErrors.wallet) setCErrors((x) => ({ ...x, wallet: "" }));
              }}
            >
              <option value="IOCL">IOCL</option>
              <option value="HPCL">HPCL</option>
            </select>
            {cErrors.wallet && (
              <p className="text-xs text-red-600 mt-1">{cErrors.wallet}</p>
            )}
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <button
              className="px-3 py-2 rounded bg-gray-200"
              onClick={() => setCardOpen(false)}
            >
              Cancel
            </button>
            <motion.button
              whileTap={{ scale: 0.98 }}
              className="px-3 py-2 rounded bg-black text-white"
              onClick={saveCard}
            >
              {cForm.id ? "Update" : "Create"}
            </motion.button>
          </div>
        </div>
      </Modal>

      {ConfirmDialog}
    </div>
  );
}

/* ===================== Subcomponents ===================== */
function TableFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="border rounded overflow-hidden">
      {/* fixed height table container that scrolls vertically */}
      <div className="h-[65vh] overflow-y-auto overscroll-contain">
        {children}
      </div>
    </div>
  );
}

function TableVehicles({
  items,
  loading,
  onEdit,
  onDelete,
}: {
  items: Vehicle[];
  loading: boolean;
  onEdit: (v: Vehicle) => void;
  onDelete: (id: number) => void;
}) {
  if (loading) return <TableSkeleton cols={9} />;
  if (!items.length) return <EmptyTable text="No vehicles found" />;

  return (
    <div className="min-w-full">
      <table className="w-full min-w-[1000px] text-sm">
        <thead className="sticky top-0 z-10 bg-black text-white">
          <tr>
            <Th>Vehicle No</Th>
            <Th>Size</Th>
            <Th>Tank</Th>
            <Th>Owner</Th>
            <Th>Own Type</Th>
            <Th>Model</Th>
            <Th>Fuel</Th>
            <Th>Status</Th>
            <Th className="text-right pr-4">Actions</Th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {items.map((v, idx) => (
            <motion.tr
              key={v.id}
              initial={false}
              whileHover={{ scale: 1.002 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={`border-b last:border-b-0 ${
                idx % 2 === 0 ? "bg-white" : "bg-gray-50"
              }`}
            >
              <Td className="font-medium whitespace-nowrap">
                {v.vehicleNumber}
              </Td>
              <Td className="whitespace-nowrap">{v.size || "—"}</Td>
              <Td className="whitespace-nowrap">{v.tankSize || "—"}</Td>
              <Td className="whitespace-nowrap">{v.owner || "—"}</Td>
              <Td className="whitespace-nowrap">{v.ownType || "—"}</Td>
              <Td className="whitespace-nowrap">{v.modelNumber || "—"}</Td>
              <Td className="whitespace-nowrap">{v.fuelType || "—"}</Td>
              <Td className="whitespace-nowrap">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    v.assignedDriverId
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {v.assignedDriverId ? "Assigned" : "Available"}
                </span>
              </Td>
              <Td className="text-right pr-4 whitespace-nowrap">
                <RowActions
                  onEdit={() => onEdit(v)}
                  onDelete={() => onDelete(v.id)}
                />
              </Td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TableCards({
  items,
  loading,
  onEdit,
  onDelete,
}: {
  items: Card[];
  loading: boolean;
  onEdit: (c: Card) => void;
  onDelete: (id: number) => void;
}) {
  if (loading) return <TableSkeleton cols={4} />;
  if (!items.length) return <EmptyTable text="No petro cards found" />;

  return (
    <div className="min-w-full">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="sticky top-0 z-10 bg-black text-white">
          <tr>
            <Th>Card Number</Th>
            <Th>Wallet</Th>
            <Th>Status</Th>
            <Th className="text-right pr-4">Actions</Th>
          </tr>
        </thead>
        <tbody className="bg-white">
          {items.map((c, idx) => (
            <motion.tr
              key={c.id}
              initial={false}
              whileHover={{ scale: 1.002 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              className={`border-b last:border-b-0 ${
                idx % 2 === 0 ? "bg-white" : "bg-gray-50"
              }`}
            >
              <Td className="font-medium whitespace-nowrap">{c.cardNumber}</Td>
              <Td className="whitespace-nowrap">
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                  {c.wallet || "—"}
                </span>
              </Td>
              <Td className="whitespace-nowrap">
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    c.issuedToDriverId
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-green-100 text-green-700"
                  }`}
                >
                  {c.issuedToDriverId ? "Assigned" : "Available"}
                </span>
              </Td>
              <Td className="text-right pr-4 whitespace-nowrap">
                <RowActions
                  onEdit={() => onEdit(c)}
                  onDelete={() => onDelete(c.id)}
                />
              </Td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ===================== UI bits ===================== */
function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1 rounded ${
        active ? "bg-white shadow text-black" : "text-gray-600"
      }`}
    >
      {children}
    </button>
  );
}

function PrimaryBtn({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="px-3 py-2 rounded bg-black text-white"
    >
      {children}
    </motion.button>
  );
}

function Th({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`px-3 py-2 text-xs font-medium uppercase tracking-wide ${className}`}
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

function RowActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex justify-end gap-2 opacity-80 hover:opacity-100 transition">
      <button className="px-3 py-1 rounded bg-gray-200" onClick={onEdit}>
        Edit
      </button>
      <button
        className="px-3 py-1 rounded bg-red-600 text-white"
        onClick={onDelete}
      >
        Delete
      </button>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="text-gray-700">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function WalletSelect({
  value,
  onChange,
}: {
  value: "" | "IOCL" | "HPCL";
  onChange: (v: "" | "IOCL" | "HPCL") => void;
}) {
  const dotClass =
    value === "IOCL"
      ? "bg-amber-500"
      : value === "HPCL"
      ? "bg-sky-600"
      : "bg-gray-300";

  return (
    <div className="relative inline-flex items-center">
      {/* brand dot (left) */}
      <span
        className={`absolute left-2 h-2.5 w-2.5 rounded-full ${dotClass}`}
      />

      {/* native select */}
      <select
        className="appearance-none border rounded pl-7 pr-8 py-2 bg-white text-sm focus:ring-2 focus:ring-black focus:border-black cursor-pointer"
        value={value}
        onChange={(e) => onChange(e.target.value as any)}
      >
        <option value="">All Wallets</option>
        <option value="IOCL">IOCL</option>
        <option value="HPCL">HPCL</option>
      </select>

      {/* chevron (right) */}
      <span className="absolute right-2 pointer-events-none text-gray-400">
        <FaAngleDown />
      </span>
    </div>
  );
}

/* ===================== Modal ===================== */
function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* backdrop */}
          <div className="absolute inset-0 bg-black/30" onClick={onClose} />
          {/* dialog */}
          <motion.div
            role="dialog"
            aria-modal="true"
            className="absolute inset-0 flex items-center justify-center p-4"
            initial={{ opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 8 }}
            transition={{ type: "spring", stiffness: 300, damping: 28 }}
          >
            <div className="w-full max-w-xl rounded-lg bg-white shadow p-4">
              <div className="flex items-center justify-between pb-2">
                <h3 className="text-lg font-semibold">{title}</h3>
                <button
                  className="text-gray-500 hover:text-gray-700"
                  onClick={onClose}
                >
                  ✕
                </button>
              </div>
              {children}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ===================== Skeleton / Empty ===================== */
function TableSkeleton({ cols }: { cols: number }) {
  return (
    <div className="p-4">
      <div className="animate-pulse space-y-3">
        {Array.from({ length: 8 }).map((_, r) => (
          <div key={r} className="grid grid-cols-12 gap-2">
            {Array.from({ length: cols }).map((_, c) => (
              <div key={c} className="h-4 bg-gray-200 rounded col-span-2" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyTable({ text }: { text: string }) {
  return <div className="p-10 text-center text-gray-500 text-sm">{text}</div>;
}

/* ===================== Utils ===================== */
function useDebounce<T>(value: T, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}
function initVehicleForm(): VehicleForm {
  return {
    vehicleNumber: "",
    size: "",
    tankSize: "",
    owner: "",
    ownType: "",
    modelNumber: "",
    fuelType: "",
  };
}

function useConfirm() {
  const [state, setState] = useState<{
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

  const Dialog = (
    <Modal open={state.open} onClose={() => onClose(false)} title={state.title}>
      <p className="text-sm text-gray-600 mb-4">{state.message ?? ""}</p>
      <div className="flex justify-end gap-2">
        <button
          className="px-3 py-2 rounded bg-gray-200"
          onClick={() => onClose(false)}
        >
          {state.cancelText ?? "Cancel"}
        </button>
        <motion.button
          whileTap={{ scale: 0.98 }}
          className="px-3 py-2 rounded bg-black text-white"
          onClick={() => onClose(true)}
        >
          {state.confirmText ?? "Confirm"}
        </motion.button>
      </div>
    </Modal>
  );

  return { confirm, ConfirmDialog: Dialog };
}
