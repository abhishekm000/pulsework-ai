
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { login } from "../services/authService";

const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Enter a valid email address"),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters"),
});

function Login({ onRegister, onLoginSuccess }) {
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [apiError, setApiError] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    setApiError(null);
    try {
      await login(data);
      reset();
      onLoginSuccess();
    } catch (error) {
      setApiError(
        error.response?.data?.message ||
          "Unable to sign in. Check your connection and try again."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF3E1] flex items-center justify-center p-5">

      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden grid md:grid-cols-2">

        {/* LEFT SIDE - LOGIN FORM */}
        <div className="p-8 md:p-12">

          <h1 className="text-3xl font-bold text-[#222222] mb-2">
            Welcome Back!
          </h1>

          <p className="text-gray-500 mb-8">
            Sign in to continue to Pulsework AI.
          </p>

          {apiError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

            {/* EMAIL */}
            <div>
              <label className="block font-semibold text-[#222222] mb-2">
                Email Address
              </label>

              <input
                type="email"
                placeholder="Enter your email"
                {...register("email")}
                className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-[#FA8112]"
              />

              {errors.email && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* PASSWORD */}
            <div>
              <label className="block font-semibold text-[#222222] mb-2">
                Password
              </label>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  {...register("password")}
                  className="w-full border border-gray-300 rounded-xl px-4 py-3 pr-20 outline-none focus:border-[#FA8112]"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-3 text-sm font-semibold text-[#FA8112]"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {errors.password && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* REMEMBER ME */}
            <div className="flex items-center justify-between text-sm">

              <label className="flex items-center gap-2 text-gray-600">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-[#FA8112]"
                />
                Remember me
              </label>

              <button
                type="button"
                onClick={() => alert("Forgot password feature coming soon!")}
                className="text-[#FA8112] font-semibold"
              >
                Forgot Password?
              </button>

            </div>

            {/* SIGN IN */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white font-bold py-3 rounded-xl hover:opacity-90 transition disabled:opacity-60"
            >
              Sign In
            </button>

          </form>

          {/* GOOGLE LOGIN */}
          <button
            type="button"
            onClick={() => alert("Google login coming soon!")}
            className="w-full border border-gray-300 py-3 rounded-xl mt-5 font-semibold text-[#222222] hover:bg-gray-50 transition"
          >
            Continue with Google
          </button>

          {/* REGISTER */}
          <p className="text-center text-gray-600 mt-8">
            Don't have an account?{" "}
            <button
              onClick={onRegister}
              className="text-[#FA8112] font-bold hover:underline"
            >
              Create Account
            </button>
          </p>

        </div>

        {/* RIGHT SIDE - BRANDING */}
        <div className="hidden md:flex bg-[#222222] text-white flex-col items-center justify-center p-12 text-center">

          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#FA8112] to-[#f5a623] flex items-center justify-center text-4xl font-bold mb-6">
            P
          </div>

          <h2 className="text-3xl font-bold mb-4">
            Pulsework AI
          </h2>

          <p className="text-gray-300 leading-relaxed">
            Work smarter. Manage tasks efficiently.
            Let AI help you organize your workflow
            and improve your productivity.
          </p>

          <div className="mt-10 text-[#FA8112] font-semibold">
            Smart Work. Better Results.
          </div>

        </div>

      </div>
    </div>
  );
}

export default Login;
