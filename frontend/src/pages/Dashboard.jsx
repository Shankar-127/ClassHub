
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  BookOpen,
  Gamepad2,
  GraduationCap,
  LogOut,
  Library,
  ArrowRight,
  Sun,
  Moon,
} from "lucide-react";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const darkMode = localStorage.getItem("classhub_theme") === "dark";

  const toggleTheme = () => {
    const next = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("classhub_theme", next ? "dark" : "light");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const cards = [
    {
      title: "Digital Library",
      description: "Explore books, notes and study materials.",
      icon: Library,
      path: "/library",
      color: "bg-blue-100 text-blue-600 dark:bg-blue-950",
    },
    {
      title: "Games",
      description: "Take a break with fun learning games.",
      icon: Gamepad2,
      path: "/games",
      color: "bg-purple-100 text-purple-600 dark:bg-purple-950",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 transition-colors">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 text-white p-2 rounded-xl">
              <BookOpen size={23} />
            </div>
            <h1 className="text-xl font-bold text-slate-800 dark:text-white">
              ClassHub
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-yellow-300"
              aria-label="Toggle theme"
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
            >
              <LogOut size={18} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10">
        <section className="mb-10">
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 rounded-2xl bg-blue-100 dark:bg-blue-950 text-blue-600">
              <GraduationCap size={28} />
            </div>
            <div>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Student Dashboard
              </p>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
                Welcome back!
              </h2>
            </div>
          </div>

          <p className="text-slate-500 dark:text-slate-400 mt-4">
            {user?.name || user?.college_id || user?.email || "Student"},
            {" "}ready to continue learning?
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cards.map((card) => {
            const Icon = card.icon;

            return (
              <button
                key={card.title}
                onClick={() => navigate(card.path)}
                className="text-left bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 hover:shadow-lg hover:-translate-y-1 transition-all group"
              >
                <div className={`inline-flex p-4 rounded-xl ${card.color}`}>
                  <Icon size={28} />
                </div>

                <div className="flex justify-between items-center mt-6">
                  <div>
                    <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                      {card.title}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                      {card.description}
                    </p>
                  </div>

                  <ArrowRight
                    className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all"
                    size={22}
                  />
                </div>
              </button>
            );
          })}
        </section>

        <section className="mt-10 bg-blue-600 rounded-2xl p-7 text-white">
          <h3 className="text-xl font-semibold">
            Keep learning, keep growing!
          </h3>
          <p className="text-blue-100 mt-2">
            Your study materials and learning activities are all in one place.
          </p>
        </section>
      </main>
    </div>
  );
}
