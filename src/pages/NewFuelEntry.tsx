import React, { useState, useEffect, useMemo, useRef } from "react";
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
  const { user } = useAuth();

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
  const [address, setAddress] = useState("");
  const [isLocLoading, setIsLocLoading] = useState(false);
  const [ocrTotal, setOcrTotal] = useState<number | null>(null);
  const [useOcrTotal, setUseOcrTotal] = useState(false);

  const computedTotal = useMemo(() => {
    const t = (entry.quantity || 0) * (entry.ratePerLitre || 0);
    return Math.round((t + Number.EPSILON) * 100) / 100;
  }, [entry.quantity, entry.ratePerLitre]);

  //reverse geocode (OpenStreetMap Nominatim)
  const reverseGeocode = async (lat: string, lng: string) => {
    try {
      setIsLocLoading(true);
      const resp = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
          lat
        )}&lon=${encodeURIComponent(lng)}`
      );
      if (!resp.ok) throw new Error("reverse geocode failed");
      const json = await resp.json();
      const display = json?.display_name || "";
      setAddress(display);
      // keep human-readable address in your form state
      setEntry((prev) => ({ ...prev, location: display || `${lat}, ${lng}` }));
    } catch {
      setAddress("");
      setEntry((prev) => ({ ...prev, location: `${lat}, ${lng}` }));
    } finally {
      setIsLocLoading(false);
    }
  };

  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isBusy = isOcrLoading || isSubmitting;

  // Which fields were autofilled by OCR
  const [ocrFilled, setOcrFilled] = useState<
    Partial<Record<keyof FuelEntry, boolean>>
  >({});

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const meterInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingMeter, setIsDraggingMeter] = useState(false);

  // Preview URL for bill image
  const billPreviewUrl = useMemo(() => {
    if (!entry.billPhoto) return "";
    return URL.createObjectURL(entry.billPhoto);
  }, [entry.billPhoto]);

  useEffect(() => {
    return () => {
      if (billPreviewUrl) URL.revokeObjectURL(billPreviewUrl);
    };
  }, [billPreviewUrl]);

  // Preview URL for meter
  const meterPreviewUrl = useMemo(
    () => (entry.meterPhoto ? URL.createObjectURL(entry.meterPhoto) : ""),
    [entry.meterPhoto]
  );
  useEffect(
    () => () => {
      if (meterPreviewUrl) URL.revokeObjectURL(meterPreviewUrl);
    },
    [meterPreviewUrl]
  );

  // fetch location
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          const lat = coords.latitude.toString();
          const lng = coords.longitude.toString();
          setLocationData({ lat, lng });
          reverseGeocode(lat, lng);
        },
        () => setLocationData({ lat: "N/A", lng: "N/A" })
      );
    }
  }, []);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) => {
    const { name, value } = e.target;
    setEntry((prev) => ({
      ...prev,
      [name]: ["truckKm", "quantity", "ratePerLitre"].includes(name)
        ? value === ""
          ? 0
          : parseFloat(value)
        : value,
    }));
  };

  const handleMeterFile = (file: File) => {
    setEntry((prev) => ({ ...prev, meterPhoto: file }));
  };
  1;

  const handleMeterPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (file) handleMeterFile(file);
    // allow re-selecting the same file
    e.currentTarget.value = "";
  };

  const handleBillFile = async (file: File) => {
    setEntry((prev) => ({ ...prev, billPhoto: file }));
    setIsOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append("billImg", file);
      const { data } = await api.post("/ocr-extract", formData);

      const toNum = (v: unknown) => {
        const n = parseFloat(String(v ?? "").replace(/[^\d.-]/g, ""));
        return Number.isFinite(n) ? n : undefined;
      };

      setEntry((prev) => ({
        ...prev,
        billNumber: data.billNumber ?? prev.billNumber,
        quantity: toNum(data.quantity) ?? prev.quantity,
        ratePerLitre: toNum(data.ratePerLitre) ?? prev.ratePerLitre,
      }));
      toast.success("Bill data extracted successfully!");
    } catch (err) {
      toast.error("Failed to extract data from bill");
    } finally {
      setIsOcrLoading(false);
    }
  };

  const toNum = (v: unknown) => {
    const n = parseFloat(String(v ?? "").replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : undefined;
  };

  const handleBillPhotoChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const input = e.currentTarget;
    if (isOcrLoading) return;

    const file = input.files?.[0];
    if (!file) return;

    setEntry((prev) => ({ ...prev, billPhoto: file }));
    setIsOcrLoading(true);

    try {
      const formData = new FormData();
      formData.append("billImg", file);

      const { data } = await api.post("/ocr-extract", formData);

      // pull numeric fields safely
      const q = toNum(data.quantity);
      const r = toNum(data.ratePerLitre);
      const t = toNum(data.totalValue ?? data.totalAmount);

      // store OCR total only for comparison/override
      setOcrTotal(t ?? null);

      // fill the rest
      setEntry((prev) => ({
        ...prev,
        billNumber: data.billNumber ?? prev.billNumber,
        quantity: q ?? prev.quantity,
        ratePerLitre: r ?? prev.ratePerLitre,
        // ❌ do NOT set totalValue here (we derive it)
      }));

      setOcrFilled((prev) => ({
        ...prev,
        billNumber: Boolean(data.billNumber) || !!prev.billNumber,
        quantity: q !== undefined || !!prev.quantity,
        ratePerLitre: r !== undefined || !!prev.ratePerLitre,
        totalValue: t !== undefined || !!prev.totalValue,
      }));

      toast.success("Bill data extracted successfully!");
    } catch (err) {
      toast.error("Failed to extract data from bill");
    } finally {
      setIsOcrLoading(false);
      input.value = "";
    }
  };

  const validateForm = () => {
    if (!entry.truck) return "Please select a truck";
    if (!entry.truckKm || entry.truckKm <= 0)
      return "Please enter valid truck KM";
    if (!entry.fuelCard) return "Please select a fuel card";
    if (!entry.billNumber) return "Bill number is required";
    if (!entry.quantity || entry.quantity <= 0)
      return "Please enter fuel quantity";
    if (!entry.ratePerLitre || entry.ratePerLitre <= 0)
      return "Please enter rate per litre";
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

    setIsSubmitting(true);

    const amountToSend =
      useOcrTotal && ocrTotal != null ? ocrTotal : computedTotal;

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
    formData.append("amount", String(amountToSend));
    if (entry.billPhoto) formData.append("billImg", entry.billPhoto);
    if (entry.meterPhoto) formData.append("meterImg", entry.meterPhoto);

    try {
      await api.post("/fuel-entry", formData);
      toast.success("Fuel entry submitted successfully!");
      setTimeout(() => navigate("/my-entries"), 1200);
    } catch {
      toast.error("Failed to submit fuel entry");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex justify-center p-4 sm:p-6 flex-1">
      <div className="w-full max-w-3xl">
        <div className="shadow-xl rounded-2xl p-6 sm:p-8 bg-white relative">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <BsFuelPumpFill /> New Fuel Entry
          </h2>

          {/* Location */}
          <div className="mb-6">
            <h3 className="text-md font-medium mb-2 flex items-center gap-2">
              <FaLocationDot /> Location
            </h3>
            <div className="bg-slate-100 p-4 rounded-lg text-sm space-y-1">
              {/* <p>Latitude: {locationData.lat}</p>
              <p>Longitude: {locationData.lng}</p> */}
              <div className="flex items-center gap-2">
                <span>Location:</span>
                {isLocLoading ? (
                  <span className="inline-flex items-center gap-2">
                    <svg
                      className="animate-spin h-4 w-4"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                        className="opacity-20"
                      />
                      <path
                        d="M22 12a10 10 0 0 1-10 10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                    </svg>
                    <span>Resolving…</span>
                  </span>
                ) : (
                  <span className="font-medium">
                    {address ||
                      (locationData.lat && locationData.lng
                        ? `${locationData.lat}, ${locationData.lng}`
                        : "N/A")}
                  </span>
                )}
              </div>
              <button
                type="button"
                className="mt-2 bg-white border px-3 py-1 rounded hover:bg-gray-200 text-sm"
                onClick={() => {
                  if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(
                      ({ coords }) => {
                        const lat = coords.latitude.toString();
                        const lng = coords.longitude.toString();
                        setLocationData({ lat, lng });
                        reverseGeocode(lat, lng);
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

          {/* Bill Photo (top, with preview and loader) */}
          <div className="mb-6">
            <label className="block text-sm font-medium mb-1">
              Bill Photo <span className="text-red-500">*</span>{" "}
              <span className="ml-2 text-xs text-slate-500">
                Upload the bill to auto-fill the fields below.
              </span>
            </label>

            {/* Hidden file input (single source of truth) */}
            <input
              ref={fileInputRef}
              id="bill-upload"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleBillPhotoChange}
              disabled={isOcrLoading}
            />

            <div
              role="button"
              tabIndex={0}
              aria-disabled={isOcrLoading}
              onClick={() => {
                if (!isOcrLoading) fileInputRef.current?.click();
              }}
              onKeyDown={(e) => {
                if (isOcrLoading) return;
                if (e.key === "Enter" || e.key === " ")
                  fileInputRef.current?.click();
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isOcrLoading) setIsDragging(true);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (!isOcrLoading) setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setIsDragging(false);
                if (isOcrLoading) return;
                const file = e.dataTransfer.files?.[0];
                if (file) handleBillFile(file);
              }}
              className={[
                "relative p-4 sm:p-5 rounded-lg border-2 border-dashed transition",
                isDragging
                  ? "border-slate-500 bg-slate-50"
                  : "border-slate-300 hover:border-slate-400",
                isOcrLoading
                  ? "cursor-not-allowed opacity-70"
                  : "cursor-pointer",
              ].join(" ")}
            >
              {!entry.billPhoto ? (
                <div className="flex items-center justify-between gap-4">
                  <div className="text-sm text-slate-600">
                    <p className="font-medium">
                      Drag & drop or click to upload
                    </p>
                    <p className="text-xs">JPG/PNG up to ~10MB</p>
                  </div>
                  <button
                    type="button"
                    className="bg-black text-white px-3 py-2 rounded text-sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    disabled={isOcrLoading}
                  >
                    Choose Image
                  </button>
                </div>
              ) : (
                <div className="flex items-start gap-4">
                  <img
                    src={URL.createObjectURL(entry.billPhoto)}
                    alt="Bill preview"
                    className="w-28 h-28 object-cover rounded-md border"
                    onLoad={(e) =>
                      URL.revokeObjectURL((e.target as HTMLImageElement).src)
                    }
                  />
                  <div className="flex-1">
                    <p className="text-sm text-slate-600 mb-2">
                      Preview • Click area to replace
                    </p>
                    <button
                      type="button"
                      className="inline-flex bg-white border px-3 py-1.5 rounded text-sm hover:bg-slate-100"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                      disabled={isOcrLoading}
                    >
                      Change Image
                    </button>
                  </div>
                </div>
              )}

              {/* Loader overlay during OCR */}
              {isOcrLoading && (
                <div className="absolute inset-0 bg-white/70 rounded-lg flex items-center justify-center">
                  <div className="flex items-center gap-3">
                    <svg
                      className="animate-spin h-5 w-5"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <circle
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                        className="opacity-20"
                      />
                      <path
                        d="M22 12a10 10 0 0 1-10 10"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                    </svg>
                    <span className="text-sm font-medium">
                      Extracting from bill…
                    </span>
                  </div>
                </div>
              )}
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
                disabled={isBusy}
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
                disabled={isBusy}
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
                disabled={isBusy}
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
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium mb-1">
                  Bill Number <span className="text-red-500">*</span>
                </label>
                {ocrFilled.billNumber && (
                  <span className="text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded">
                    Autofilled
                  </span>
                )}
              </div>
              <input
                type="text"
                name="billNumber"
                value={entry.billNumber}
                onChange={handleChange}
                className="w-full border rounded px-3 py-2"
                placeholder="Auto-filled from bill or enter manually"
                required
                disabled={isOcrLoading}
              />
            </div>

            {/* Quantity & Rate */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium mb-1">
                    Quantity (Litres) <span className="text-red-500">*</span>
                  </label>
                  {ocrFilled.quantity && (
                    <span className="text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded">
                      Autofilled
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  name="quantity"
                  value={entry.quantity || ""}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  placeholder="Auto-filled from bill or enter manually"
                  required
                  disabled={isOcrLoading}
                />
              </div>
              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-sm font-medium mb-1">
                    Rate per Litre <span className="text-red-500">*</span>
                  </label>
                  {ocrFilled.ratePerLitre && (
                    <span className="text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded">
                      Autofilled
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  name="ratePerLitre"
                  value={entry.ratePerLitre || ""}
                  onChange={handleChange}
                  className="w-full border rounded px-3 py-2"
                  placeholder="Auto-filled from bill or enter manually"
                  required
                  disabled={isOcrLoading}
                />
              </div>
            </div>

            {/* Total Value */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium mb-1">
                  Total Value <span className="text-red-500">*</span>
                </label>
                {ocrFilled.totalValue && (
                  <span
                    className="text-xs text-green-700 bg-green-100 px-2 py-0.5 rounded"
                    title="This value was detected from your bill photo"
                  >
                    Autofilled
                  </span>
                )}
              </div>

              {/* show computed total (Qty × Rate) */}
              <input
                type="number"
                name="totalValue"
                value={Number.isFinite(computedTotal) ? computedTotal : ""}
                readOnly
                className="w-full border rounded px-3 py-2 bg-blue-50"
              />
              <p className="text-xs text-slate-500 mt-1">
                Calculated from Quantity × Rate. Edit those fields to update
                this.
              </p>

              {/* Friendly “from photo” block (no 'OCR' wording) */}
              {ocrTotal != null && (
                <div className="mt-2 text-xs">
                  <div className="inline-flex items-center gap-2 px-2 py-1 rounded bg-amber-50 text-amber-800">
                    Bill total (from photo): ₹{ocrTotal.toFixed(2)}
                    {Math.abs(ocrTotal - computedTotal) >= 0.5 && (
                      <span>
                        (difference ₹
                        {Math.abs(ocrTotal - computedTotal).toFixed(2)})
                      </span>
                    )}
                  </div>
                  <label className="ml-2 inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      className="accent-black"
                      checked={useOcrTotal}
                      onChange={(e) => setUseOcrTotal(e.target.checked)}
                      disabled={isOcrLoading}
                    />
                    Use total from photo
                  </label>
                </div>
              )}
            </div>

            {/* Photos (Meter below) */}
            <div className="mb-6">
              <label className="block text-sm font-medium mb-1">
                Meter Photo <span className="text-red-500">*</span>{" "}
                <span className="ml-2 text-xs text-slate-500">
                  Drag & drop or click to upload the meter reading photo.
                </span>
              </label>

              {/* Hidden input */}
              <input
                ref={meterInputRef}
                id="meter-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleMeterPhotoChange}
                disabled={isBusy}
              />

              <div
                role="button"
                tabIndex={0}
                aria-disabled={isBusy}
                onClick={() => {
                  if (!isBusy) meterInputRef.current?.click();
                }}
                onKeyDown={(e) => {
                  if (isBusy) return;
                  if (e.key === "Enter" || e.key === " ")
                    meterInputRef.current?.click();
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isBusy) setIsDraggingMeter(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isBusy) setIsDraggingMeter(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingMeter(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDraggingMeter(false);
                  if (isBusy) return;
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleMeterFile(file);
                }}
                className={[
                  "relative p-4 sm:p-5 rounded-lg border-2 border-dashed transition",
                  isDraggingMeter
                    ? "border-slate-500 bg-slate-50"
                    : "border-slate-300 hover:border-slate-400",
                  isBusy ? "cursor-not-allowed opacity-70" : "cursor-pointer",
                ].join(" ")}
              >
                {!meterPreviewUrl ? (
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-sm text-slate-600">
                      <p className="font-medium">
                        Drag & drop or click to upload
                      </p>
                      <p className="text-xs">JPG/PNG up to ~10MB</p>
                    </div>
                    <button
                      type="button"
                      className="bg-black text-white px-3 py-2 rounded text-sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        meterInputRef.current?.click();
                      }}
                      disabled={isBusy}
                    >
                      Choose Image
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start gap-4">
                    <img
                      src={meterPreviewUrl}
                      alt="Meter preview"
                      className="w-28 h-28 object-cover rounded-md border"
                    />
                    <div className="flex-1">
                      <p className="text-sm text-slate-600 mb-2">
                        Preview • Click area to replace
                      </p>
                      <button
                        type="button"
                        className="inline-flex bg-white border px-3 py-1.5 rounded text-sm hover:bg-slate-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          meterInputRef.current?.click();
                        }}
                        disabled={isBusy}
                      >
                        Change Image
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <button
              type="submit"
              className={`w-full bg-black text-white py-2 rounded ${
                isBusy ? "opacity-60 cursor-not-allowed" : "hover:opacity-90"
              }`}
              disabled={isBusy}
            >
              {isSubmitting
                ? "Submitting..."
                : isOcrLoading
                ? "Extracting from Bill..."
                : "Submit"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default FuelEntryPage;
