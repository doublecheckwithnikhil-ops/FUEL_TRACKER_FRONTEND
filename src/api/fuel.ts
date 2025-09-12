import { api } from "../api/axios";
import type { FuelEntry } from "../types/fuel";

export const getFuelEntries = (params?: Record<string, any>) =>
  api.get<FuelEntry[]>("/fuel", { params }).then(res => res.data);

export const addFuelEntry = (entry: Partial<FuelEntry>) =>
  api.post<FuelEntry>("/fuel", entry).then(res => res.data);

export const updateFuelEntry = (id: string, entry: Partial<FuelEntry>) =>
  api.put<FuelEntry>(`/fuel/${id}`, entry).then(res => res.data);

export const deleteFuelEntry = (id: string) =>
  api.delete<{ success: boolean }>(`/fuel/${id}`).then(res => res.data);
