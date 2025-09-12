import React, { useEffect, useState } from "react";
import { api } from "../api/axios";
import {
  type ColumnDef,
  createColumnHelper,
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
} from "@tanstack/react-table";
import { BsSearch } from "react-icons/bs";

interface FuelEntry {
  id: number;
  vehicle: { vehicleNumber: string };
  driver: { name: string };
  petroCard?: { cardNumber: string };
  location: string;
  latitude: number;
  longitude: number;
  odometerReading: number;
  billNumber: string;
  quantity: number;
  ratePerLitre: number;
  amount: number;
  meterImg: string;
  billImg: string;
}

const AllEntriesPage: React.FC = () => {
  const [entries, setEntries] = useState<FuelEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");

  const columnHelper = createColumnHelper<FuelEntry>();

  const columns: ColumnDef<FuelEntry, any>[] = [
    columnHelper.accessor("id", {
      header: "ID",
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor("driver.name", {
      header: "Driver",
      cell: (info) => info.getValue() ?? "-",
    }),
    columnHelper.accessor("vehicle.vehicleNumber", {
      header: "Truck",
      cell: (info) => info.getValue() ?? "-",
    }),
    columnHelper.accessor("petroCard.cardNumber", {
      header: "Fuel Card",
      cell: (info) => info.getValue() ?? "-",
    }),
    columnHelper.accessor("billNumber", { header: "Bill No." }),
    columnHelper.accessor("quantity", { header: "Qty (L)" }),
    columnHelper.accessor("ratePerLitre", { header: "Rate/L" }),
    columnHelper.accessor("amount", { header: "Amount" }),
    columnHelper.accessor("odometerReading", { header: "Odometer" }),
    columnHelper.accessor("location", { header: "Location" }),
  ];

  const table = useReactTable({
    data: entries,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    globalFilterFn: "includesString",
  });

  useEffect(() => {
    const fetchEntries = async () => {
      try {
        const res = await api.get("/fuel-entry");
        setEntries(res.data.data);
      } catch (err) {
        console.error("Error fetching all entries", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEntries();
  }, []);

  return (
    <div className="p-4 sm:p-6 flex-1">
      <h2 className="text-xl sm:text-2xl font-semibold mb-4">
        All Fuel Entries
      </h2>

      {/* Global Search */}
      <div className="mb-4 flex flex-col sm:flex-row sm:items-center sm:gap-2 gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <BsSearch className="text-gray-500" />
          <input
            type="text"
            placeholder="Search..."
            value={globalFilter}
            onChange={(e) => setGlobalFilter(e.target.value)}
            className="border border-gray-300 rounded px-3 py-1 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg shadow">
        <table className="min-w-full border border-gray-200">
          <thead className="bg-black text-white text-sm sm:text-base">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-2 sm:px-4 py-2 text-left font-semibold cursor-pointer select-none"
                    onClick={header.column.getToggleSortingHandler()}
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
                    {{
                      asc: " 🔼",
                      desc: " 🔽",
                    }[header.column.getIsSorted() as string] ?? null}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody className="text-sm sm:text-base">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-4">
                  Loading...
                </td>
              </tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="text-center py-4">
                  No entries found
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-t border-gray-200 hover:bg-gray-50 transition"
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-2 sm:px-4 py-2">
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

      {/* Pagination */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 mt-4 text-sm sm:text-base">
        <button
          onClick={() => table.previousPage()}
          disabled={!table.getCanPreviousPage()}
          className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50 w-full sm:w-auto"
        >
          Previous
        </button>
        <span>
          Page {table.getState().pagination.pageIndex + 1} of{" "}
          {table.getPageCount()}
        </span>
        <button
          onClick={() => table.nextPage()}
          disabled={!table.getCanNextPage()}
          className="px-3 py-1 bg-gray-200 rounded disabled:opacity-50 w-full sm:w-auto"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default AllEntriesPage;
