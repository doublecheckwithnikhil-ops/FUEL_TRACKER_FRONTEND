import React, { useState, useEffect } from "react";
import { BsFuelPumpFill } from "react-icons/bs";
import { FaLocationDot } from "react-icons/fa6";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/axios";
import toast from "react-hot-toast";
import {
  type ColumnDef,
  createColumnHelper,
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  flexRender,
} from "@tanstack/react-table";
import { BsSearch } from "react-icons/bs";

export interface FuelEntry {
  id: number;
  location: string;
  vehicle: { vehicleNumber: string };
  driver: { name: string };
  petroCard?: { cardNumber: string };
  billNumber: string;
  quantity: number;
  ratePerLitre: number;
  amount: number;
  odometerReading: number;
}

interface FuelEntryPageProps {
  entries: FuelEntry[];
  setEntries: React.Dispatch<React.SetStateAction<FuelEntry[]>>;
}

const FuelEntryPage: React.FC<FuelEntryPageProps> = ({
  entries,
  setEntries,
}) => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [globalFilter, setGlobalFilter] = useState("");

  // Fetch submitted entries
  useEffect(() => {
    const fetchEntries = async () => {
      try {
        const res = await api.get("/my-entries");
        setEntries(res.data.data);
      } catch (err) {
        console.error("Error fetching fuel entries", err);
      } finally {
        setLoading(false);
      }
    };
    fetchEntries();
  }, []);

  // Table columns
  const columnHelper = createColumnHelper<FuelEntry>();
  const columns: ColumnDef<FuelEntry, any>[] = [
    columnHelper.accessor("id", {
      header: "ID",
      cell: (info) => info.getValue(),
    }),
    columnHelper.accessor("vehicle.vehicleNumber", {
      header: "Truck",
      cell: (info) => info.getValue() ?? "-",
    }),
    columnHelper.accessor("petroCard.cardNumber", {
      header: "Fuel Card",
      cell: (info) => info.getValue() ?? "-",
    }),
    columnHelper.accessor("billNumber", { header: "Bill No" }),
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
    globalFilterFn: "includesString",
  });

  return (
    <div className="p-4 sm:p-6 flex-1">
      <h2 className="text-xl sm:text-2xl font-semibold mb-4 flex items-center gap-2">
        <BsFuelPumpFill /> My Fuel Entries
      </h2>

      {/* 🔍 Global Search */}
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

      {/* 📋 Table */}
      <div className="overflow-x-auto rounded-lg shadow">
        <table className="min-w-full border border-gray-200">
          <thead className="bg-black text-white text-sm sm:text-base">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className="px-2 sm:px-4 py-2 text-left font-semibold"
                  >
                    {flexRender(
                      header.column.columnDef.header,
                      header.getContext()
                    )}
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
                  className="border-t border-gray-200 hover:bg-gray-100 transition"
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

export default FuelEntryPage;
