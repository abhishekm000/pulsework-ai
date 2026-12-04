import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
} from "../services/userService";
import {
  createUserSchema,
  updateUserSchema,
} from "../schemas/validationSchemas";

const ROLES = ["Member", "Employee", "Manager", "Admin"];

function UserManager({ onUsersChanged }) {
  const [users, setUsers] = useState([]);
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
    resolver: zodResolver(editId ? updateUserSchema : createUserSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      role: "Member",
    },
  });

  useEffect(() => {
    let active = true;

    getUsers()
      .then((list) => {
        if (!active) return;
        setUsers(list);
        setError(null);
        setLoading(false);
        onUsersChanged?.(list);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            "Could not load users from MongoDB (/api/users)."
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadTick, onUsersChanged]);

  const refreshUsers = () => {
    setLoading(true);
    setError(null);
    setReloadTick((prev) => prev + 1);
  };

  const onSubmit = async (formData) => {
    setError(null);
    setStatusMessage(null);

    try {
      if (editId) {
        const payload = {
          fullName: formData.fullName,
          email: formData.email,
          role: formData.role,
        };
        if (formData.password?.trim()) {
          payload.password = formData.password;
        }
        await updateUser(editId, payload);
        setStatusMessage("User updated in MongoDB successfully.");
        setEditId(null);
      } else {
        await createUser(formData);
        setStatusMessage("User created in MongoDB successfully.");
      }

      reset({ fullName: "", email: "", password: "", role: "Member" });
      refreshUsers();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          (editId ? "Error updating user." : "Error creating user.")
      );
    }
  };

  const handleEdit = (user) => {
    setError(null);
    setStatusMessage(null);
    reset({
      fullName: user.fullName,
      email: user.email,
      password: "",
      role: user.role || "Member",
    });
    setEditId(user._id);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this user?")) return;

    setError(null);
    setStatusMessage(null);
    try {
      await deleteUser(id);
      if (editId === id) {
        reset({ fullName: "", email: "", password: "", role: "Member" });
        setEditId(null);
      }
      setStatusMessage("User deleted from MongoDB.");
      refreshUsers();
    } catch (err) {
      setError(err.response?.data?.message || "Error deleting user.");
    }
  };

  const cancelEdit = () => {
    reset({ fullName: "", email: "", password: "", role: "Member" });
    setEditId(null);
  };

  return (
    <section className="space-y-6">
      <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h2 className="text-xl font-bold text-[#222222]">
              Team & User Management
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Sanitized User CRUD backed by MongoDB Atlas (
              <code className="text-xs bg-[#FAF3E1] px-2 py-0.5 rounded">
                /api/users
              </code>
              ). Passwords are hashed and never returned.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshUsers}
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
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start"
          noValidate
        >
          <div>
            <input
              type="text"
              placeholder="Full Name"
              className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/50 px-4 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112]"
              {...register("fullName", {
                required: "Full name is required",
                minLength: {
                  value: 3,
                  message: "At least 3 characters",
                },
              })}
            />
            {errors.fullName && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <input
              type="email"
              placeholder="Email Address"
              className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/50 px-4 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112]"
              {...register("email", {
                required: "Email is required",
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
              type="password"
              placeholder={
                editId ? "New Password (optional)" : "Password (min 8 chars)"
              }
              className="w-full rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/50 px-4 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112]"
              {...register("password", {
                validate: (val) => {
                  if (!editId && (!val || val.length < 8)) {
                    return "Password must be at least 8 characters";
                  }
                  if (editId && val && val.length < 8) {
                    return "Password must be at least 8 characters";
                  }
                  return true;
                },
              })}
            />
            {errors.password && (
              <p className="mt-1 text-xs text-red-600" role="alert">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              className="rounded-xl border border-[#F5E7C6] bg-[#FAF3E1]/50 px-3 py-3 text-sm text-[#222222] outline-none focus:border-[#FA8112]"
              {...register("role")}
              aria-label="User role"
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 rounded-xl bg-gradient-to-r from-[#FA8112] to-[#f5a623] px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-90 transition disabled:opacity-60"
            >
              {isSubmitting ? "Saving..." : editId ? "Update" : "Add User"}
            </button>

            {editId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="rounded-xl border border-[#F5E7C6] bg-[#FAF3E1] px-3 py-3 text-sm font-semibold text-[#222222] hover:bg-[#F5E7C6] transition"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-[#F5E7C6] shadow-sm overflow-hidden">
        <div className="p-6 flex items-center justify-between border-b border-gray-100">
          <h3 className="text-lg font-bold text-[#222222]">
            Registered Workspace Users
          </h3>
          <span className="text-sm font-semibold text-[#FA8112]">
            {users.length} {users.length === 1 ? "User" : "Users"}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
            <thead className="bg-[#FAF3E1] text-gray-600 text-sm">
              <tr>
                <th className="px-6 py-4 font-semibold">Full Name</th>
                <th className="px-6 py-4 font-semibold">Email</th>
                <th className="px-6 py-4 font-semibold">Role</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading && users.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-8 text-center text-sm text-gray-500"
                  >
                    Loading users from MongoDB...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-6 py-8 text-center text-sm text-gray-500"
                  >
                    No users found. Create your first workspace user above.
                  </td>
                </tr>
              ) : (
                users.map((user) => (
                  <tr key={user._id} className="hover:bg-[#FAF3E1]/50 transition">
                    <td className="px-6 py-4 font-semibold text-[#222222]">
                      {user.fullName}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {user.email}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF3E1] text-[#222222]">
                        {user.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(user)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#FAF3E1] hover:bg-[#F5E7C6] text-xs font-semibold text-[#222222] transition"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(user._id)}
                        className="px-3.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-700 transition"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

export default UserManager;
