
import { useState } from "react";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Features from "./components/Features";
import Workflow from "./components/Workflow";
import Footer from "./components/Footer";

import Login from "./components/Login";
import Register from "./components/Register";
import NewTask from "./components/NewTask";
import Dashboard from "./components/dashboard/Dashboard";

function App() {
  const [currentPage, setCurrentPage] = useState("home");
  const [createdTasks, setCreatedTasks] = useState([]);

  const handleTaskCreated = (newTask) => {
    setCreatedTasks((prev) => [newTask, ...prev]);
  };

  // HOME PAGE
  if (currentPage === "home") {
    return (
      <>
        <Navbar
          onLogin={() => setCurrentPage("login")}
          onCreateTask={() => setCurrentPage("newTask")}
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
        />
      </>
    );
  }

  // DASHBOARD PAGE
  if (currentPage === "dashboard") {
    return (
      <Dashboard
        createdTasks={createdTasks}
        onCreateTask={() => setCurrentPage("newTask")}
        onLogout={() => setCurrentPage("home")}
      />
    );
  }

  // NEW TASK PAGE
  if (currentPage === "newTask") {
    return (
      <>
        <button
          onClick={() => setCurrentPage("dashboard")}
          className="fixed top-5 left-5 z-[100] bg-[#FAF3E1] px-5 py-3 rounded-full font-bold shadow-lg hover:bg-[#F5E7C6] transition"
        >
          ← Back to Dashboard
        </button>

        <NewTask
          onTaskCreated={handleTaskCreated}
          onGoToDashboard={() => setCurrentPage("dashboard")}
        />
      </>
    );
  }

  return null;
}

export default App;
