import { useState, useEffect } from "react";
import type { FuelEntry } from "../types/fuel";
import * as api from "../api/fuel";

export function useFuelEntries() {
  const [entries, setEntries] = useState<FuelEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const fetch = async () => {
    setLoading(true);
    try {
      const data = await api.getFuelEntries();
      setEntries(data);
    } finally {
      setLoading(false);
    }
  };

  const add = async (entry: Partial<FuelEntry>) => {
    const data = await api.addFuelEntry(entry);
    setEntries(prev => [data, ...prev]);
  };

  const update = async (id: string, entry: Partial<FuelEntry>) => {
    const data = await api.updateFuelEntry(id, entry);
    setEntries(prev => prev.map(e => e.id === id ? data : e));
  };

  const remove = async (id: string) => {
    await api.deleteFuelEntry(id);
    setEntries(prev => prev.filter(e => e.id !== id));
  };

  useEffect(() => { fetch(); }, []);

  return { entries, loading, add, update, remove, refetch: fetch };
}
