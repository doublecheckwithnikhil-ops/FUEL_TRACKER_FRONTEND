import { motion } from "framer-motion";

interface CardProps {
  title: string;
  value: number;
  icon?: React.ReactNode;
  color?: string;
}

export function DashboardCard({ title, value, icon, color }: CardProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.03 }}
      className="bg-white p-4 rounded-lg shadow flex justify-between items-center"
    >
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-2xl font-bold">{value}</p>
      </div>
      {icon && <div className={`text-2xl ${color}`}>{icon}</div>}
    </motion.div>
  );
}
