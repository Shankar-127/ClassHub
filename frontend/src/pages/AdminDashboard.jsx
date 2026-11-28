
import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  BookOpen, Users, Library, LayoutDashboard, Plus,
  LogOut, Sun, Moon, Upload, Trash2, RefreshCw,
  GraduationCap, FileText
} from "lucide-react";

export default function AdminDashboard() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [dark, setDark] = useState(
    localStorage.getItem("classhub_theme") === "dark"
  );

  const [student, setStudent] = useState({
    full_name: "", email: "", password: ""
  });

  const [subject, setSubject] = useState({
    name: "", description: ""
  });

  const [book, setBook] = useState({
    title: "", author: "", description: "",
    subject: "", semester: "1"
  });

  const [pdf, setPdf] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [s, sub, b] = await Promise.all([
        api.get("/admin/students"),
        api.get("/subjects"),
        api.get("/books")
      ]);

      setStudents(Array.isArray(s.data) ? s.data : s.data.students || []);
      setSubjects(Array.isArray(sub.data) ? sub.data : sub.data.subjects || []);
      setBooks(Array.isArray(b.data) ? b.data : b.data.books || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load admin data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("classhub_theme", next ? "dark" : "light");
  };

  const notify = (text) => {
    setMessage(text);
    setError("");
  };

  const handleError = (err) => {
    setError(err.response?.data?.detail || "Something went wrong.");
    setMessage("");
  };

  const createStudent = async (e) => {
    e.preventDefault();

    try {
      await api.post("/admin/students", student);
      setStudent({ full_name: "", email: "", password: "" });
      notify("Student account created successfully!");
      loadData();
    } catch (err) {
      handleError(err);
    }
  };

  const createSubject = async (e) => {
    e.preventDefault();

    try {
      await api.post("/admin/subjects", subject);
      setSubject({ name: "", description: "" });
      notify("Subject created successfully!");
      loadData();
    } catch (err) {
      handleError(err);
    }
  };

  const createBook = async (e) => {
    e.preventDefault();

    try {
      const response = await api.post("/admin/books", {
        ...book,
        semester: Number(book.semester)
      });

      const bookId = response.data.book_id;

      if (pdf && bookId) {
        const formData = new FormData();
        formData.append("file", pdf);

        await api.post(`/admin/books/${bookId}/pdf`, formData, {
          headers: { "Content-Type": "multipart/form-data" }
        });
      }

      setBook({
        title: "", author: "", description: "",
        subject: "", semester: "1"
      });
      setPdf(null);
      notify("Book created successfully!");
      loadData();
    } catch (err) {
      handleError(err);
    }
  };

  const deleteBook = async (id) => {
    if (!window.confirm("Are you sure you want to delete this book?")) {
      return;
    }

    try {
      await api.delete(`/admin/books/${id}`);
      notify("Book deleted successfully!");
      loadData();
    } catch (err) {
      handleError(err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const menu = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "students", label: "Students", icon: Users },
    { id: "subjects", label: "Subjects", icon: GraduationCap },
    { id: "books", label: "Books", icon: Library }
  ];

  const inputClass = "w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500";

  const buttonClass = "flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium disabled:opacity-50";

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-white">

      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <BookOpen size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold">ClassHub</h1>
            <p className="text-xs text-slate-500">Administration Panel</p>
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={toggleTheme} className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2 text-red-500 rounded-xl hover:bg-red-50 dark:hover:bg-red-950">
            <LogOut size={19} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-5 md:p-8">

        {/* Navigation */}
        <nav className="flex flex-wrap gap-2 mb-8">
          {menu.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setMessage("");
                  setError("");
                }}
                className={`flex items-center gap-2 px-4 py-3 rounded-xl font-medium transition ${
                  tab === item.id
                    ? "bg-blue-600 text-white"
                    : "bg-white dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800"
                }`}
              >
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}

          <button
            onClick={loadData}
            className="p-3 rounded-xl bg-white dark:bg-slate-900 ml-auto"
            title="Refresh data"
          >
            <RefreshCw size={19} />
          </button>
        </nav>

        {/* Notifications */}
        {message && (
          <div className="mb-5 p-4 rounded-xl bg-green-100 text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-5 p-4 rounded-xl bg-red-100 text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-slate-500">
            Loading dashboard...
          </div>
        ) : (
          <>
            {/* Overview */}
            {tab === "overview" && (
              <>
                <div className="mb-8">
                  <h2 className="text-2xl font-bold">Dashboard Overview</h2>
                  <p className="text-slate-500 mt-2">
                    Manage your ClassHub learning platform.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  {[
                    { label: "Total Students", value: students.length, icon: Users, color: "text-blue-600 bg-blue-100" },
                    { label: "Total Subjects", value: subjects.length, icon: GraduationCap, color: "text-purple-600 bg-purple-100" },
                    { label: "Total Books", value: books.length, icon: Library, color: "text-green-600 bg-green-100" }
                  ].map((item) => {
                    const Icon = item.icon;

                    return (
                      <div key={item.label} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                        <div className={`inline-flex p-3 rounded-xl ${item.color}`}>
                          <Icon size={25} />
                        </div>
                        <p className="text-slate-500 mt-5">{item.label}</p>
                        <h3 className="text-3xl font-bold mt-1">{item.value}</h3>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-8 bg-blue-600 rounded-2xl p-7 text-white">
                  <h3 className="text-xl font-bold">Welcome, Administrator!</h3>
                  <p className="text-blue-100 mt-2">
                    Manage student accounts, study subjects and digital books from one place.
                  </p>
                </div>
              </>
            )}

            {/* Students */}
            {tab === "students" && (
              <div className="grid lg:grid-cols-2 gap-7">
                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <h2 className="text-xl font-bold mb-5 flex items-center gap-2">
                    <Plus size={21} /> Create Student
                  </h2>

                  <form onSubmit={createStudent} className="space-y-4">
                    <input
                      className={inputClass}
                      placeholder="Student full name"
                      value={student.full_name}
                      onChange={e => setStudent({...student, full_name: e.target.value})}
                      required
                    />
                    <input
                      className={inputClass}
                      placeholder="College ID / Email"
                      value={student.email}
                      onChange={e => setStudent({...student, email: e.target.value})}
                      required
                    />
                    <input
                      className={inputClass}
                      type="password"
                      placeholder="Password (minimum 8 characters)"
                      value={student.password}
                      onChange={e => setStudent({...student, password: e.target.value})}
                      minLength={8}
                      required
                    />
                    <button className={buttonClass} type="submit">
                      <Plus size={19} /> Create Account
                    </button>
                  </form>
                </section>

                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <h2 className="text-xl font-bold mb-5">
                    Student Accounts ({students.length})
                  </h2>

                  <div className="space-y-3 max-h-96 overflow-y-auto">
                    {students.map((s) => (
                      <div key={s.id || s._id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800">
                        <p className="font-semibold">{s.full_name}</p>
                        <p className="text-sm text-slate-500">{s.email}</p>
                        <span className={`text-xs ${s.is_active ? "text-green-600" : "text-red-500"}`}>
                          {s.is_active ? "Active" : "Inactive"}
                        </span>
                      </div>
                    ))}
                    {students.length === 0 && <p className="text-slate-500">No students found.</p>}
                  </div>
                </section>
              </div>
            )}

            {/* Subjects */}
            {tab === "subjects" && (
              <div className="grid lg:grid-cols-2 gap-7">
                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <h2 className="text-xl font-bold mb-5">Add New Subject</h2>

                  <form onSubmit={createSubject} className="space-y-4">
                    <input
                      className={inputClass}
                      placeholder="Subject name"
                      value={subject.name}
                      onChange={e => setSubject({...subject, name: e.target.value})}
                      required
                    />
                    <textarea
                      className={inputClass}
                      placeholder="Subject description (optional)"
                      value={subject.description}
                      onChange={e => setSubject({...subject, description: e.target.value})}
                      rows={4}
                    />
                    <button className={buttonClass} type="submit">
                      <Plus size={19} /> Add Subject
                    </button>
                  </form>
                </section>

                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <h2 className="text-xl font-bold mb-5">
                    All Subjects ({subjects.length})
                  </h2>

                  <div className="space-y-3">
                    {subjects.map((s) => (
                      <div key={s.id || s._id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800">
                        <p className="font-semibold">{s.name}</p>
                        <p className="text-sm text-slate-500">{s.description}</p>
                      </div>
                    ))}
                    {subjects.length === 0 && <p className="text-slate-500">No subjects found.</p>}
                  </div>
                </section>
              </div>
            )}

            {/* Books */}
            {tab === "books" && (
              <div className="grid lg:grid-cols-2 gap-7">
                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <h2 className="text-xl font-bold mb-5">Add Book & PDF</h2>

                  <form onSubmit={createBook} className="space-y-4">
                    <input
                      className={inputClass}
                      placeholder="Book title"
                      value={book.title}
                      onChange={e => setBook({...book, title: e.target.value})}
                      required
                    />
                    <input
                      className={inputClass}
                      placeholder="Author"
                      value={book.author}
                      onChange={e => setBook({...book, author: e.target.value})}
                    />
                    <select
                      className={inputClass}
                      value={book.subject}
                      onChange={e => setBook({...book, subject: e.target.value})}
                      required
                    >
                      <option value="">Select Subject</option>
                      {subjects.map(s => (
                        <option key={s.id || s._id} value={s.name}>{s.name}</option>
                      ))}
                    </select>
                    <select
                      className={inputClass}
                      value={book.semester}
                      onChange={e => setBook({...book, semester: e.target.value})}
                    >
                      {[...Array(12)].map((_, i) => (
                        <option key={i+1} value={i+1}>Semester {i+1}</option>
                      ))}
                    </select>
                    <textarea
                      className={inputClass}
                      placeholder="Description (optional)"
                      rows={3}
                      value={book.description}
                      onChange={e => setBook({...book, description: e.target.value})}
                    />

                    <div className="border border-dashed border-slate-300 dark:border-slate-700 p-5 rounded-xl">
                      <label className="flex items-center gap-2 font-medium mb-3">
                        <Upload size={20} /> Upload PDF (optional)
                      </label>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={e => setPdf(e.target.files[0] || null)}
                        className="w-full text-sm"
                      />
                      <p className="text-xs text-slate-500 mt-2">
                        PDF only, maximum 20 MB.
                      </p>
                    </div>

                    <button className={buttonClass} type="submit">
                      <Plus size={19} /> Add Book
                    </button>
                  </form>
                </section>

                <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800">
                  <h2 className="text-xl font-bold mb-5">
                    All Books ({books.length})
                  </h2>

                  <div className="space-y-3 max-h-[650px] overflow-y-auto">
                    {books.map((b) => (
                      <div key={b._id || b.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800 flex justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold">{b.title}</p>
                          <p className="text-sm text-slate-500">
                            {typeof b.subject === "object" ? b.subject?.name : b.subject}
                            {" "} · Semester {b.semester}
                          </p>
                          <p className={`text-xs mt-2 ${b.has_pdf ? "text-green-600" : "text-orange-500"}`}>
                            {b.has_pdf ? "PDF Available" : "PDF Not Uploaded"}
                          </p>
                        </div>

                        <button
                          onClick={() => deleteBook(b._id || b.id)}
                          className="self-center p-2 text-red-500 hover:bg-red-100 dark:hover:bg-red-950 rounded-lg"
                          title="Delete book"
                        >
                          <Trash2 size={19} />
                        </button>
                      </div>
                    ))}
                    {books.length === 0 && <p className="text-slate-500">No books found.</p>}
                  </div>
                </section>
              </div>
            )}
          </>
        )}
      </div>

      <footer className="text-center text-xs text-slate-400 py-6">
        ClassHub Administration · 2026
      </footer>
    </div>
  );
}
