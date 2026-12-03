
import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import DashboardLayout from "../components/layout/DashboardLayout";
import {
  Search,
  Plus,
  Pencil,
  Archive,
  RotateCcw,
  X,
  Package,
  Users,
} from "lucide-react";

const emptyForm = {
  title: "",
  category: "",
  code: "",
  description: "",
};

export default function Items() {
  const { user } = useAuth();
  const isLibrarian = user?.role === "LIBRARIAN";

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Custodian management state
  const [custodianItem, setCustodianItem] = useState(null);
  const [librarians, setLibrarians] = useState([]);
  const [selectedLibrarians, setSelectedLibrarians] = useState([]);
  const [custodianLoading, setCustodianLoading] = useState(false);
  const [custodianSaving, setCustodianSaving] = useState(false);
  const [custodianError, setCustodianError] = useState("");

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/items", {
        params: {
          search,
          category: category || undefined,
          archived: showArchived ? "true" : "false",
          page,
          limit: 10,
        },
      });

      setItems(response.data.data || []);

      const pagination = response.data.pagination || {};
      setTotalPages(pagination.totalPages || 1);
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to load catalogue items."
      );
    } finally {
      setLoading(false);
    }
  }, [search, category, showArchived, page]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const openCreateForm = () => {
    setEditingItem(null);
    setForm(emptyForm);
    setFormError("");
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || "",
      category: item.category || "",
      code: item.code || "",
      description: item.description || "",
    });
    setFormError("");
    setShowForm(true);
  };

  const handleFormChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      if (editingItem) {
        await api.put(`/items/${editingItem.id}`, form);
      } else {
        await api.post("/items", form);
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingItem(null);
      await fetchItems();
    } catch (err) {
      setFormError(
        err.response?.data?.message || "Unable to save this item."
      );
    } finally {
      setSaving(false);
    }
  };

  // Open custodian management
  const openCustodianManager = async (item) => {
    setCustodianItem(item);
    setCustodianError("");
    setCustodianLoading(true);

    try {
      const [librarianResponse, itemResponse] = await Promise.all([
        api.get("/items/librarians"),
        api.get(`/items/${item.id}`),
      ]);

      const librarianList = librarianResponse.data.data || [];
      const currentItem = itemResponse.data.data;

      setLibrarians(librarianList);

      setSelectedLibrarians(
        (currentItem.custodians || []).map(
          (custodian) => custodian.user.id
        )
      );
    } catch (err) {
      setCustodianError(
        err.response?.data?.message ||
          "Unable to load librarian information."
      );
    } finally {
      setCustodianLoading(false);
    }
  };

  const toggleLibrarian = (librarianId) => {
    setSelectedLibrarians((current) =>
      current.includes(librarianId)
        ? current.filter((id) => id !== librarianId)
        : [...current, librarianId]
    );
  };

  // Save custodian assignments
  const handleSaveCustodians = async () => {
    if (!custodianItem) return;

    setCustodianSaving(true);
    setCustodianError("");

    try {
      await api.put(`/items/${custodianItem.id}/custodians`, {
        librarianIds: selectedLibrarians,
      });

      setCustodianItem(null);
      await fetchItems();
    } catch (err) {
      setCustodianError(
        err.response?.data?.message ||
          "Unable to update custodians."
      );
    } finally {
      setCustodianSaving(false);
    }
  };

  const handleArchive = async (item) => {
    const confirmed = window.confirm(
      `Are you sure you want to archive "${item.title}"?`
    );

    if (!confirmed) return;

    try {
      await api.patch(`/items/${item.id}/archive`);
      await fetchItems();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to archive this item."
      );
    }
  };

  const handleRestore = async (item) => {
    try {
      await api.patch(`/items/${item.id}/restore`);
      await fetchItems();
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to restore this item."
      );
    }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-7">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">
            Catalogue
          </h1>
          <p className="text-slate-500 mt-1">
            Browse and manage registered assets.
          </p>
        </div>

        {isLibrarian && !showArchived && (
          <button
            onClick={openCreateForm}
            className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700"
          >
            <Plus size={18} />
            Add New Item
          </button>
        )}
      </div>

      {isLibrarian && (
        <div className="flex flex-wrap gap-2 mb-5">
          <button
            onClick={() => {
              setShowArchived(false);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              !showArchived
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-600 border"
            }`}
          >
            Active Items
          </button>

          <button
            onClick={() => {
              setShowArchived(true);
              setPage(1);
            }}
            className={`px-4 py-2 rounded-lg text-sm font-medium ${
              showArchived
                ? "bg-blue-600 text-white"
                : "bg-white text-slate-600 border"
            }`}
          >
            Archived Items
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="bg-white border border-slate-200 rounded-xl p-4 mb-6 flex flex-col md:flex-row gap-3"
      >
        <div className="relative flex-1">
          <Search
            size={19}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by title, category, or code..."
            className="w-full border border-slate-300 rounded-lg py-3 pl-10 pr-3 outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <input
          type="text"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          placeholder="Filter by category"
          className="md:w-52 border border-slate-300 rounded-lg px-3 py-3 outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button
          type="submit"
          className="bg-slate-800 text-white px-6 py-3 rounded-lg hover:bg-slate-700"
        >
          Search
        </button>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 mb-5">
          {error}
        </div>
      )}

      {/* Add/Edit Item Form */}
      {showForm && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-slate-800">
              {editingItem ? "Edit Catalogue Item" : "Add New Item"}
            </h2>

            <button
              onClick={() => setShowForm(false)}
              className="text-slate-500 hover:text-slate-800"
              type="button"
            >
              <X size={21} />
            </button>
          </div>

          {formError && (
            <p className="bg-red-50 text-red-700 rounded-lg p-3 mb-4 text-sm">
              {formError}
            </p>
          )}

          <form
            onSubmit={handleSave}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-sm font-medium mb-2">
                Item title
              </label>
              <input
                name="title"
                value={form.title}
                onChange={handleFormChange}
                required
                className="w-full border rounded-lg px-3 py-2.5"
                placeholder="Dell Laptop"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Category
              </label>
              <input
                name="category"
                value={form.category}
                onChange={handleFormChange}
                required
                className="w-full border rounded-lg px-3 py-2.5"
                placeholder="Electronics"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Identifying code
              </label>
              <input
                name="code"
                value={form.code}
                onChange={handleFormChange}
                required
                className="w-full border rounded-lg px-3 py-2.5"
                placeholder="AST001"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Description
              </label>
              <input
                name="description"
                value={form.description}
                onChange={handleFormChange}
                className="w-full border rounded-lg px-3 py-2.5"
                placeholder="Optional item description"
              />
            </div>

            <div className="md:col-span-2 flex gap-3">
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingItem
                    ? "Save Changes"
                    : "Create Item"}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="border px-5 py-2.5 rounded-lg text-slate-600"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custodian Management Panel */}
      {custodianItem && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 mb-6 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-800">
                Manage Custodians
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Assign librarians to {custodianItem.title}
              </p>
            </div>

            <button
              onClick={() => setCustodianItem(null)}
              className="text-slate-500 hover:text-slate-800"
            >
              <X size={21} />
            </button>
          </div>

          <p className="text-sm text-slate-500 mb-4">
            Select one or more librarians responsible for this item.
            Your own account must remain selected when saving assignments.
          </p>

          {custodianError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 mb-4 text-sm">
              {custodianError}
            </div>
          )}

          {custodianLoading ? (
            <p className="text-sm text-slate-500 py-5">
              Loading librarians...
            </p>
          ) : librarians.length === 0 ? (
            <p className="text-sm text-slate-500 py-5">
              No librarian accounts found.
            </p>
          ) : (
            <div className="space-y-3 mb-5">
              {librarians.map((librarian) => (
                <label
                  key={librarian.id}
                  className="flex items-center gap-3 border rounded-lg p-3 cursor-pointer hover:bg-slate-50"
                >
                  <input
                    type="checkbox"
                    checked={selectedLibrarians.includes(librarian.id)}
                    onChange={() => toggleLibrarian(librarian.id)}
                    className="w-4 h-4 accent-blue-600"
                  />

                  <div>
                    <p className="font-medium text-sm text-slate-800">
                      {librarian.name}
                      {librarian.id === user?.id && (
                        <span className="text-blue-600 ml-2">(You)</span>
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {librarian.email}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleSaveCustodians}
              disabled={custodianLoading || custodianSaving}
              className="bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 disabled:opacity-60"
            >
              {custodianSaving ? "Saving..." : "Save Custodians"}
            </button>

            <button
              onClick={() => setCustodianItem(null)}
              className="border px-5 py-2.5 rounded-lg text-slate-600"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Catalogue Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-slate-500">
            Loading catalogue...
          </div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center">
            <Package size={38} className="mx-auto text-slate-300 mb-3" />
            <h3 className="font-semibold text-slate-700">
              No items found
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              Try changing your search or filter.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b">
                  <tr>
                    <th className="px-5 py-4 text-xs font-semibold text-slate-500 uppercase">
                      Item
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold text-slate-500 uppercase">
                      Category
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold text-slate-500 uppercase">
                      Code
                    </th>
                    <th className="px-5 py-4 text-xs font-semibold text-slate-500 uppercase">
                      Status
                    </th>
                    {isLibrarian && (
                      <th className="px-5 py-4 text-xs font-semibold text-slate-500 uppercase">
                        Actions
                      </th>
                    )}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {item.title}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                          {item.description || "No description"}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {item.category}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {item.code}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`text-xs font-medium px-3 py-1 rounded-full ${
                            item.archived
                              ? "bg-slate-100 text-slate-600"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {item.archived ? "Archived" : "Active"}
                        </span>
                      </td>

                      {isLibrarian && (
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            {!item.archived ? (
                              <>
                                <button
                                  onClick={() => openEditForm(item)}
                                  title="Edit item"
                                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                                >
                                  <Pencil size={17} />
                                </button>

                                <button
                                  onClick={() => openCustodianManager(item)}
                                  title="Manage custodians"
                                  className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg"
                                >
                                  <Users size={17} />
                                </button>

                                <button
                                  onClick={() => handleArchive(item)}
                                  title="Archive item"
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                >
                                  <Archive size={17} />
                                </button>
                              </>
                            ) : (
                              <button
                                onClick={() => handleRestore(item)}
                                title="Restore item"
                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                              >
                                <RotateCcw size={17} />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between p-4 border-t">
              <p className="text-sm text-slate-500">
                Page {page} of {totalPages}
              </p>

              <div className="flex gap-2">
                <button
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  disabled={page === 1}
                  className="border rounded-lg px-4 py-2 text-sm disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  onClick={() =>
                    setPage((current) =>
                      Math.min(totalPages, current + 1)
                    )
                  }
                  disabled={page >= totalPages}
                  className="border rounded-lg px-4 py-2 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
