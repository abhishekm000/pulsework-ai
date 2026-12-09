import { useEffect, useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Features from "./components/Features";
import Workflow from "./components/Workflow";
import Footer from "./components/Footer";

import Login from "./components/Login";
import Register from "./components/Register";
import NewTask from "./components/NewTask";
import Dashboard from "./components/dashboard/Dashboard";
import { useAuth } from "./context/AuthContext";
import { verifyEmail } from "./services/authService";

function App() {
  const { user, loading, isAuthenticated, logout, refreshUser } = useAuth();
  const [currentPage, setCurrentPage] = useState("home");
  const [verifyBanner, setVerifyBanner] = useState(null);

  // Handle email verification / password reset URL tokens
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verifyToken = params.get("verifyEmailToken");
    const resetToken = params.get("resetPasswordToken");

    if (verifyToken) {
      verifyEmail(verifyToken)
        .then(() => {
          setVerifyBanner({ type: "success", text: "Email verified successfully!" });
          refreshUser();
        })
        .catch((err) => {
          setVerifyBanner({
            type: "error",
            text: err.response?.data?.message || "Email verification link is invalid or expired.",
          });
        })
        .finally(() => {
          window.history.replaceState({}, document.title, window.location.pathname);
        });
    } else if (resetToken) {
      setCurrentPage("login");
    }
  }, [refreshUser]);

  // Automatically navigate authenticated users away from auth/home if desired on initial restore
  useEffect(() => {
    if (!loading && isAuthenticated && (currentPage === "login" || currentPage === "register")) {
      setCurrentPage("dashboard");
    }
  }, [loading, isAuthenticated, currentPage]);

  const handleLogout = async () => {
    await logout();
    setCurrentPage("home");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF3E1] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-br from-[#FA8112] to-[#f5a623] animate-pulse flex items-center justify-center text-white font-bold text-xl">
            P
          </div>
          <p className="text-sm font-semibold text-[#222222]">Loading Pulsework AI...</p>
        </div>
      </div>
    );
  }

  // HOME PAGE
  if (currentPage === "home") {
    return (
      <>
        {verifyBanner && (
          <div
            role="status"
            className={`px-4 py-3 text-center text-sm font-semibold ${
              verifyBanner.type === "success"
                ? "bg-green-100 text-green-800"
                : "bg-red-100 text-red-700"
            }`}
          >
            {verifyBanner.text}
            <button
              onClick={() => setVerifyBanner(null)}
              className="ml-4 underline text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        <Navbar
          onLogin={() => setCurrentPage(isAuthenticated ? "dashboard" : "login")}
          onCreateTask={() => setCurrentPage(isAuthenticated ? "newTask" : "login")}
          isAuthenticated={isAuthenticated}
          user={user}
        />

        <main>
          <Hero />
          <Features />
          <Workflow />
        </main>

        <Footer />
      </>
    );
  }

  // LOGIN PAGE
  if (currentPage === "login") {
    return (
      <>
        <button
          onClick={() => setCurrentPage("home")}
          className="fixed top-5 left-5 z-[100] bg-[#FAF3E1] px-5 py-3 rounded-full font-bold shadow-lg hover:bg-[#F5E7C6] transition"
        >
          ← Back to Home
        </button>

        <Login
          onRegister={() => setCurrentPage("register")}
          onLoginSuccess={() => setCurrentPage("dashboard")}
        />
      </>
    );
  }

  // REGISTRATION PAGE
  if (currentPage === "register") {
    return (
      <>
        <button
          onClick={() => setCurrentPage("home")}
          className="fixed top-5 left-5 z-[100] bg-[#FAF3E1] px-5 py-3 rounded-full font-bold shadow-lg hover:bg-[#F5E7C6] transition"
        >
          ← Back to Home
        </button>

        <Register
          onLogin={() => setCurrentPage("login")}
          onRegisterSuccess={() => setCurrentPage("dashboard")}
        />
      </>
    );
  }

  // DASHBOARD PAGE (Protected)
  if (currentPage === "dashboard") {
    if (!isAuthenticated) {
      return (
        <>
          <button
            onClick={() => setCurrentPage("home")}
            className="fixed top-5 left-5 z-[100] bg-[#FAF3E1] px-5 py-3 rounded-full font-bold shadow-lg hover:bg-[#F5E7C6] transition"
          >
            ← Back to Home
          </button>
          <Login
            onRegister={() => setCurrentPage("register")}
            onLoginSuccess={() => setCurrentPage("dashboard")}
          />
        </>
      );
    }

    return (
      <Dashboard
        onCreateTask={() => setCurrentPage("newTask")}
        onLogout={handleLogout}
        onBackHome={() => setCurrentPage("home")}
      />
    );
  }

  // NEW TASK PAGE (Protected)
  if (currentPage === "newTask") {
    if (!isAuthenticated) {
      return (
        <Login
          onRegister={() => setCurrentPage("register")}
          onLoginSuccess={() => setCurrentPage("newTask")}
        />
      );
    }

    return (
      <>
        <button
          onClick={() => setCurrentPage("dashboard")}
          className="fixed top-5 left-5 z-[100] bg-[#FAF3E1] px-5 py-3 rounded-full font-bold shadow-lg hover:bg-[#F5E7C6] transition"
        >
          ← Back to Dashboard
        </button>

        <NewTask onGoToDashboard={() => setCurrentPage("dashboard")} />
      </>
    );
  }

  return null;
}

export default App;
