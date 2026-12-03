
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/layout/DashboardLayout";
import api from "../services/api";
import {
  Package,
  ClipboardList,
  AlertTriangle,
  CheckCircle,
  Clock,
} from "lucide-react";

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">{title}</p>
          <h3 className="text-3xl font-bold text-slate-800 mt-2">
            {value ?? 0}
          </h3>
        </div>
        <div className={`p-3 rounded-xl ${color}`}>
          <Icon size={24} />
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const isLibrarian = user?.role === "LIBRARIAN";

  const [stats, setStats] = useState(null);
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      if (isLibrarian) {
        const response = await api.get("/dashboard");
        setStats(response.data.data || response.data);
      } else {
        const response = await api.get("/loans/mine");

        // Member API returns { success: true, data: [...] }
        const loanData = response.data.data || [];
        setLoans(Array.isArray(loanData) ? loanData : []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard information."
      );
    } finally {
      setLoading(false);
    }
  }, [isLibrarian]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const memberStats = {
    total: loans.length,
    requested: loans.filter((loan) => loan.status === "REQUESTED").length,
    issued: loans.filter((loan) => loan.status === "ISSUED").length,
    returned: loans.filter((loan) => loan.status === "RETURNED").length,
    overdue: loans.filter(
      (loan) =>
        loan.status === "ISSUED" &&
        loan.dueDate &&
        new Date(loan.dueDate) < new Date()
    ).length,
  };

  return (
    <DashboardLayout>
      <div className="mb-8">
        <p className="text-sm text-blue-600 font-medium">
          {isLibrarian ? "LIBRARIAN PANEL" : "MEMBER PANEL"}
        </p>

        <h1 className="text-2xl md:text-3xl font-bold text-slate-900 mt-2">
          Welcome, {user?.name}!
        </h1>

        <p className="text-slate-500 mt-2">
          Here's an overview of your asset lending activities.
        </p>
      </div>

      {loading ? (
        <div className="bg-white rounded-xl p-8 text-center text-slate-500">
          Loading dashboard...
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5">
          {error}
          <button
            onClick={fetchDashboardData}
            className="ml-3 underline font-medium"
          >
            Retry
          </button>
        </div>
      ) : isLibrarian ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <StatCard
              title="Total Catalogue Items"
              value={stats?.summary?.totalCatalogueItems}
              icon={Package}
              color="bg-blue-100 text-blue-600"
            />
            <StatCard
              title="Items Currently Out"
              value={stats?.summary?.itemsOut}
              icon={ClipboardList}
              color="bg-purple-100 text-purple-600"
            />
            <StatCard
              title="Overdue Loans"
              value={stats?.summary?.overdueLoans}
              icon={AlertTriangle}
              color="bg-red-100 text-red-600"
            />
            <StatCard
              title="Returned This Week"
              value={stats?.summary?.returnedThisWeek}
              icon={CheckCircle}
              color="bg-green-100 text-green-600"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
            <section className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-semibold text-lg text-slate-800 mb-5">
                Loan Status Overview
              </h2>

              <div className="space-y-4">
                {["REQUESTED", "ISSUED", "RETURNED", "LOST"].map((status) => (
                  <div
                    key={status}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm text-slate-600">{status}</span>
                    <span className="font-semibold text-slate-800">
                      {stats?.statusBreakdown?.[status] ?? 0}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="font-semibold text-lg text-slate-800 mb-5">
                Custodian Overview
              </h2>

              {stats?.custodianBreakdown?.length ? (
                <div className="space-y-4">
                  {stats.custodianBreakdown.map((custodian) => (
                    <div
                      key={custodian.librarianId}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-800 truncate">
                          {custodian.name}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {custodian.email}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-800">
                        {custodian.assignedItems} items
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-500">
                  No custodian assignments yet.
                </p>
              )}
            </section>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            <StatCard
              title="Total Loans"
              value={memberStats.total}
              icon={ClipboardList}
              color="bg-blue-100 text-blue-600"
            />
            <StatCard
              title="Requested"
              value={memberStats.requested}
              icon={Clock}
              color="bg-yellow-100 text-yellow-600"
            />
            <StatCard
              title="Currently Issued"
              value={memberStats.issued}
              icon={Package}
              color="bg-purple-100 text-purple-600"
            />
            <StatCard
              title="Overdue"
              value={memberStats.overdue}
              icon={AlertTriangle}
              color="bg-red-100 text-red-600"
            />
          </div>

          <section className="bg-white rounded-xl border border-slate-200 p-6 mt-8">
            <h2 className="font-semibold text-lg text-slate-800 mb-4">
              Recent Loan Activity
            </h2>

            {loans.length ? (
              <div className="space-y-4">
                {loans.slice(0, 5).map((loan) => (
                  <div
                    key={loan.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b last:border-0 pb-3 last:pb-0"
                  >
                    <div>
                      <p className="font-medium text-slate-800">
                        {loan.item?.title || "Asset"}
                      </p>
                      <p className="text-xs text-slate-500">
                        Requested:{" "}
                        {loan.requestedAt
                          ? new Date(loan.requestedAt).toLocaleDateString()
                          : "N/A"}
                      </p>
                    </div>

                    <span className="text-xs font-semibold bg-slate-100 text-slate-700 px-3 py-1 rounded-full w-fit">
                      {loan.status === "ISSUED" &&
                      loan.dueDate &&
                      new Date(loan.dueDate) < new Date()
                        ? "OVERDUE"
                        : loan.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                You haven't requested any assets yet.
              </p>
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
