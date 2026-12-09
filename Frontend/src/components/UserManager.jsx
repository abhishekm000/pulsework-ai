import { useEffect, useState } from "react";
import {
  createAdminEmployee,
  deleteAdminEmployee,
  getAdminEmployees,
  updateAdminEmployee,
  updateAdminEmployeeStatus,
} from "../services/adminService";

function UserManager() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState("");
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    jobTitle: "",
    department: "",
  });

  const loadEmployees = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAdminEmployees({ limit: 100, search });
      // Filter to show employees (role === "user") in employee management
      setEmployees((data.users || []).filter((u) => u.role === "user"));
    } catch (err) {
      setError(err.response?.data?.message || "Could not load employees.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEmployees();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    if (!form.name.trim() || !form.email.trim()) {
      setError("Name and email are required.");
      return;
    }

    if (!editId && form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    try {
      setSubmitting(true);
      if (editId) {
        const payload = {
          name: form.name.trim(),
          email: form.email.trim(),
          jobTitle: form.jobTitle.trim(),
          department: form.department.trim(),
        };
        if (form.password.trim()) {
          payload.password = form.password;
        }
        await updateAdminEmployee(editId, payload);
        setStatusMessage("Employee details updated successfully.");
        setEditId(null);
      } else {
        await createAdminEmployee({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          jobTitle: form.jobTitle.trim(),
          department: form.department.trim(),
          role: "user",
        });
        setStatusMessage("Employee account created successfully.");
      }

      setForm({ name: "", email: "", password: "", jobTitle: "", department: "" });
      loadEmployees();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (editId ? "Failed to update employee." : "Failed to create employee.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (emp) => {
    setEditId(emp._id);
    setForm({
      name: emp.name || emp.fullName || "",
      email: emp.email || "",
      password: "",
      jobTitle: emp.jobTitle || "",
      department: emp.department || "",
    });
    setError(null);
    setStatusMessage(null);
  };

  const handleToggleStatus = async (emp) => {
    try {
      const nextActive = !emp.isActive;
      await updateAdminEmployeeStatus(emp._id, { isActive: nextActive });
      setStatusMessage(
        `${emp.name} is now ${nextActive ? "Active" : "Inactive"}.`
      );
      loadEmployees();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status.");
    }
  };

  const handleDelete = async (emp) => {
    if (!window.confirm(`Delete employee "${emp.name}"?`)) return;
    try {
      await deleteAdminEmployee(emp._id);
      setStatusMessage(`Employee "${emp.name}" deleted.`);
      loadEmployees();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete employee.");
    }
  };

  const filtered = employees.filter((e) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      (e.name || "").toLowerCase().includes(q) ||
      (e.email || "").toLowerCase().includes(q) ||
      (e.department || "").toLowerCase().includes(q)
    );
  });

  return (
    <section className="space-y-6">
      {/* CREATE / EDIT EMPLOYEE FORM */}
      <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">
              {editId ? "Edit Employee" : "Create New Employee"}
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Manage employee accounts. Passwords are encrypted with bcryptjs (10 rounds).
            </p>
          </div>
          {editId && (
            <button
              type="button"
              onClick={() => {
                setEditId(null);
                setForm({ name: "", email: "", password: "", jobTitle: "", department: "" });
              }}
              className="px-3 py-1.5 rounded-lg bg-[#FAF3E1] text-xs font-semibold"
            >
              Cancel Edit
            </button>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {statusMessage && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {statusMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Employee Full Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
          />
          <input
            type="email"
            placeholder="Employee Email *"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
          />
          <input
            type="password"
            placeholder={editId ? "New Password (optional)" : "Unique Password * (min 8 chars)"}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
          />
          <input
            type="text"
            placeholder="Job Title (e.g. Developer)"
            value={form.jobTitle}
            onChange={(e) => setForm({ ...form, jobTitle: e.target.value })}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
          />
          <input
            type="text"
            placeholder="Department (e.g. Engineering)"
            value={form.department}
            onChange={(e) => setForm({ ...form, department: e.target.value })}
            className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-[#FA8112]"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white font-semibold text-sm py-2.5 px-6 hover:opacity-90 disabled:opacity-60"
          >
            {submitting
              ? "Saving..."
              : editId
              ? "Update Employee"
              : "+ Create Employee"}
          </button>
        </form>
      </div>

      {/* EMPLOYEE LIST */}
      <div className="bg-white rounded-2xl border border-[#F5E7C6] p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <h3 className="text-lg font-bold text-[#222222]">
            Employees ({filtered.length})
          </h3>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Search employees..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-xl border border-gray-300 px-4 py-2 text-sm outline-none focus:border-[#FA8112]"
            />
            <button
              type="button"
              onClick={loadEmployees}
              className="px-4 py-2 rounded-xl bg-[#FAF3E1] text-sm font-semibold hover:bg-[#F5E7C6]"
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-gray-500 py-6 text-center">Loading employees...</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-gray-500 py-6 text-center">No employees found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#F5E7C6] text-gray-500 text-xs uppercase">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Department / Title</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5E7C6]/60">
                {filtered.map((emp) => (
                  <tr key={emp._id} className="hover:bg-[#FAF3E1]/40">
                    <td className="py-3 px-4 font-semibold text-[#222222]">
                      {emp.name}
                    </td>
                    <td className="py-3 px-4 text-gray-600">{emp.email}</td>
                    <td className="py-3 px-4 text-gray-600">
                      {[emp.jobTitle, emp.department].filter(Boolean).join(" • ") || "—"}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(emp)}
                        className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                          emp.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {emp.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleEdit(emp)}
                        className="px-3 py-1.5 rounded-lg bg-[#FAF3E1] hover:bg-[#F5E7C6] text-xs font-semibold"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(emp)}
                        className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default UserManager;
