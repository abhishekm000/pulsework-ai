import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";

const registerSchema = z
  .object({
    fullName: z.string().min(3, "Name must contain at least 3 characters"),
    email: z
      .string()
      .min(1, "Email is required")
      .email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must contain at least 8 characters")
      .regex(/[A-Z]/, "Include at least one uppercase letter")
      .regex(/[a-z]/, "Include at least one lowercase letter")
      .regex(/[0-9]/, "Include at least one number")
      .regex(/[^A-Za-z0-9]/, "Include at least one special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

function Register({ onLogin, onRegisterSuccess }) {
  const { register: registerAccount } = useAuth();
  const [apiError, setApiError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const [profileFile, setProfileFile] = useState(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data) => {
    setApiError(null);
    setSuccessMsg(null);

    try {
      let payload;
      if (profileFile) {
        payload = new FormData();
        payload.append("name", data.fullName.trim());
        payload.append("email", data.email.trim());
        payload.append("password", data.password);
        payload.append("profileImage", profileFile);
      } else {
        payload = {
          name: data.fullName.trim(),
          email: data.email.trim(),
          password: data.password,
        };
      }

      await registerAccount(payload);
      setSuccessMsg("Account created! Redirecting to your workspace...");
      reset();
      setProfileFile(null);
      if (onRegisterSuccess) {
        onRegisterSuccess();
      }
    } catch (err) {
      setApiError(
        err.response?.data?.message ||
          "Registration failed. Ensure backend and MongoDB Atlas are running."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF3E1] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-6xl grid md:grid-cols-2 bg-white rounded-[30px] overflow-hidden shadow-2xl">
        {/* REGISTRATION FORM */}
        <div className="p-8 sm:p-12 lg:p-14">
          <div className="flex items-center gap-3 mb-9">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#FA8112] to-[#F5E7C6] flex items-center justify-center">
              <svg
                viewBox="0 0 24 24"
                width="27"
                fill="none"
                stroke="#222222"
                strokeWidth="2.5"
                strokeLinecap="round"
              >
                <path d="M2 12h4l3-8 5 16 3-8h5" />
              </svg>
            </div>

            <span className="text-2xl font-extrabold text-[#222222]">
              pulsework<span className="text-[#FA8112]">.</span>ai
            </span>
          </div>

          <p className="text-sm font-bold tracking-widest text-[#FA8112]">
            GET STARTED
          </p>

          <h1 className="text-4xl font-extrabold text-[#222222] mt-3">
            Create your
            <span className="text-[#FA8112]"> account.</span>
          </h1>

          <p className="text-[#222222]/60 mt-3 mb-6">
            Join Pulsework AI and make your workflow smarter.
          </p>

          {apiError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {apiError}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800"
            >
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label className="block text-sm font-bold mb-1.5">Full Name</label>
              <input
                type="text"
                placeholder="Enter your full name"
                {...register("fullName")}
                className="w-full px-5 py-3.5 rounded-xl bg-[#FAF3E1] border border-[#F5E7C6] outline-none focus:border-[#FA8112] transition"
              />
              {errors.fullName && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.fullName.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                placeholder="you@example.com"
                {...register("email")}
                className="w-full px-5 py-3.5 rounded-xl bg-[#FAF3E1] border border-[#F5E7C6] outline-none focus:border-[#FA8112] transition"
              />
              {errors.email && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold mb-1.5">Password</label>
              <input
                type="password"
                placeholder="Min 8 chars (upper, lower, number, symbol)"
                {...register("password")}
                className="w-full px-5 py-3.5 rounded-xl bg-[#FAF3E1] border border-[#F5E7C6] outline-none focus:border-[#FA8112] transition"
              />
              {errors.password && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold mb-1.5">
                Confirm Password
              </label>
              <input
                type="password"
                placeholder="Re-enter your password"
                {...register("confirmPassword")}
                className="w-full px-5 py-3.5 rounded-xl bg-[#FAF3E1] border border-[#F5E7C6] outline-none focus:border-[#FA8112] transition"
              />
              {errors.confirmPassword && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-bold mb-1.5">
                Profile Picture (optional)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => setProfileFile(e.target.files?.[0] || null)}
                className="w-full text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-[#FAF3E1] file:text-[#222222] hover:file:bg-[#F5E7C6]"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-[#FA8112] to-[#F5B34C] text-[#222222] font-extrabold text-lg shadow-lg hover:-translate-y-1 transition disabled:opacity-60"
            >
              {isSubmitting ? "Creating Account..." : "Create Account ↗"}
            </button>
          </form>

          <p className="text-center text-sm text-[#222222]/60 mt-7">
            Already have an account?
            <button
              type="button"
              onClick={onLogin}
              className="text-[#FA8112] font-extrabold ml-1 hover:underline"
            >
              Sign In
            </button>
          </p>
        </div>

        {/* RIGHT SIDE DESIGN */}
        <div className="hidden md:flex relative bg-[#222222] text-[#FAF3E1] p-12 lg:p-16 flex-col justify-between overflow-hidden">
          <div className="absolute w-80 h-80 rounded-full bg-[#FA8112]/20 blur-3xl -top-20 -right-20"></div>

          <div className="relative z-10">
            <p className="text-[#FA8112] font-bold tracking-widest text-sm">
              WORK SMARTER
            </p>

            <h2 className="text-5xl font-extrabold leading-tight mt-6">
              Build better.
              <br />
              Work faster.
              <br />
              <span className="text-[#FA8112]">Achieve more.</span>
            </h2>

            <p className="text-[#FAF3E1]/60 mt-6 leading-8">
              Your workspace, your team and your ideas — all connected in one
              intelligent platform.
            </p>
          </div>

          <div className="relative z-10 flex justify-center py-12">
            <div className="w-64 h-64 rounded-full border border-[#FA8112]/40 flex items-center justify-center">
              <div className="w-44 h-44 rounded-full bg-gradient-to-br from-[#FA8112] to-[#F5E7C6] flex items-center justify-center shadow-[0_0_80px_rgba(250,129,18,0.3)]">
                <svg
                  viewBox="0 0 100 100"
                  width="100"
                  fill="none"
                  stroke="#222222"
                  strokeWidth="4"
                  strokeLinecap="round"
                >
                  <path d="M8 50h15l12-25 20 50 12-25h15" />
                </svg>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-sm text-[#FAF3E1]/50">
            © 2026 Pulsework AI. Work smarter. Achieve more.
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
