export type FuelEntry = {
  id: string;
  date: string;
  vehicle: string;
  driver?: string;
  station?: string;
  liters: number;
  pricePerLitre: number;
  amount: number;
  odometer: number;
  paymentMethod?: string;
  receipt?: string;
  status: "pending" | "verified" | "flagged";
  notes?: string;
};
