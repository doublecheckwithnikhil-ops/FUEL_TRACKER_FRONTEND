import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";

export function QuickActions() {
  const navigate = useNavigate();

  return (
    <div className="bg-white p-4 rounded-lg shadow mt-4">
      <h2 className="text-lg font-semibold mb-2">Quick Actions</h2>
      <motion.button
        onClick={() => navigate("/new-fuel-entry")}
        className="w-full bg-black text-white p-3 rounded hover:opacity-80 hover:cursor-pointer animate-fadeIn animation-delay-150"
      >
        + New Fuel Entry
      </motion.button>
    </div>
  );
}
