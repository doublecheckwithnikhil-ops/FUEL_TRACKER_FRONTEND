import React, { useEffect, useMemo, useState } from "react";
import { BsFuelPumpFill, BsSearch } from "react-icons/bs";
import { FaRegCopy } from "react-icons/fa6";
import {
  type ColumnDef,
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { api } from "../api/axios";
// import { fileUrl } from "../utils/fileUrl";

interface FuelEntry {
  id: number;
  vehicle: { id: number; vehicleNumber: string };
  driver: { id: number; name: string };
  petroCard?: { id: number; cardNumber: string };
  location: string;
  latitude: number;
  longitude: number;
  odometerReading: number;
  billNumber: string;
  quantity: number;
  ratePerLitre: number;
  amount: number;
  meterImg?: string;
  billImg?: string;
  createdAt?: string; // ISO
}

const AllEntriesPage: React.FC = () => {
  const [entries, setEntries] = useState<FuelEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // search + filters
  const [globalFilter, setGlobalFilter] = useState("");
  const [driverFilter, setDriverFilter] = useState<string>("");
  const [truckFilter, setTruckFilter] = useState<string>("");
  const [cardFilter, setCardFilter] = useState<string>("");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");

  // image preview
  const [preview, setPreview] = useState<{ src: string; title: string } | null>(
    null
  );

  // formatting
  const fmtDate = (iso?: string) =>
    iso
      ? new Date(iso).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "-";
  const fmtINR = (n?: number) => {
    if (n === null || n === undefined) return "-";

    if (typeof n === "number" && !isNaN(n)) {
      return n.toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      });
    }

    if (typeof n === "string") {
      const parsed = Number(n);
      if (!isNaN(parsed)) {
        return parsed.toLocaleString("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: 2,
        });
      }
    }

    return "-";
  };

  const fmtNum = (n?: number | string | null) => {
    if (n === null || n === undefined) return "-";

    if (typeof n === "number" && !isNaN(n)) {
      return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
    }

    if (typeof n === "string") {
      const parsed = Number(n);
      if (!isNaN(parsed)) {
        return parsed.toLocaleString("en-IN", { maximumFractionDigits: 2 });
      }
    }

    return "-";
  };

  // fetch
  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/fuel-entry");
        setEntries(res.data.data || []);
      } catch (err) {
        console.error("Error fetching all entries", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // filter pipeline
  const filtered = useMemo(() => {
    const from = fromDate ? new Date(fromDate) : null;
    const to = toDate ? new Date(toDate + "T23:59:59") : null;
    return entries.filter((e) => {
      const byDriver = driverFilter
        ? String(e.driver?.id) === driverFilter
        : true;
      const byTruck = truckFilter
        ? String(e.vehicle?.id) === truckFilter
        : true;
      const byCard = cardFilter ? String(e.petroCard?.id) === cardFilter : true;
      const created = e.createdAt ? new Date(e.createdAt) : null;
      const byFrom = from ? (created ? created >= from : true) : true;
      const byTo = to ? (created ? created <= to : true) : true;
      return byDriver && byTruck && byCard && byFrom && byTo;
    });
  }, [entries, driverFilter, truckFilter, cardFilter, fromDate, toDate]);

  // global search
  const searched = useMemo(() => {
    const q = globalFilter.trim().toLowerCase();
    if (!q) return filtered;
    return filtered.filter((e) => {
      const fields = [
        e.id,
        e.driver?.name,
        e.vehicle?.vehicleNumber,
        e.petroCard?.cardNumber,
        e.billNumber,
        e.location,
        e.latitude,
        e.longitude,
        e.odometerReading,
        e.quantity,
        e.ratePerLitre,
        e.amount,
      ]
        .filter((v) => v !== undefined && v !== null)
        .map(String)
        .join(" ")
        .toLowerCase();
      return fields.includes(q);
    });
  }, [filtered, globalFilter]);

  // table (desktop)
  const columnHelper = createColumnHelper<FuelEntry>();
  const columns: ColumnDef<FuelEntry, any>[] = [
    columnHelper.accessor("id", {
      header: () => <span className="whitespace-nowrap">ID</span>,
      cell: (i) => i.getValue(),
    }),
    columnHelper.accessor((row) => row.createdAt, {
      id: "createdAt",
      header: "Created",
      cell: (i) => (
        <span className="whitespace-nowrap">{fmtDate(i.getValue())}</span>
      ),
    }),
    columnHelper.accessor((row) => row.driver?.name, {
      id: "driver.name",
      header: "Driver",
      cell: (i) => i.getValue() ?? "-",
    }),
    columnHelper.accessor((row) => row.vehicle?.vehicleNumber, {
      id: "vehicle.vehicleNumber",
      header: "Truck",
      cell: (i) => i.getValue() ?? "-",
    }),
    columnHelper.accessor((row) => row.petroCard?.cardNumber, {
      id: "petroCard.cardNumber",
      header: "Fuel Card",
      cell: (i) => i.getValue() ?? "-",
    }),
    columnHelper.accessor("billNumber", {
      header: "Bill No",
      cell: (i) => {
        const val = i.getValue() as string | undefined;
        return (
          <div className="flex items-center gap-2">
            <span className="font-medium">{val || "-"}</span>
            {val && (
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(val)}
                className="text-xs text-slate-600 hover:text-black"
                title="Copy bill number"
              >
                <FaRegCopy />
              </button>
            )}
          </div>
        );
      },
    }),
    columnHelper.accessor("quantity", {
      header: "Qty (L)",
      cell: (i) => fmtNum(i.getValue()),
    }),
    columnHelper.accessor("ratePerLitre", {
      header: "Rate/L",
      cell: (i) => fmtNum(i.getValue()),
    }),
    columnHelper.accessor("amount", {
      header: "Amount",
      cell: (i) => <span className="font-medium">{fmtINR(i.getValue())}</span>,
    }),
    columnHelper.accessor("odometerReading", {
      header: "Odometer",
      cell: (i) => fmtNum(i.getValue()),
    }),
    columnHelper.accessor((row) => row.location, {
      id: "location",
      header: "Location",
      cell: (info) => {
        const row = info.row.original;
        const hasAddress = (info.getValue() || "").trim().length > 0;
        const address = hasAddress
          ? info.getValue()
          : `${row.latitude}, ${row.longitude}`;
        const mapUrl = `https://www.google.com/maps?q=${row.latitude},${row.longitude}`;
        return (
          <div className="flex flex-col">
            <span className="max-w-[28ch] truncate" title={address}>
              {address}
            </span>
            <a
              href={mapUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-slate-600 hover:text-black underline mt-0.5"
            >
              View on Map
            </a>
          </div>
        );
      },
    }),
    // columnHelper.display({
    //   id: "images",
    //   header: "Images",
    //   cell: (info) => {
    //     const r = info.row.original;
    //     const bill = fileUrl(r.billImg);
    //     const meter = fileUrl(r.meterImg);
    //     return (
    //       <div className="flex items-center gap-2">
    //         {bill ? (
    //           <img
    //             src={bill}
    //             alt="Bill"
    //             className="h-10 w-10 rounded object-cover border cursor-zoom-in"
    //             onClick={() => setPreview({ src: bill, title: `Bill • #${r.billNumber}` })}
    //           />
    //         ) : (
    //           <span className="text-xs text-slate-400">No bill</span>
    //         )}
    //         {meter ? (
    //           <img
    //             src={meter}
    //             alt="Meter"
    //             className="h-10 w-10 rounded object-cover border cursor-zoom-in"
    //             onClick={() => setPreview({ src: meter, title: `Meter • ${r.odometerReading}` })}
    //           />
    //         ) : (
    //           <span className="text-xs text-slate-400">No meter</span>
    //         )}
    //       </div>
    //     );
    //   },
    // }),
  ];

  const table = useReactTable({
    data: searched,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // select options
  const drivers = useMemo(() => {
    const map = new Map<number, string>();
    entries.forEach((e) => e.driver?.id && map.set(e.driver.id, e.driver.name));
    return Array.from(map.entries());
  }, [entries]);

  const trucks = useMemo(() => {
    const map = new Map<number, string>();
    entries.forEach(
      (e) => e.vehicle?.id && map.set(e.vehicle.id, e.vehicle.vehicleNumber)
    );
    return Array.from(map.entries());
  }, [entries]);

  const cards = useMemo(() => {
    const map = new Map<number, string>();
    entries.forEach(
      (e) => e.petroCard?.id && map.set(e.petroCard.id, e.petroCard.cardNumber)
    );
    return Array.from(map.entries());
  }, [entries]);

  return (
    <div className="p-4 sm:p-6 flex-1">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-semibold flex items-center gap-2">
          <BsFuelPumpFill /> All Fuel Entries
        </h2>
      </div>

      {/* Toolbar */}
      <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 overflow-x-scroll hide-scrollbar">
        {/* Search */}
        <div className="flex items-center gap-2 bg-white border rounded px-3 py-2">
          <BsSearch className="text-gray-500" />
          <input
            type="text"
            placeholder="Search…"
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="w-full focus:outline-none text-sm sm:text-base"
          />
        </div>

        {/* Driver */}
        <select
          value={driverFilter}
          onChange={(e) => setDriverFilter(e.target.value)}
          className="bg-white border rounded px-3 py-2 text-sm sm:text-base"
        >
          <option value="">All Drivers</option>
          {drivers.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>

        {/* Truck */}
        <select
          value={truckFilter}
          onChange={(e) => setTruckFilter(e.target.value)}
          className="bg-white border rounded px-3 py-2 text-sm sm:text-base"
        >
          <option value="">All Trucks</option>
          {trucks.map(([id, num]) => (
            <option key={id} value={id}>
              {num}
            </option>
          ))}
        </select>

        {/* Card */}
        <select
          value={cardFilter}
          onChange={(e) => setCardFilter(e.target.value)}
          className="bg-white border rounded px-3 py-2 text-sm sm:text-base"
        >
          <option value="">All Fuel Cards</option>
          {cards.map(([id, num]) => (
            <option key={id} value={id}>
              {num}
            </option>
          ))}
        </select>

        {/* Date range */}
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="bg-white border rounded px-3 py-2 w-full text-sm sm:text-base"
          />
          <span className="text-slate-500">–</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="bg-white border rounded px-3 py-2 w-full text-sm sm:text-base"
          />
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto rounded-xl shadow ring-1 ring-black/5 bg-white">
        <table className="min-w-full">
          <thead className="bg-black text-white">
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort?.();
                  const dir = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      onClick={
                        canSort
                          ? header.column.getToggleSortingHandler()
                          : undefined
                      }
                      className={`px-3 sm:px-4 py-2 text-left font-semibold text-sm select-none ${
                        canSort ? "cursor-pointer hover:bg-black/80" : ""
                      }`}
                      title={canSort ? "Click to sort" : undefined}
                    >
                      <div className="flex items-center gap-1">
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                        {dir === "asc" && <span>▲</span>}
                        {dir === "desc" && <span>▼</span>}
                      </div>
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody className="divide-y divide-gray-100">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((_, j) => (
                    <td key={j} className="px-3 sm:px-4 py-3">
                      <div className="h-4 bg-slate-200 rounded w-24" />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-slate-600"
                >
                  <div className="mb-2 text-lg font-medium">
                    No entries found
                  </div>
                  <div className="text-sm">Try adjusting filters.</div>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-3 sm:px-4 py-3 align-top">
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="p-3 bg-white rounded-xl shadow ring-1 ring-black/5 animate-pulse"
            >
              <div className="h-4 bg-slate-200 rounded w-1/2 mb-2" />
              <div className="h-3 bg-slate-200 rounded w-1/3 mb-2" />
              <div className="h-3 bg-slate-200 rounded w-2/3" />
            </div>
          ))
        ) : table.getRowModel().rows.length === 0 ? (
          <div className="p-6 bg-white rounded-xl shadow ring-1 ring-black/5 text-center text-slate-600">
            <div className="mb-2 text-lg font-medium">No entries found</div>
            <div className="text-sm">Try adjusting filters.</div>
          </div>
        ) : (
          table.getRowModel().rows.map((r) => {
            const e = r.original as FuelEntry;
            const hasAddress = (e.location || "").trim().length > 0;
            const address = hasAddress
              ? e.location
              : `${e.latitude}, ${e.longitude}`;
            const mapUrl = `https://www.google.com/maps?q=${e.latitude},${e.longitude}`;
            // const bill = fileUrl(e.billImg);
            // const meter = fileUrl(e.meterImg);

            return (
              <div
                key={e.id}
                className="p-3 bg-white rounded-xl shadow ring-1 ring-black/5"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm text-slate-500">
                      {fmtDate(e.createdAt)}
                    </div>
                    <div className="font-semibold text-base truncate">
                      {e.driver?.name || "-"} •{" "}
                      {e.vehicle?.vehicleNumber || "-"}
                    </div>
                    <div className="text-sm text-slate-600 truncate">
                      Card: {e.petroCard?.cardNumber || "-"}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{fmtINR(e.amount)}</div>
                    <div className="text-xs text-slate-500">
                      Qty {fmtNum(e.quantity)} • ₹/L {fmtNum(e.ratePerLitre)}
                    </div>
                  </div>
                </div>

                <div className="mt-2 text-sm">
                  <div className="flex items-center justify-between">
                    <div className="truncate max-w-[70%]" title={address}>
                      📍 {address}
                    </div>
                    <a
                      href={mapUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-slate-600 underline"
                    >
                      Map
                    </a>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-slate-600">Bill:</span>
                    <span className="font-medium truncate">
                      {e.billNumber || "-"}
                    </span>
                    {e.billNumber && (
                      <button
                        className="text-xs text-slate-600"
                        title="Copy bill number"
                        onClick={() =>
                          navigator.clipboard.writeText(e.billNumber)
                        }
                      >
                        <FaRegCopy />
                      </button>
                    )}
                  </div>
                  <div className="mt-1 text-slate-600">
                    Odometer:{" "}
                    <span className="font-medium">
                      {fmtNum(e.odometerReading)}
                    </span>
                  </div>
                </div>

                {/* <div className="mt-3 flex items-center gap-2">
                  {bill ? (
                    <img
                      src={bill}
                      alt="Bill"
                      className="h-16 w-16 rounded object-cover border cursor-zoom-in"
                      onClick={() =>
                        setPreview({
                          src: bill,
                          title: `Bill • #${e.billNumber}`,
                        })
                      }
                    />
                  ) : (
                    <div className="h-16 w-16 rounded border flex items-center justify-center text-[10px] text-slate-400">
                      No bill
                    </div>
                  )}
                  {meter ? (
                    <img
                      src={meter}
                      alt="Meter"
                      className="h-16 w-16 rounded object-cover border cursor-zoom-in"
                      onClick={() =>
                        setPreview({
                          src: meter,
                          title: `Meter • ${e.odometerReading}`,
                        })
                      }
                    />
                  ) : (
                    <div className="h-16 w-16 rounded border flex items-center justify-center text-[10px] text-slate-400">
                      No meter
                    </div>
                  )}
                </div> */}
              </div>
            );
          })
        )}
      </div>

      {/* Footer / Pagination */}
      <div className="mt-4 flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            className="flex-1 md:flex-none px-3 py-1.5 bg-gray-200 rounded disabled:opacity-50"
          >
            Previous
          </button>
        </div>
        <div className="text-sm">
          Page <b>{table.getState().pagination.pageIndex + 1}</b> of{" "}
          <b>{table.getPageCount()}</b>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <span className="text-sm text-slate-600">Rows per page</span>
          <select
            className="border rounded px-2 py-1 flex-1 md:flex-none"
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
          >
            {[10, 20, 50].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <button
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            className="flex-1 md:flex-none px-3 py-1.5 bg-gray-200 rounded disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>

      {/* Lightbox */}
      {preview && (
        <div
          className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4"
          onClick={() => setPreview(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl max-w-3xl w-full overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <div className="font-medium">{preview.title}</div>
              <button
                className="text-slate-600 hover:text-black"
                onClick={() => setPreview(null)}
              >
                Close
              </button>
            </div>
            <div className="p-4">
              <img
                src={preview.src}
                alt="Preview image"
                className="w-full max-h-[70vh] object-contain rounded"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AllEntriesPage;
