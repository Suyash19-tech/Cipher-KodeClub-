import React, { useState } from "react";
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from "react-router-dom";
import {
  Code2, Trophy, Search, Bell, User, Flame, // <--- CHANGED Fire TO Flame
  Calendar, ChevronRight, Layout, BookOpen
} from "lucide-react";
import Compiler from "./pages/Compiler";
import AddProblem from "./pages/AddProblem";
import Problems from "./pages/Problems";
import Profile from "./pages/Profile";
import Discuss from "./pages/Discuss";
import Arena from "./pages/Arena";
import Leaderboard from "./pages/Leaderboard";
import Admin from "./pages/Admin";
import Login from "./pages/Login";    // <--- IMPORT
import Signup from "./pages/Signup";
import { useNavigate } from "react-router-dom";
import ContestArena from "./pages/ContestArena";
import Playground from "./pages/Playground";
import DashboardHome from "./pages/DashboardHome";        // The new unified page
import QuizGame from "./pages/QuizGame";     // The actual exam screen
import QuizLeaderboard from "./pages/QuizLeaderboard"; // Specific rank list
import AdminRoute from "./components/AdminRoute";
import AdaptiveQuizSession from "./pages/AdaptiveQuizSession";
import QuizReview from "./pages/QuizReview";
import AdminCreateQuiz from "./pages/AdminCreateQuiz";
import AdminQuestionBank from "./pages/AdminQuestionBank";
import QuizResult from "./pages/QuizResult";

// --- Components ---
const LayoutWithNavbar = ({ children }) => {
  const location = useLocation();
  const hideNavbarRoutes = ["/login", "/signup"];
  const showNavbar = !hideNavbarRoutes.includes(location.pathname);

  return (
    <>
      {showNavbar && <Navbar />}
      {children}
    </>
  );
};

function Navbar() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user"));

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
    window.location.reload();
  };

  return (
    <nav className="h-16 bg-white border-b border-gray-200 fixed top-0 w-full z-50 flex items-center justify-between px-4 lg:px-8 shadow-sm">
      <div className="flex items-center gap-8">
        <Link to="/" className="flex items-center gap-2">
          <div className="bg-primary p-1.5 rounded-lg">
            <Code2 className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-bold text-slate-900 tracking-tight">KodeClub</span>
        </Link>

        {/* 🔥 DESKTOP LINKS (Added IDE here) */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-500">
          <Link to="/" className="hover:text-primary transition-colors">Explore</Link>
          <Link to="/problems" className="hover:text-primary transition-colors">Problems</Link>
          <Link to="/contest" className="hover:text-primary transition-colors">Arena</Link>
          <Link to="/leaderboard" className="hover:text-primary transition-colors">Leaderboard</Link>
          <Link to="/discuss" className="hover:text-primary transition-colors">Discuss</Link>
          {/* NEW IDE LINK */}
          <Link to="/playground" className="hover:text-primary transition-colors flex items-center gap-1">
            <Code2 className="w-4 h-4" /> IDE
          </Link>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {/* Search Bar */}
        <div className="hidden md:flex items-center bg-gray-100 px-3 py-1.5 rounded-full">
          <Search className="w-4 h-4 text-gray-400 mr-2" />
          <input type="text" placeholder="Search..." className="bg-transparent border-none outline-none text-sm text-slate-700 w-32 lg:w-48" />
        </div>

        {/* AUTH LOGIC */}
        {user ? (
          <div className="flex items-center gap-4">
            <button className="p-2 hover:bg-gray-100 rounded-full text-slate-500 relative">
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
            </button>

            <div className="group relative flex items-center gap-3 cursor-pointer">
              <Link to="/profile" className="flex items-center gap-3">
                <div className="hidden md:block text-right">
                  <p className="text-sm font-bold text-slate-900">{user.username}</p>
                  <p className="text-xs text-slate-500">{user.rating || 1200} Rating</p>
                </div>
                <div className="w-9 h-9 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 p-[2px]">
                  <img src={user.avatar || "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix"} alt="Profile" className="w-full h-full object-cover rounded-full bg-white" />
                </div>
              </Link>

              {/* Dropdown for Logout */}
              <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top-right z-50">
                <div className="p-2 space-y-1">
                  <Link to="/profile" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg">Profile</Link>
                  <Link to="/admin" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg">Admin Panel</Link>
                  {user?.isAdmin && (
                    <>
                      <Link to="/admin/create-quiz" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg">Quiz Builder</Link>
                      <Link to="/admin/question-bank" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 rounded-lg">Question Bank</Link>
                      <div className="h-px bg-gray-100 my-1"></div>
                    </>
                  )}
                  <div className="h-px bg-gray-100 my-1"></div>
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg font-medium">
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex gap-3">
            <Link to="/login" className="text-sm font-bold text-slate-600 hover:text-primary px-3 py-2">Sign In</Link>
            <Link to="/signup" className="text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 px-4 py-2 rounded-lg transition-colors shadow-lg shadow-slate-200">
              Get Started
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}

// --- Dashboard Widgets ---

function StatCircle() {
  return (
    <div className="bg-surface p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center">
      <h3 className="text-sm font-semibold text-muted self-start mb-4">Solved Problems</h3>
      <div className="relative w-32 h-32 flex items-center justify-center">
        {/* Simple CSS Circle visualization */}
        <div className="w-full h-full rounded-full border-[6px] border-gray-100 absolute"></div>
        <div className="w-full h-full rounded-full border-[6px] border-primary border-t-transparent border-l-transparent rotate-45 absolute"></div>
        <div className="text-center">
          <span className="text-3xl font-bold text-text block">124</span>
          <span className="text-xs text-muted">Solved</span>
        </div>
      </div>
      <div className="w-full mt-6 space-y-2">
        <div className="flex justify-between text-xs">
          <span className="text-muted">Easy</span>
          <span className="font-bold text-green-600">45/100</span>
        </div>
        <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
          <div className="bg-green-500 h-full w-[45%]"></div>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted">Medium</span>
          <span className="font-bold text-yellow-600">55/200</span>
        </div>
        <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
          <div className="bg-yellow-500 h-full w-[25%]"></div>
        </div>
        <div className="flex justify-between text-xs">
          <span className="text-muted">Hard</span>
          <span className="font-bold text-red-600">24/50</span>
        </div>
        <div className="w-full bg-gray-100 h-1.5 rounded-full overflow-hidden">
          <div className="bg-red-500 h-full w-[10%]"></div>
        </div>
      </div>
    </div>
  );
}

function DailyStreak() {
  return (
    <div className="bg-surface p-6 rounded-2xl shadow-sm border border-gray-100">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-semibold text-muted">Daily Streak</h3>
        <div className="flex items-center gap-1 text-orange-500 bg-orange-50 px-2 py-1 rounded-full text-xs font-bold">
          <Flame className="w-3 h-3 fill-current" /> {/* <--- CHANGED Fire TO Flame */}
          5 Days
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2 text-center text-xs text-muted">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
        {Array.from({ length: 31 }).map((_, i) => (
          <div
            key={i}
            className={`aspect-square rounded-md flex items-center justify-center cursor-pointer hover:bg-primary/10 transition-colors ${i === 24 ? 'bg-primary text-white shadow-md shadow-blue-200' : 'bg-gray-50'}`}
          >
            {i + 1}
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Pages ---



// --- Main App ---

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-background font-sans">
        <LayoutWithNavbar>
          <Routes>
            <Route path="/problems" element={<Problems />} />
            <Route path="/problem/:id" element={<Compiler />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/discuss" element={<Discuss />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/contest/:id" element={<ContestArena />} />
            <Route path="/playground" element={<Playground />} />
            <Route path="/" element={<DashboardHome />} />
            <Route path="/contest" element={<Arena />} />  {/* Main Arena Page */}
            <Route path="/contest/:id" element={<ContestArena />} /> {/* Existing Coding Contest Arena */}
            <Route path="/quiz/:id" element={<QuizGame />} />
            <Route path="/quiz/:id/leaderboard" element={<QuizLeaderboard />} />
            <Route path="/quiz-result/:id" element={<QuizResult />} />
            <Route path="/adaptive-quiz/:id" element={<AdaptiveQuizSession />} />
            <Route path="/adaptive-quiz/:id/review/:sessionId" element={<QuizReview />} />
            <Route path="/adaptive-quiz/:id/review" element={<QuizReview />} />
            <Route path="/quiz-review/:id/:sessionId" element={<QuizReview />} />
            <Route path="/compiler/:id" element={<Compiler />} />
            <Route path="/admin/add" element={<AddProblem />} />

            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<Admin />} />
              <Route path="/admin/create-quiz" element={<AdminCreateQuiz />} />
              <Route path="/admin/question-bank" element={<AdminQuestionBank />} />
            </Route>
          </Routes>
        </LayoutWithNavbar>
      </div>
    </Router>
  );
}


export default App;
