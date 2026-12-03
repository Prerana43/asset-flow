
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  Bell,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";

export default function DashboardLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const isLibrarian = user?.role === "LIBRARIAN";

  const navigation = [
    { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { name: "Catalogue", path: "/items", icon: Package },
    {
      name: isLibrarian ? "All Loans" : "My Loans",
      path: "/loans",
      icon: ClipboardList,
    },
    ...(isLibrarian
      ? [{ name: "Overdue Alerts", path: "/alerts", icon: Bell }]
      : []),
  ];

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Mobile header */}
      <header className="lg:hidden flex items-center justify-between bg-white p-4 border-b">
        <h1 className="text-xl font-bold text-blue-700">AssetFlow</h1>
        <button onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </header>

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-900 text-white transform transition-transform duration-200
        ${menuOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      >
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-white">AssetFlow</h1>
          <p className="text-xs text-slate-400 mt-1">
            Asset Lending Management
          </p>
        </div>

        <div className="p-4">
          <p className="text-xs uppercase tracking-wider text-slate-500 px-3 mb-3">
            Main Menu
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-3 rounded-lg text-sm transition ${
                      isActive
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-slate-800 hover:text-white"
                    }`
                  }
                >
                  <Icon size={19} />
                  {item.name}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="absolute bottom-0 w-full p-4 border-t border-slate-700">
          <div className="mb-4 px-2">
            <p className="font-medium text-sm truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 mt-1">{user?.role}</p>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-3 rounded-lg text-sm text-red-300 hover:bg-slate-800"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="lg:ml-64">
        <header className="hidden lg:flex items-center justify-between bg-white border-b px-8 py-5">
          <div>
            <h2 className="font-semibold text-slate-800">
              Asset Management
            </h2>
            <p className="text-sm text-slate-500">
              Manage your assets and lending activities
            </p>
          </div>

          <div className="text-right">
            <p className="font-medium text-slate-800">{user?.name}</p>
            <p className="text-xs text-slate-500">{user?.role}</p>
          </div>
        </header>

        <main className="p-5 md:p-8">{children}</main>
      </div>
    </div>
  );
}
