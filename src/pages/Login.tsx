import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { api } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { FiTruck } from "react-icons/fi";
import { LuFuel } from "react-icons/lu";
import toast from "react-hot-toast";

export default function Login() {
  const [empCode, setEmpCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/auth/login", { empCode, password });

      const userData = response.data;

      login(userData);

      let from;

      if (userData?.user?.role === "super_admin") {
        from = (location.state as any)?.from?.pathname || "/super-admin/users";
      } else {
        from = (location.state as any)?.from?.pathname || "/dashboard";
      }

      toast.success("Welcome Back!");
      navigate(from, { replace: true });
    } catch (err: any) {
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else {
        setError("Server error. Please try again.");
      }
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center h-screen bg-gray-50">
      <div className="w-[400px] p-8 bg-white shadow-2xl rounded-2xl text-center">
        <div className="flex justify-center mb-4">
          <span className="text-3xl">
            <span className="flex gap-2">
              <FiTruck />
              <LuFuel />
            </span>
          </span>{" "}
          {/* Icon representation */}
        </div>
        <h1 className="text-2xl font-bold mb-4">Fuel Log & Verification</h1>
        <p className="text-sm text-gray-500 mb-6">Sign in to your account</p>
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-left mb-1">
              Employee Code
            </label>
            <input
              type="text"
              value={empCode}
              onChange={(e) => setEmpCode(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter your Employee Code"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-left mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="••••••••"
              required
            />
          </div>
          {error && (
            <div className="text-red-600 text-sm text-left">{error}</div>
          )}
          <button
            type="submit"
            className="w-full bg-black text-white py-2 rounded hover:bg-gray-800 transition disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}
