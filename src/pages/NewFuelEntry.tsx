import React, { useState, useEffect } from "react";
import { BsFuelPumpFill } from "react-icons/bs";
import { FaLocationDot } from "react-icons/fa6";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/axios";
import toast from "react-hot-toast";

interface FuelEntry {
  location: string;
  truck: string;
  truckKm: number;
  fuelCard: string;
  billNumber: string;
  quantity: number;
  ratePerLitre: number;
  totalValue: number;
  meterPhoto?: File | null;
  billPhoto?: File | null;
  notes?: string;
}

const FuelEntryPage: React.FC = () => {
  const navigate = useNavigate();
  const [entry, setEntry] = useState<FuelEntry>({
    location: "",
    truck: "",
    truckKm: 0,
    fuelCard: "",
    billNumber: "",
    quantity: 0,
    ratePerLitre: 0,
    totalValue: 0,
    meterPhoto: null,
    billPhoto: null,
    notes: "",
  });

  const [locationData, setLocationData] = useState({ lat: "", lng: "" });
  const { user } = useAuth();

  // fetch location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) =>
          setLocationData({ lat: coords.latitude.toString(), lng: coords.longitude.toString() }),
        () => setLocationData({ lat: "N/A", lng: "N/A" })
      );
    }
  }, []);

  // auto calculate total
  useEffect(() => {
    setEntry((prev) => ({ ...prev, totalValue: prev.quantity * prev.ratePerLitre }));
  }, [entry.quantity, entry.ratePerLitre]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setEntry((prev) => ({
      ...prev,
      [name]: ["truckKm", "quantity", "ratePerLitre", "totalValue"].includes(name)
        ? value === ""
          ? 0
          : parseFloat(value)
        : value,
    }));
  };

  const handleBillPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setEntry(prev => ({ ...prev, billPhoto: file }));

    try {
      const formData = new FormData();
      formData.append("billImg", file);

      const { data } = await api.post("/ocr-extract", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      // auto-fill extracted fields
      setEntry(prev => ({
        ...prev,
        billNumber: data.billNumber || prev.billNumber,
        quantity: data.quantity || prev.quantity,
        ratePerLitre: data.ratePerLitre || prev.ratePerLitre,
        totalValue: data.totalAmount || prev.totalValue,
      }));

      toast.success("Bill data extracted successfully!");
    } catch (err) {
      toast.error("Failed to extract data from bill");
    }
  };

  const validateForm = () => {
    if (!entry.truck) return "Please select a truck";
    if (!entry.truckKm || entry.truckKm <= 0) return "Please enter valid truck KM";
    if (!entry.fuelCard) return "Please select a fuel card";
    if (!entry.billNumber) return "Bill number is required";
    if (!entry.quantity || entry.quantity <= 0) return "Please enter fuel quantity";
    if (!entry.ratePerLitre || entry.ratePerLitre <= 0) return "Please enter rate per litre";
    if (!entry.billPhoto) return "Please upload bill photo";
    if (!entry.meterPhoto) return "Please upload meter photo";
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const error = validateForm();
    if (error) {
      toast.error(error);
      return;
    }

    const formData = new FormData();
    formData.append("vehicleId", entry.truck);
    formData.append("cardId", entry.fuelCard);
    formData.append("location", entry.location);
    formData.append("latitude", locationData.lat);
    formData.append("longitude", locationData.lng);
    formData.append("odometerReading", entry.truckKm.toString());
    formData.append("billNumber", entry.billNumber);
    formData.append("quantity", entry.quantity.toString());
    formData.append("ratePerLitre", entry.ratePerLitre.toString());
    formData.append("amount", entry.totalValue.toString());
    if (entry.billPhoto) formData.append("billImg", entry.billPhoto);
    if (entry.meterPhoto) formData.append("meterImg", entry.meterPhoto);

    try {
      await api.post("/fuel-entry", formData, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Fuel entry submitted successfully!");
      setTimeout(() => navigate("/my-entries"), 1200);
    } catch {
      toast.error("Failed to submit fuel entry");
    }
  };

  return (
    <div className="flex justify-center p-4 sm:p-6 flex-1">
      <div className="w-full max-w-3xl">
        <div className="shadow-xl rounded-2xl p-6 sm:p-8 bg-white">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <BsFuelPumpFill /> New Fuel Entry
          </h2>

          {/* Location */}
          <div className="mb-6">
            <h3 className="text-md font-medium mb-2 flex items-center gap-2">
              <FaLocationDot /> Location
            </h3>
            <div className="bg-slate-100 p-4 rounded-lg text-sm space-y-1">
              <p>Latitude: {locationData.lat}</p>
              <p>Longitude: {locationData.lng}</p>
              <button
                type="button"
                className="mt-2 bg-white border px-3 py-1 rounded hover:bg-gray-200 text-sm"
                onClick={() => {
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                      ({ coords }) => {
                        setLocationData({
                          lat: coords.latitude.toString(),
                          lng: coords.longitude.toString(),
                        });
                        setEntry((prev) => ({
                          ...prev,
                          location: `${coords.latitude}, ${coords.longitude}`,
                        }));
                      },
                      () => setLocationData({ lat: "N/A", lng: "N/A" })
                    );
                  }
                }}
              >
                Refresh Location
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Truck */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Truck <span className="text-red-500">*</span>
              </label>
              <select
                name="truck"
                value={entry.truck}
                onChange={handleChange}
                required
                className="w-full border rounded px-3 py-2"
              >
                <option value="">Select truck</option>
                {user?.user?.vehicles?.map((v: any) => (
                  <option key={v.id} value={v.id}>
                    {v?.vehicleNumber}
                  </option>
                ))}
              </select>
            </div>

            {/* Truck KM */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Truck KM <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="truckKm"
                value={entry.truckKm || ""}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                placeholder="Enter current odometer reading"
                required
              />
            </div>

            {/* Fuel Card */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Fuel Card <span className="text-red-500">*</span>
              </label>
              <select
                name="fuelCard"
                value={entry.fuelCard}
                onChange={handleChange}
                required
                className="w-full border rounded px-3 py-2"
              >
                <option value="">Select card</option>
                {user?.user?.petroCards?.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c?.cardNumber}
                  </option>
                ))}
              </select>
            </div>

            {/* Bill Number */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Bill Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="billNumber"
                value={entry.billNumber}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                placeholder="Enter pump bill number"
                required
              />
            </div>

            {/* Quantity & Rate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Quantity (Litres) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="quantity"
                  value={entry.quantity || ""}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Rate per Litre <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  name="ratePerLitre"
                  value={entry.ratePerLitre || ""}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  required
                />
              </div>
            </div>

            {/* Total Value */}
            <div>
              <label className="block text-sm font-medium mb-1">
                Total Value <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                name="totalValue"
                value={entry.totalValue || ""}
                readOnly
                className="w-full border rounded px-3 py-2 bg-blue-50"
              />
            </div>

            {/* Photos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Meter Photo <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setEntry({ ...entry, meterPhoto: e.target.files?.[0] || null })
                  }
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Bill Photo <span className="text-red-500">*</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  name="billPhoto"
                  onChange={handleBillPhotoChange}
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-black text-white py-2 rounded hover:opacity-90"
            >
              Submit
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FuelEntryPage;
