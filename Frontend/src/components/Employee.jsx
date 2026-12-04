import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import api from "../config/api";
import { employeeSchema } from "../schemas/validationSchemas";

function Employee() {
  const [employees, setEmployees] = useState([]);
  const [editId, setEditId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "Member",
    },
  });

  useEffect(() => {
    let active = true;

    api
      .get("/employees")
      .then((response) => {
        if (!active) return;
        setEmployees(Array.isArray(response.data) ? response.data : []);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Could not connect to backend (/api/employees). Make sure the backend server is running."
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick]);

  const fetchEmployees = () => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  const onSubmit = async (data) => {
    setError(null);
    setStatusMessage(null);

    try {
      if (editId) {
        await api.put(`/employees/${editId}`, data);
        setStatusMessage("Employee updated successfully.");
        setEditId(null);
      } else {
        await api.post("/employees", data);
        setStatusMessage("Employee added successfully.");
      }

      reset({ name: "", email: "", role: "Member" });
      fetchEmployees();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (editId ? "Error updating employee." : "Error adding employee.")
      );
    }
  };

  const handleEdit = (employee) => {
    setError(null);
    setStatusMessage(null);
    reset({
      name: employee.name,
      email: employee.email,
      role: employee.role || "Member",
    });
    setEditId(employee.id ?? employee._id);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this employee?")) {
      return;
    }

    setError(null);
    setStatusMessage(null);

    try {
      await api.delete(`/employees/${id}`);
      if (editId === id) {
        reset({ name: "", email: "", role: "Member" });
        setEditId(null);
      }
      setStatusMessage("Employee deleted successfully.");
      fetchEmployees();
    } catch (err) {
      setError(err.response?.data?.message || "Error deleting employee.");
    }
  };

  const resetForm = () => {
    reset({ name: "", email: "", role: "Member" });
    setEditId(null);
  };

  return (
    <section className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">
              Employee Directory (Express In-Memory API)
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Secured with Helmet.js & CORS restriction via{" "}
              <code className="text-xs bg-[#FAF3E1] px-2 py-0.5 rounded">
                /api/employees
              </code>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={fetchEmployees}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-[#FAF3E1] hover:bg-[#F5E7C6] text-sm font-semibold text-[#222222] transition disabled:opacity-60 self-start sm:self-auto"
          >
            {loading ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        {statusMessage && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
          >
            {statusMessage}
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="grid grid-cols-1 md:grid-cols-4 gap-4 items-start"
          noValidate
        >
          <div>
            <input
              type="text"
              placeholder="Employee Name"
              className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/50 px-4 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112]"
              {...register("name", {
                required: "Employee name is required",
              })}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <input
              type="email"
              placeholder="Employee Email"
              className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/50 px-4 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112]"
              {...register("email", {
                required: "Employee email is required",
              })}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div>
            <input
              type="text"
              placeholder="Role (e.g. Developer)"
              className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/50 px-4 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112]"
              {...register("role")}
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] px-5 py-3 text-sm font-bold text-white shadow-sm hover:opacity-90 transition disabled:opacity-60"
            >
              {isSubmitting
                ? "Saving..."
                : editId
                  ? "Update Employee"
                  : "Add Employee"}
            </button>

            {editId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-[#F5E7C6] bg-[#FAF3E1] px-4 py-3 text-sm font-semibold text-[#222222] hover:bg-[#F5E7C6] transition"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm overflow-hidden">
        <div className="p-6 flex items-center justify-between border-b border-gray-100">
          <h3 className="text-lg font-bold text-[#222222]">Employee List</h3>
          <span className="text-sm font-semibold text-[#FA8112]">
            {employees.length} {employees.length === 1 ? "Member" : "Members"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
            <thead className="bg-[#FAF3E1] text-gray-600 text-sm">
              <tr>
                <th className="px-6 py-4 font-semibold">Name</th>
                <th className="px-6 py-4 font-semibold">Email</th>
                <th className="px-6 py-4 font-semibold">Role</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && employees.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-8 text-center text-sm text-gray-500"
                  >
                    Loading employees...
                  </td>
                </tr>
              ) : employees.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-8 text-center text-sm text-gray-500"
                  >
                    No employees found. Add your first team member above.
                  </td>
                </tr>
              ) : (
                employees.map((employee) => {
                  const rowId = employee.id ?? employee._id;
                  return (
                    <tr
                      key={rowId}
                      className="hover:bg-[#FAF3E1]/50 transition"
                    >
                      <td className="px-6 py-4 font-semibold text-[#222222]">
                        {employee.name}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {employee.email}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {employee.role || "Member"}
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(employee)}
                          className="px-3.5 py-1.5 rounded-lg bg-[#FAF3E1] hover:bg-[#F5E7C6] text-xs font-semibold text-[#222222] transition"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rowId)}
                          className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 transition"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default Employee;
