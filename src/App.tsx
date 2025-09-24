// src/App.tsx
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Sidebar } from "./components/Sidebar";
import { Dashboard } from "./pages/Dashboard";
import EntryPage from "./pages/NewFuelEntry";
import Header from "./components/Header";
import Login from "./pages/Login";
import { AuthProvider } from "./context/AuthContext";
import { PublicRoute } from "./routes/PublicRoute";
import { PrivateRoute } from "./routes/PrivateRoutes";
import AllEntriesPage from "./pages/AllEntriesPage";
import { Toaster } from "react-hot-toast";
import MyEntriesPage, { type FuelEntry } from "./pages/MyEntriesPage";
import { useState } from "react";
import SettingsPage from "./pages/SettingsPage";
import AdminAssignmentsPage from "./pages/AssignmentPage";
import AdminAssetsPage from "./pages/AdminAssetPage";
import SuperAdminUsersPage from "./pages/SuperAdminUsersPage";

function App() {
  const [entries, setEntries] = useState<FuelEntry[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route
            path="/login"
            element={
              <PublicRoute>
                <Login />
              </PublicRoute>
            }
          />

          <Route
            path="/*"
            element={
              <PrivateRoute>
                <div className="flex h-screen overflow-hidden">
                  {/* Desktop Sidebar */}
                  <div className="hidden md:flex">
                    <Sidebar sidebarOpen={sidebarOpen} />
                  </div>

                  {/* MOBILE drawer wrapper (example) */}
                  {sidebarOpen && (
                    <div className="fixed inset-0 z-40 flex md:hidden">
                      <div
                        className="fixed inset-0 bg-black/40 backdrop-blur-sm"
                        onClick={() => setSidebarOpen(false)}
                      />
                      <div className="relative flex flex-col shadow-xl w-[260px]">
                        {" "}
                        <Sidebar
                          sidebarOpen={sidebarOpen}
                          onNavigate={() => setSidebarOpen(false)}
                        />
                      </div>
                    </div>
                  )}

                  {/* Main Content */}
                  <div className="flex-1 flex flex-col overflow-hidden">
                    <Header
                      onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
                    />
                    <main className="flex-1 p-4 h-full overflow-y-auto">
                      <Routes>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/new-fuel-entry" element={<EntryPage />} />
                        <Route
                          path="/my-entries"
                          element={
                            <MyEntriesPage
                              entries={entries}
                              setEntries={setEntries}
                            />
                          }
                        />
                        <Route
                          path="/all-entries"
                          element={<AllEntriesPage />}
                        />
                        <Route
                          path="/assets"
                          element={<AdminAssetsPage />}
                        />
                        <Route
                          path="/assign"
                          element={<AdminAssignmentsPage />}
                        />
                        <Route path="/super-admin/users" element={<SuperAdminUsersPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                      </Routes>
                      <Toaster
                        position="bottom-right"
                        toastOptions={{ className: "rounded-xl shadow-lg" }}
                      />
                    </main>
                  </div>
                </div>
              </PrivateRoute>
            }
          />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
