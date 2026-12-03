
import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle, RefreshCw } from "lucide-react";
import DashboardLayout from "../components/layout/DashboardLayout";
import api from "../services/api";

function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/alerts");
      setAlerts(response.data.data || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load alerts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleDismiss = async (alertId) => {
    try {
      setError("");
      setSuccess("");

      await api.patch(`/alerts/${alertId}/dismiss`);

      setAlerts((previous) =>
        previous.filter((alert) => alert.id !== alertId)
      );

      setSuccess("Alert dismissed successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to dismiss alert.");
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Overdue Alerts
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Track overdue loans and manage alerts.
            </p>
          </div>

          <button
            onClick={fetchAlerts}
            className="flex items-center gap-2 rounded-lg border px-4 py-2 text-sm hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <div className="rounded-xl border bg-white p-5">
          <div className="mb-5 flex items-center gap-3">
            <AlertTriangle className="text-red-500" size={22} />
            <div>
              <h2 className="font-semibold text-gray-800">
                Active Overdue Alerts
              </h2>
              <p className="text-sm text-gray-500">
                {alerts.length} active alert(s)
              </p>
            </div>
          </div>

          {loading ? (
            <p className="py-8 text-center text-gray-500">
              Loading alerts...
            </p>
          ) : alerts.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle
                size={40}
                className="mx-auto mb-3 text-green-500"
              />
              <p className="font-medium text-gray-700">
                No active overdue alerts
              </p>
              <p className="mt-1 text-sm text-gray-500">
                All loans are up to date.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex flex-col justify-between gap-4 rounded-lg border border-red-100 bg-red-50/40 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1">
                    <h3 className="font-semibold text-gray-800">
                      {alert.loan?.item?.title || "Unknown item"}
                    </h3>

                    <p className="text-sm text-gray-600">
                      Borrower:{" "}
                      {alert.loan?.borrower?.name ||
                        alert.loan?.borrower?.email ||
                        "Unknown"}
                    </p>

                    <p className="text-sm text-gray-600">
                      Due date:{" "}
                      {alert.loan?.dueDate
                        ? new Date(alert.loan.dueDate).toLocaleDateString()
                        : "Not available"}
                    </p>
                  </div>

                  <button
                    onClick={() => handleDismiss(alert.id)}
                    className="rounded-lg bg-gray-800 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
                  >
                    Dismiss
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default Alerts;
