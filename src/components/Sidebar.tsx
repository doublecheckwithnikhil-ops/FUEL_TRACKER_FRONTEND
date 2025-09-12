// src/components/Sidebar.tsx
import React, { useState } from "react";
import { motion } from "framer-motion";
import { NavLink, useNavigate } from "react-router-dom";
import {
  FaHome,
  FaPlus,
  FaList,
  FaCog,
  FaSignOutAlt,
  FaAngleLeft,
  FaAngleRight,
} from "react-icons/fa";
import { api } from "../api/axios";
import { useAuth } from "../context/AuthContext";

interface SidebarProps {
  /**
   * Optional callback that will be invoked when a nav item is clicked.
   * Useful for closing a mobile drawer from App.tsx.
   */
  onNavigate?: () => void;
}

export function Sidebar({ onNavigate }: SidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  // role-based links
  const driverLinks = [
    { name: "Dashboard", icon: <FaHome />, to: "/dashboard" },
    { name: "New Entry", icon: <FaPlus />, to: "/new-fuel-entry" },
    { name: "My Entries", icon: <FaList />, to: "/my-entries" },
  ];

  const adminLinks = [
    { name: "Dashboard", icon: <FaHome />, to: "/dashboard" },
    { name: "All Entries", icon: <FaList />, to: "/all-entries" },
  ];

  const otherLinks = [{ name: "Settings", icon: <FaCog />, to: "/settings" }];

  const links = user?.user?.role === "admin" ? adminLinks : driverLinks;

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

  return (
    <motion.aside
      // animate width so desktop collapse is smooth
      initial={{ x: -250, width: 250 }}
      animate={{ x: 0, width: isCollapsed ? 80 : 250 }}
      transition={{ type: "spring", stiffness: 200, damping: 20 }}
      className="h-screen bg-white border-r shadow-lg flex flex-col justify-between relative"
    >
      {/* Collapse button (desktop only) */}
      <button
        aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        onClick={() => setIsCollapsed((s) => !s)}
        className="absolute top-5 -right-3 w-6 h-6 bg-black text-white rounded-md flex items-center justify-center border z-10 cursor-pointer md:flex"
      >
        {isCollapsed ? <FaAngleRight /> : <FaAngleLeft />}
      </button>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="flex items-center p-4">
          {
            isCollapsed
            ?
            <img src="/v2logo.jpg" alt="v2_logo" className="w-40" />
            :
            <img src="/V2-Logo-1.png" alt="v2_logo" className="w-40" />
          }
        </div>

        <nav className="flex flex-col p-4 space-y-2">
          {links.map((link) => (
            <NavLink
              key={link.name}
              to={link.to}
              onClick={() => {
                if (onNavigate) onNavigate();
              }}
              className={({ isActive }) =>
                `flex items-center gap-3 p-2 rounded hover:bg-slate-100 ${
                  isActive ? "bg-slate-100 font-semibold" : ""
                }`
              }
            >
              <span className="text-lg">{link.icon}</span>
              {!isCollapsed && <span>{link.name}</span>}
            </NavLink>
          ))}
        </nav>

        <h2
          className={`text-md font-semibold transition-opacity duration-300 ${
            isCollapsed
              ? "hidden opacity-0 pointer-events-none m-0 p-0"
              : "p-4 py-0 mt-2 opacity-100"
          }`}
        >
          Other
        </h2>

        <nav
          className={`flex flex-col ${isCollapsed ? "pt-0" : ""} p-4 space-y-2`}
        >
          {otherLinks.map((link) => (
            <NavLink
              key={link.name}
              to={link.to}
              onClick={() => {
                if (onNavigate) onNavigate();
              }}
              className="flex items-center gap-3 p-2 rounded hover:bg-slate-100"
            >
              <span className="text-lg">{link.icon}</span>
              {!isCollapsed && <span>{link.name}</span>}
            </NavLink>
          ))}
        </nav>
      </div>

      <button
        className="flex items-center gap-2 p-4 text-red-600 hover:bg-slate-100"
        onClick={() => {
          // call logout flow
          handleLogout();
          if (onNavigate) onNavigate();
        }}
      >
        <FaSignOutAlt />
        {!isCollapsed && "Sign Out"}
      </button>
    </motion.aside>
  );
}

export default Sidebar;
