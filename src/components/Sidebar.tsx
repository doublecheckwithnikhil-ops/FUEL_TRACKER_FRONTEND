import { useState, useMemo, type JSX } from "react";
import { motion } from "framer-motion";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaHome,
  FaPlus,
  FaList,
  FaSignOutAlt,
  FaAngleLeft,
  FaAngleRight,
  FaTruck
} from "react-icons/fa";
import { api } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { MdAssignment } from "react-icons/md";

interface SidebarProps {
  onNavigate?: () => void;
  /** App passes true when showing the mobile drawer */
  sidebarOpen: boolean;
}

export function Sidebar({ onNavigate, sidebarOpen }: SidebarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // Collapsible only on desktop; mobile drawer ignores this
  const [isCollapsed, setIsCollapsed] = useState(false);

  const links = useMemo(() => {
    const driverLinks = [
      { name: "Dashboard", icon: <FaHome />, to: "/dashboard" },
      { name: "New Entry", icon: <FaPlus />, to: "/new-fuel-entry" },
      { name: "My Entries", icon: <FaList />, to: "/my-entries" },
    ];
    const adminLinks = [
      { name: "Dashboard", icon: <FaHome />, to: "/dashboard" },
      { name: "All Entries", icon: <FaList />, to: "/all-entries" },
      { name: "Assets", icon: <FaTruck />, to: "/assets" },
      { name: "Assign Items", icon: <MdAssignment />, to: "/assign" },
    ];
    const superAdminLinks = [
      { name: "Assign Admin", icon: <MdAssignment />, to: "/super-admin/users" },
    ];
    return (user?.user?.role === "admin" ? adminLinks : user?.user?.role === "driver" ? driverLinks : superAdminLinks) as {
      name: string;
      icon: JSX.Element;
      to: string;
    }[];
  }, [user?.user?.role]);

  // const otherLinks = [{ name: "Settings", icon: <FaCog />, to: "/settings" }];

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      logout();
      navigate("/login");
    }
  };

  // Width rules:
  // - Mobile (sidebarOpen true): fixed 260
  // - Desktop: 80 when collapsed, 260 when expanded
  const targetWidth = sidebarOpen ? 260 : isCollapsed ? 80 : 260;

  const Logo = () => (
    <div className="flex items-center gap-3 min-w-0">
      <img
        src={isCollapsed && !sidebarOpen ? "/v2logo.jpg" : "/V2-Logo-1.png"}
        alt="V2 Logo"
        className={isCollapsed && !sidebarOpen ? "h-8 w-8 object-contain" : "h-16 w-48"}
      />
      {/* Hide label when collapsed OR on mobile (we keep it clean) */}
      {/* {!isCollapsed && !sidebarOpen && (
        <div className="font-semibold truncate hidden md:block">Fuel Tracker</div>
      )} */}
    </div>
  );

  const NavItem = ({
    to,
    icon,
    label,
  }: {
    to: string;
    icon: JSX.Element;
    label: string;
  }) => (
    <NavLink
      to={to}
      onClick={() => {
        onNavigate?.(); // close mobile drawer
      }}
      className={({ isActive }) =>
        [
          "group relative flex items-center gap-3 px-3 py-2 rounded-lg transition-colors",
          "hover:bg-slate-100",
          isActive ? "bg-slate-100 font-medium" : "",
        ].join(" ")
      }
      title={isCollapsed && !sidebarOpen ? label : undefined}
    >
      {/* Active indicator bar */}
      <span
        className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-0.5 rounded bg-black opacity-0 group-[.active]:opacity-100"
        aria-hidden
      />
      <span className="text-lg shrink-0">{icon}</span>
      {/* Hide label when collapsed on desktop; show on mobile drawer */}
      {(!isCollapsed || sidebarOpen) && <span className="truncate">{label}</span>}
    </NavLink>
  );

  return (
    <motion.aside
      initial={{ width: 260 }}
      animate={{ width: targetWidth }}
      transition={{ type: "spring", stiffness: 220, damping: 22 }}
      className={[
        "h-screen bg-white border-r shadow-lg flex flex-col justify-between relative",
        "w-[260px]", // base width (motion overrides visually)
      ].join(" ")}
      aria-label="Sidebar"
    >
      {/* Collapse button (desktop only, hidden on mobile drawer) */}
      {!sidebarOpen && (
        <button
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => setIsCollapsed((s) => !s)}
          className="hidden md:flex absolute top-5 -right-3 w-6 h-6 bg-black text-white rounded-md items-center justify-center border z-10"
          title={isCollapsed ? "Expand" : "Collapse"}
        >
          {isCollapsed ? <FaAngleRight /> : <FaAngleLeft />}
        </button>
      )}

      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b md:border-b-0">
        <Logo />
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <nav className="flex flex-col p-3 gap-1">
          {links.map((l) => (
            <NavItem key={l.name} to={l.to} icon={l.icon} label={l.name} />
          ))}
        </nav>

        {/* Section label only when expanded on desktop */}
        {/* {!isCollapsed && !sidebarOpen && (
          <h2 className="text-xs font-semibold text-slate-500 px-4 mt-2">Other</h2>
        )} */}

        {/* <nav className={`flex flex-col ${isCollapsed && !sidebarOpen ? "pt-0" : ""} p-3 gap-1`}>
          {otherLinks.map((l) => (
            <NavItem key={l.name} to={l.to} icon={l.icon} label={l.name} />
          ))}
        </nav> */}
      </div>

      {/* Footer */}
      <div className="p-3 border-t">
        <button
          className={[
            "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-red-600 hover:bg-slate-100 transition",
          ].join(" ")}
          onClick={() => {
            handleLogout();
            onNavigate?.();
          }}
          aria-label="Sign out"
        >
          <FaSignOutAlt className="text-lg" />
          {(!isCollapsed || sidebarOpen) && <span>Sign Out</span>}
        </button>
      </div>
    </motion.aside>
  );
}

export default Sidebar;
