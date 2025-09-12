import { useEffect, useState } from "react";
import { DashboardCard } from "../components/DashboardCard";
import { QuickActions } from "../components/QuickActions";
import { RecentEntries } from "../components/RecentEntries";
import {
  FaClock,
  FaExclamationTriangle,
  FaCheck,
  FaChartLine,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/axios";

interface DashboardStats {
  total: number;
  drafts: number;
  pending: number;
  approved: number;
}

export function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    drafts: 0,
    pending: 0,
    approved: 0,
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get(
          user?.role === "admin"
            ? "/dashboard/stats"
            : "/dashboard/stats?userId=" + user?.user?.id
        );
        setStats(res.data);
      } catch (err) {
        console.error("Error fetching dashboard stats", err);
      }
    };
    fetchStats();
  }, [user]);

  return (
    <div className="p-6 pt-2 flex-1">
      <h1 className="text-2xl font-bold mb-4">
        {user?.user?.role === "admin" ? "Admin Dashboard" : "Driver Dashboard"}
      </h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <DashboardCard
          title="Total Entries"
          value={stats.total}
          icon={<FaChartLine />}
          color="text-black"
        />
        <DashboardCard
          title="Drafts"
          value={0}
          icon={<FaClock />}
          color="text-yellow-500"
        />
        <DashboardCard
          title="Pending Review"
          value={0}
          icon={<FaExclamationTriangle />}
          color="text-blue-500"
        />
        <DashboardCard
          title="Approved"
          value={0}
          icon={<FaCheck />}
          color="text-green-500"
        />
      </div>

      {/* Quick actions — drivers can add entry, admin can verify */}
      {user?.user?.role === "driver" && <QuickActions />}

      {/* Recent Entries */}
      {/* <RecentEntries role={user?.role} /> */}
    </div>
  );
}
