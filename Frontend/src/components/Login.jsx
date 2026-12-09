import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../context/AuthContext";
import { forgotPassword, resetPassword } from "../services/authService";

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
  const { login } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [apiError, setApiError] = useState(null);

  // Forgot / Reset Password state
  const [mode, setMode] = useState("login"); // "login" | "forgot" | "reset"
  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [recoveryMsg, setRecoveryMsg] = useState(null);
  const [recoveryError, setRecoveryError] = useState(null);
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tokenFromUrl = params.get("resetPasswordToken");
    if (tokenFromUrl) {
      setResetToken(tokenFromUrl);
      setMode("reset");
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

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

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    setRecoveryError(null);
    setRecoveryMsg(null);
    if (!forgotEmail.trim()) {
      setRecoveryError("Please enter your email address.");
      return;
    }
    try {
      setRecoveryLoading(true);
      const res = await forgotPassword(forgotEmail.trim());
      setRecoveryMsg(
        res.devResetToken
          ? `${res.message} (Dev token: ${res.devResetToken})`
          : res.message
      );
      if (res.devResetToken) {
        setResetToken(res.devResetToken);
      }
    } catch (err) {
      setRecoveryError(
        err.response?.data?.message || "Could not process password reset request."
      );
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setRecoveryError(null);
    setRecoveryMsg(null);
    if (!resetToken.trim() || newPassword.length < 8) {
      setRecoveryError("Enter a valid reset token and a strong password (min 8 chars).");
      return;
    }
    try {
      setRecoveryLoading(true);
      const res = await resetPassword({
        token: resetToken.trim(),
        password: newPassword,
      });
      setRecoveryMsg(res.message || "Password reset successful!");
      setNewPassword("");
      setTimeout(() => {
        setMode("login");
        setRecoveryMsg(null);
      }, 1500);
    } catch (err) {
      setRecoveryError(
        err.response?.data?.message || "Failed to reset password."
      );
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF3E1] flex items-center justify-center p-5">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden grid md:grid-cols-2">
        {/* LEFT SIDE */}
        <div className="p-8 md:p-12">
          {mode === "login" && (
            <>
              <h1 className="text-3xl font-bold text-[#222222] mb-2">
                Welcome Back!
              </h1>

              <p className="text-gray-500 mb-8">
                Sign in with your email and password to access your Pulsework AI workspace.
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
                    onClick={() => {
                      setMode("forgot");
                      setRecoveryError(null);
                      setRecoveryMsg(null);
                    }}
                    className="text-[#FA8112] font-semibold hover:underline"
                  >
                    Forgot Password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white font-bold py-3 rounded-xl hover:opacity-90 transition disabled:opacity-60"
                >
                  {isSubmitting ? "Signing In..." : "Sign In"}
                </button>
              </form>

              <p className="text-center text-gray-600 mt-8">
                Don't have an account?{" "}
                <button
                  onClick={onRegister}
                  className="text-[#FA8112] font-bold hover:underline"
                >
                  Create Account
                </button>
              </p>
            </>
          )}

          {mode === "forgot" && (
            <>
              <h1 className="text-3xl font-bold text-[#222222] mb-2">
                Forgot Password
              </h1>
              <p className="text-gray-500 mb-6 text-sm">
                Enter your account email and we will generate a password reset token.
              </p>

              {recoveryError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {recoveryError}
                </div>
              )}
              {recoveryMsg && (
                <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 break-all">
                  {recoveryMsg}
                </div>
              )}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block font-semibold text-[#222222] mb-2">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-[#FA8112]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className="w-full bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white font-bold py-3 rounded-xl hover:opacity-90 transition disabled:opacity-60"
                >
                  {recoveryLoading ? "Sending..." : "Send Reset Link"}
                </button>
              </form>

              <div className="mt-6 flex items-center justify-between text-sm">
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="text-gray-600 font-semibold hover:underline"
                >
                  ← Back to Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("reset");
                    setRecoveryError(null);
                  }}
                  className="text-[#FA8112] font-semibold hover:underline"
                >
                  Have a reset token?
                </button>
              </div>
            </>
          )}

          {mode === "reset" && (
            <>
              <h1 className="text-3xl font-bold text-[#222222] mb-2">
                Reset Password
              </h1>
              <p className="text-gray-500 mb-6 text-sm">
                Paste your reset token and choose a new strong password.
              </p>

              {recoveryError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {recoveryError}
                </div>
              )}
              {recoveryMsg && (
                <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                  {recoveryMsg}
                </div>
              )}

              <form onSubmit={handleResetSubmit} className="space-y-4">
                <div>
                  <label className="block font-semibold text-[#222222] mb-2">
                    Reset Token
                  </label>
                  <input
                    type="text"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Paste reset token"
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-[#FA8112]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#222222] mb-2">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min 8 chars, upper, lower, number, symbol"
                    className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-[#FA8112]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={recoveryLoading}
                  className="w-full bg-gradient-to-r from-[#FA8112] to-[#f5a623] text-white font-bold py-3 rounded-xl hover:opacity-90 transition disabled:opacity-60"
                >
                  {recoveryLoading ? "Resetting..." : "Update Password"}
                </button>
              </form>

              <button
                type="button"
                onClick={() => setMode("login")}
                className="mt-6 text-sm text-gray-600 font-semibold hover:underline"
              >
                ← Back to Sign In
              </button>
            </>
          )}
        </div>

        {/* RIGHT SIDE - BRANDING */}
        <div className="hidden md:flex bg-[#222222] text-white flex-col items-center justify-center p-12 text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[#FA8112] to-[#f5a623] flex items-center justify-center text-4xl font-bold mb-6">
            P
          </div>

          <h2 className="text-3xl font-bold mb-4">Pulsework AI</h2>

          <p className="text-gray-300 leading-relaxed">
            Work smarter. Manage tasks efficiently. Let AI help you organize your
            workflow and improve your productivity.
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
