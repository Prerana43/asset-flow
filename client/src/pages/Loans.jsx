
import { useEffect, useState } from "react";
import {
  BookOpen,
  Search,
  RefreshCw,
  UserPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  History,
  X,
} from "lucide-react";
import DashboardLayout from "../components/layout/DashboardLayout";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

export default function Loans() {
  const { user } = useAuth();

  const [loans, setLoans] = useState([]);
  const [items, setItems] = useState([]);
  const [members, setMembers] = useState([]);

  const [selectedItem, setSelectedItem] = useState("");
  const [selectedMember, setSelectedMember] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [sortBy, setSortBy] = useState("requestedAt");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
  });

  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [directIssuing, setDirectIssuing] = useState(false);

  const [selectedLoanIds, setSelectedLoanIds] = useState([]);
  const [bulkReturning, setBulkReturning] = useState(false);
  const [bulkResult, setBulkResult] = useState("");

  const [selectedLoan, setSelectedLoan] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isLibrarian = user?.role === "LIBRARIAN";

  // Fetch loans
  const fetchLoans = async () => {
    try {
      setLoading(true);
      setError("");

      if (isLibrarian) {
        const response = await api.get("/loans", {
          params: {
            search,
            status,
            sortBy,
            order,
            page,
            limit,
          },
        });

        setLoans(response.data.loans || []);

        setPagination(
          response.data.pagination || {
            total: 0,
            totalPages: 1,
          }
        );
      } else {
        const response = await api.get("/loans/mine");
        const data = response.data.data || [];

        setLoans(data);

        setPagination({
          total: data.length,
          totalPages: Math.max(1, Math.ceil(data.length / limit)),
        });
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load loans."
      );
    } finally {
      setLoading(false);
    }
  };

  // Fetch catalogue items
  const fetchItems = async () => {
    try {
      const response = await api.get("/items", {
        params: { limit: 100 },
      });

      setItems(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load catalogue."
      );
    }
  };

  // Fetch registered members
  const fetchMembers = async () => {
    try {
      const response = await api.get("/auth/members");
      setMembers(response.data.data || []);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load members."
      );
    }
  };

  // Load dropdown data
  useEffect(() => {
    fetchItems();

    if (isLibrarian) {
      fetchMembers();
    }
  }, [isLibrarian]);

  // Fetch loans whenever filters or pagination change
  useEffect(() => {
    fetchLoans();
  }, [isLibrarian, search, status, sortBy, order, page, limit]);

  // Member requests an item
  const requestLoan = async (e) => {
    e.preventDefault();

    if (!selectedItem) return;

    try {
      setRequesting(true);
      setMessage("");
      setError("");

      await api.post("/loans", {
        itemId: selectedItem,
      });

      setMessage("Loan request submitted successfully.");
      setSelectedItem("");

      await fetchLoans();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to submit request."
      );
    } finally {
      setRequesting(false);
    }
  };

  // Librarian directly issues an item
  const directIssue = async (e) => {
    e.preventDefault();

    if (!selectedItem || !selectedMember || !dueDate) {
      setError("Please select an item, member and due date.");
      return;
    }

    if (new Date(`${dueDate}T00:00:00`) <= new Date()) {
      setError("Due date must be in the future.");
      return;
    }

    try {
      setDirectIssuing(true);
      setMessage("");
      setError("");

      await api.post("/loans/direct", {
        itemId: selectedItem,
        borrowerId: selectedMember,
        dueDate,
      });

      setMessage("Item issued successfully.");

      setSelectedItem("");
      setSelectedMember("");
      setDueDate("");
      setPage(1);

      await fetchLoans();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to issue item directly."
      );
    } finally {
      setDirectIssuing(false);
    }
  };

  // Librarian loan actions
  const handleLoanAction = async (loanId, action) => {
    const labels = {
      issue: "issue this loan",
      return: "return this item",
      lost: "mark this item as lost",
    };

    if (!window.confirm(`Are you sure you want to ${labels[action]}?`)) {
      return;
    }

    try {
      setError("");
      setMessage("");

      let payload = {};

      if (action === "issue") {
        const enteredDate = window.prompt(
          "Enter the due date (YYYY-MM-DD):"
        );

        if (!enteredDate) return;

        if (
          Number.isNaN(new Date(enteredDate).getTime()) ||
          new Date(enteredDate) <= new Date()
        ) {
          setError("Please enter a valid future due date.");
          return;
        }

        payload = { dueDate: enteredDate };
      }

      await api.patch(`/loans/${loanId}/${action}`, payload);

      setSelectedLoanIds([]);
      setBulkResult("");
      setMessage("Loan successfully updated.");

      await fetchLoans();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update loan."
      );
    }
  };

  // Select or deselect an individual loan
  const toggleLoanSelection = (loanId) => {
    setSelectedLoanIds((current) => {
      if (current.includes(loanId)) {
        return current.filter((id) => id !== loanId);
      }

      if (current.length >= 100) {
        setError("You can select a maximum of 100 loans.");
        return current;
      }

      setError("");
      return [...current, loanId];
    });
  };

  // Calculate overdue status
  const getStatus = (loan) => {
    if (
      loan.status === "ISSUED" &&
      loan.dueDate &&
      new Date(loan.dueDate) < new Date()
    ) {
      return "OVERDUE";
    }

    return loan.status;
  };

  // Member-side search
  const memberFilteredLoans = loans.filter((loan) => {
    const query = search.toLowerCase();

    return (
      loan.item?.title?.toLowerCase().includes(query) ||
      loan.status?.toLowerCase().includes(query)
    );
  });

  const memberTotalPages = Math.max(
    1,
    Math.ceil(memberFilteredLoans.length / limit)
  );

  const displayedLoans = isLibrarian
    ? loans
    : memberFilteredLoans.slice(
        (page - 1) * limit,
        page * limit
      );

  const totalPages = isLibrarian
    ? Math.max(1, pagination.totalPages || 1)
    : memberTotalPages;

  const totalRecords = isLibrarian
    ? pagination.total || 0
    : memberFilteredLoans.length;

  const issuedLoansOnPage = displayedLoans.filter(
    (loan) => loan.status === "ISSUED"
  );

  const allIssuedSelected =
    issuedLoansOnPage.length > 0 &&
    issuedLoansOnPage.every((loan) =>
      selectedLoanIds.includes(loan.id)
    );

  // Select all issued loans on current page
  const toggleSelectAll = () => {
    const issuedIds = issuedLoansOnPage.map((loan) => loan.id);

    if (allIssuedSelected) {
      setSelectedLoanIds((current) =>
        current.filter((id) => !issuedIds.includes(id))
      );
    } else {
      const otherSelections = selectedLoanIds.filter(
        (id) => !issuedIds.includes(id)
      );

      const availableSlots = 100 - otherSelections.length;

      if (issuedIds.length > availableSlots) {
        setError("You can select a maximum of 100 loans.");
      }

      setSelectedLoanIds([
        ...otherSelections,
        ...issuedIds.slice(0, availableSlots),
      ]);
    }
  };

  // Bulk return selected loans
  const handleBulkReturn = async () => {
    if (selectedLoanIds.length === 0) {
      setError("Please select at least one loan.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to return ${selectedLoanIds.length} selected loan(s)?`
    );

    if (!confirmed) return;

    try {
      setBulkReturning(true);
      setError("");
      setBulkResult("");

      const response = await api.post("/loans/bulk-return", {
        loanIds: selectedLoanIds,
      });

      const results =
        response.data.results ||
        response.data.data ||
        [];

      const successCount = results.filter(
        (result) => result.success
      ).length;

      const failedCount = results.length - successCount;

      setBulkResult(
        failedCount === 0
          ? `Successfully returned ${successCount} loan(s).`
          : `Returned ${successCount} loan(s). ${failedCount} failed.`
      );

      setSelectedLoanIds([]);

      await fetchLoans();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to process bulk return."
      );
    } finally {
      setBulkReturning(false);
    }
  };

  // Export issued loans as CSV
  const handleExportCSV = async () => {
    try {
      setError("");

      const response = await api.get("/loans/export/csv", {
        responseType: "blob",
      });

      const blob = new Blob([response.data], {
        type: "text/csv",
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "issued-loans.csv";

      document.body.appendChild(link);
      link.click();

      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError("Failed to export loans CSV.");
    }
  };

  // Reset selections when filters or pagination change
  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
    setSelectedLoanIds([]);
    setBulkResult("");
  };

  const handleStatusChange = (value) => {
    setStatus(value);
    setPage(1);
    setSelectedLoanIds([]);
    setBulkResult("");
  };

  const handleSortChange = (value) => {
    setSortBy(value);
    setPage(1);
    setSelectedLoanIds([]);
  };

  const handleOrderChange = (value) => {
    setOrder(value);
    setPage(1);
    setSelectedLoanIds([]);
  };

  const handleLimitChange = (value) => {
    setLimit(Number(value));
    setPage(1);
    setSelectedLoanIds([]);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    setSelectedLoanIds([]);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">

        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">
              Loan Management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              {isLibrarian
                ? "Manage item lending and returns."
                : "Track your requests and borrowed items."}
            </p>
          </div>

          <button
            onClick={fetchLoans}
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm hover:bg-slate-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {/* Messages */}
        {message && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {bulkResult && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            <p className="font-medium">{bulkResult}</p>
          </div>
        )}

        {/* Direct Issue */}
        {isLibrarian && (
          <form
            onSubmit={directIssue}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="mb-4 flex items-center gap-2">
              <UserPlus size={20} className="text-blue-600" />

              <div>
                <h2 className="font-semibold text-slate-800">
                  Direct Issue
                </h2>
                <p className="text-sm text-slate-500">
                  Issue an item directly to a registered member.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Select Item
                </label>

                <select
                  value={selectedItem}
                  onChange={(e) => setSelectedItem(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Choose an item</option>

                  {items
                    .filter((item) => !item.archived)
                    .map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title} ({item.code})
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Select Member
                </label>

                <select
                  value={selectedMember}
                  onChange={(e) => setSelectedMember(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                >
                  <option value="">Choose a member</option>

                  {members.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} ({member.email})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Due Date
                </label>

                <input
                  type="date"
                  value={dueDate}
                  min={new Date().toLocaleDateString("en-CA")}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={
                directIssuing || !items.length || !members.length
              }
              className="mt-4 rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {directIssuing ? "Issuing..." : "Issue Item"}
            </button>
          </form>
        )}

        {/* Member Request */}
        {!isLibrarian && (
          <form
            onSubmit={requestLoan}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <h2 className="mb-4 font-semibold text-slate-800">
              Request an Item
            </h2>

            <div className="flex flex-col gap-3 sm:flex-row">
              <select
                value={selectedItem}
                onChange={(e) => setSelectedItem(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2"
                required
              >
                <option value="">Select an available item</option>

                {items
                  .filter((item) => !item.archived)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} ({item.code})
                    </option>
                  ))}
              </select>

              <button
                type="submit"
                disabled={requesting}
                className="rounded-lg bg-blue-600 px-5 py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {requesting ? "Submitting..." : "Request Item"}
              </button>
            </div>
          </form>
        )}

        {/* Loans Table */}
        <div className="rounded-xl border border-slate-200 bg-white">

          {/* Filters */}
          <div className="space-y-4 border-b border-slate-100 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-800">
                  {isLibrarian ? "All Loans" : "My Loans"}
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  {totalRecords} matching records
                </p>
              </div>

              {isLibrarian && (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm text-slate-500">
                    {selectedLoanIds.length} selected
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedLoanIds([])}
                    disabled={selectedLoanIds.length === 0}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
                  >
                    Clear Selection
                  </button>

                  <button
                    type="button"
                    onClick={handleBulkReturn}
                    disabled={
                      selectedLoanIds.length === 0 || bulkReturning
                    }
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {bulkReturning ? "Returning..." : "Bulk Return"}
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">

              {/* Search */}
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  value={search}
                  onChange={(e) =>
                    handleSearchChange(e.target.value)
                  }
                  placeholder={
                    isLibrarian
                      ? "Search item or borrower..."
                      : "Search my loans..."
                  }
                  className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm"
                />
              </div>

              {/* Status Filter */}
              {isLibrarian && (
                <select
                  value={status}
                  onChange={(e) =>
                    handleStatusChange(e.target.value)
                  }
                  className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="">All Statuses</option>
                  <option value="REQUESTED">Requested</option>
                  <option value="ISSUED">Issued</option>
                  <option value="OVERDUE">Overdue</option>
                  <option value="RETURNED">Returned</option>
                  <option value="LOST">Lost</option>
                </select>
              )}

              {/* Sort By */}
              {isLibrarian && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">
                    Sort By
                  </label>

                  <select
                    value={sortBy}
                    onChange={(e) => handleSortChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="requestedAt">Request Date</option>
                    <option value="dueDate">Due Date</option>
                    <option value="status">Status</option>
                  </select>
                </div>
              )}

              {/* Sort Order */}
              {isLibrarian && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-500">
                    Sort Order
                  </label>

                  <select
                    value={order}
                    onChange={(e) => handleOrderChange(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="asc">
                      Ascending (Earliest First)
                    </option>
                    <option value="desc">
                      Descending (Latest First)
                    </option>
                  </select>
                </div>
              )}
            </div>

            {/* Export CSV */}
            {isLibrarian && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  <Download size={18} />
                  Export CSV
                </button>
              </div>
            )}
          </div>

          {/* Table */}
          {loading ? (
            <div className="p-10 text-center text-slate-500">
              Loading loans...
            </div>
          ) : displayedLoans.length === 0 ? (
            <div className="flex flex-col items-center p-12 text-center">
              <BookOpen size={35} className="mb-3 text-slate-300" />

              <p className="font-medium text-slate-700">
                No loans found
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    {isLibrarian && (
                      <th className="px-5 py-3">
                        <input
                          type="checkbox"
                          checked={allIssuedSelected}
                          onChange={toggleSelectAll}
                          aria-label="Select all issued loans on this page"
                        />
                      </th>
                    )}

                    <th className="px-5 py-3">Item</th>

                    {isLibrarian && (
                      <th className="px-5 py-3">Borrower</th>
                    )}

                    <th className="px-5 py-3">Requested</th>
                    <th className="px-5 py-3">Due Date</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">History</th>

                    {isLibrarian && (
                      <th className="px-5 py-3">Actions</th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {displayedLoans.map((loan) => {
                    const currentStatus = getStatus(loan);

                    return (
                      <tr key={loan.id} className="hover:bg-slate-50">
                        {isLibrarian && (
                          <td className="px-5 py-4">
                            {loan.status === "ISSUED" && (
                              <input
                                type="checkbox"
                                checked={selectedLoanIds.includes(loan.id)}
                                onChange={() =>
                                  toggleLoanSelection(loan.id)
                                }
                                aria-label={`Select loan for ${
                                  loan.item?.title || "item"
                                }`}
                              />
                            )}
                          </td>
                        )}

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-800">
                            {loan.item?.title || "Unknown item"}
                          </p>

                          <p className="text-xs text-slate-500">
                            {loan.item?.code || ""}
                          </p>
                        </td>

                        {isLibrarian && (
                          <td className="px-5 py-4 text-slate-600">
                            {loan.borrower?.name || "Unknown"}
                          </td>
                        )}

                        <td className="px-5 py-4 text-slate-600">
                          {loan.requestedAt
                            ? new Date(
                                loan.requestedAt
                              ).toLocaleDateString()
                            : "-"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {loan.dueDate
                            ? new Date(
                                loan.dueDate
                              ).toLocaleDateString()
                            : "-"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                              currentStatus === "OVERDUE"
                                ? "bg-red-100 text-red-700"
                                : currentStatus === "ISSUED"
                                ? "bg-blue-100 text-blue-700"
                                : currentStatus === "RETURNED"
                                ? "bg-green-100 text-green-700"
                                : currentStatus === "LOST"
                                ? "bg-slate-200 text-slate-700"
                                : "bg-amber-100 text-amber-700"
                            }`}
                          >
                            {currentStatus}
                          </span>
                        </td>

                        {/* Loan History Button */}
                        <td className="px-5 py-4">
                          <button
                            onClick={() => setSelectedLoan(loan)}
                            className="flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-1.5 text-xs font-medium text-blue-600 hover:bg-blue-50"
                          >
                            <History size={15} />
                            View History
                          </button>
                        </td>

                        {isLibrarian && (
                          <td className="px-5 py-4">
                            <div className="flex flex-wrap gap-2">
                              {loan.status === "REQUESTED" && (
                                <button
                                  onClick={() =>
                                    handleLoanAction(loan.id, "issue")
                                  }
                                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                                >
                                  Issue
                                </button>
                              )}

                              {loan.status === "ISSUED" && (
                                <>
                                  <button
                                    onClick={() =>
                                      handleLoanAction(loan.id, "return")
                                    }
                                    className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700"
                                  >
                                    Return
                                  </button>

                                  <button
                                    onClick={() =>
                                      handleLoanAction(loan.id, "lost")
                                    }
                                    className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                                  >
                                    Mark Lost
                                  </button>
                                </>
                              )}

                              {["RETURNED", "LOST"].includes(loan.status) && (
                                <span className="text-xs text-slate-400">
                                  No actions
                                </span>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalRecords > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <span>Rows per page:</span>

                <select
                  value={limit}
                  onChange={(e) =>
                    handleLimitChange(e.target.value)
                  }
                  className="rounded-lg border border-slate-300 px-2 py-1"
                >
                  <option value={5}>5</option>
                  <option value={10}>10</option>
                  <option value={20}>20</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>

                <span>
                  Page {page} of {totalPages}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page <= 1}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page >= totalPages}
                  className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Loan History Modal */}
        {selectedLoan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">

              {/* Modal Header */}
              <div className="flex items-center justify-between border-b p-5">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Loan History
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    {selectedLoan.item?.title || "Unknown item"}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedLoan(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  aria-label="Close loan history"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Timeline */}
              <div className="p-6">
                {!selectedLoan.events?.length ? (
                  <p className="py-8 text-center text-slate-500">
                    No history available for this loan.
                  </p>
                ) : (
                  <div className="relative space-y-6">
                    {selectedLoan.events.map((event, index) => (
                      <div
                        key={event.id || index}
                        className="relative flex gap-4"
                      >
                        <div className="flex flex-col items-center">
                          <div className="z-10 flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                            <History size={17} />
                          </div>

                          {index !== selectedLoan.events.length - 1 && (
                            <div className="absolute left-[17px] top-9 h-full w-0.5 bg-slate-200" />
                          )}
                        </div>

                        <div className="flex-1 pb-2">
                          <h3 className="font-semibold text-slate-800">
                            {event.eventType}
                          </h3>

                          <p className="mt-1 text-sm text-slate-600">
                            {event.note || "No additional notes"}
                          </p>

                          <p className="mt-2 text-xs text-slate-500">
                            By: {event.actor?.name || "Unknown user"}
                          </p>

                          <p className="text-xs text-slate-400">
                            {event.createdAt
                              ? new Date(event.createdAt).toLocaleString()
                              : "Date unavailable"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="border-t p-4 text-right">
                <button
                  onClick={() => setSelectedLoan(null)}
                  className="rounded-lg bg-slate-800 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
