import type { FuelEntry } from "../types/fuel";

// Unique ID generator
export const uid = () => Math.random().toString(36).slice(2, 10);

// INR formatting
export function formatINR(n: number) {
  return n.toLocaleString("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
}

// CSV parsing (simple)
export function parseCSV(text: string): FuelEntry[] {
  const rows = text.replace(/\r/g, "").split("\n").filter(Boolean);
  if (!rows.length) return [];
  const header = rows[0].split(",").map(h => h.trim().toLowerCase());
  const idx = (k: string) => header.indexOf(k);
  const out: FuelEntry[] = [];
  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i].split(",");
    const date = cols[idx("date")] || new Date().toISOString().slice(0, 10);
    const liters = parseFloat(cols[idx("liters")] || "0");
    const pricePerLitre = parseFloat(cols[idx("priceperlitre")] || cols[idx("price_per_litre")] || cols[idx("price")] || "0");
    const amount = parseFloat(cols[idx("amount")] || "0") || liters * pricePerLitre;
    const odometer = parseFloat(cols[idx("odometer")] || "0");
    const vehicle = cols[idx("vehicle")] || "Unknown";
    const station = cols[idx("station")] || cols[idx("vendor")] || undefined;
    const driver = cols[idx("driver")] || undefined;
    const receipt = cols[idx("receipt")] || cols[idx("receipt_url")] || undefined;
    const paymentMethod = cols[idx("paymentmethod")] || cols[idx("payment_method")] || undefined;
    out.push({ id: uid(), date, vehicle, driver, station, liters, pricePerLitre, amount, odometer, paymentMethod, receipt, status: "pending" });
  }
  return out;
}

// CSV export
export function exportCSV(rows: FuelEntry[]) {
  if (!rows.length) return;
  const headers = ["date","vehicle","driver","station","liters","pricePerLitre","amount","odometer","paymentMethod","receipt","status","notes"];
  const body = rows.map(r => [
    r.date, r.vehicle, r.driver ?? "", r.station ?? "", r.liters, r.pricePerLitre,
    r.amount, r.odometer, r.paymentMethod ?? "", r.receipt ?? "", r.status, r.notes ?? ""
  ].map(c => (typeof c === "string" && c.includes(",") ? `"${c.replace(/"/g,'""')}"` : c)).join(",")).join("\n");
  const csv = headers.join(",") + "\n" + body;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fuel-entries-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// Auto verification
export function evaluateEntry(entry: FuelEntry, previousOdo?: number, tankCapacityByVehicle?: Record<string, number>) {
  const issues: string[] = [];
  const cap = tankCapacityByVehicle?.[entry.vehicle] ?? 65;
  if (entry.liters <= 0) issues.push("Liters is zero or negative");
  if (entry.pricePerLitre <= 0) issues.push("Price per litre missing/invalid");
  if (entry.amount <= 0) issues.push("Amount is zero or negative");
  if (entry.amount && entry.liters && Math.abs(entry.amount - entry.liters * entry.pricePerLitre) > 5) issues.push("Amount ≠ liters × price (±₹5)");
  if (entry.liters > cap * 1.05) issues.push(`Refuel >105% of tank capacity (${cap}L)`);
  if (previousOdo && entry.odometer && entry.odometer < previousOdo) issues.push("Odometer decreased");
  if (entry.pricePerLitre < 75 || entry.pricePerLitre > 140) issues.push("Price/ℓ outside expected range");
  return { ok: issues.length === 0, issues };
}
