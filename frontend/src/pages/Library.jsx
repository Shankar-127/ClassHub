
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Search,
  Download,
  Eye,
  Sun,
  Moon,
  Loader2,
  FileText,
  X,
} from "lucide-react";
import api from "../services/api";

export default function Library() {
  const navigate = useNavigate();

  const [books, setBooks] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");
  const [selectedSemester, setSelectedSemester] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [pdfTitle, setPdfTitle] = useState("");
  const [pdfLoading, setPdfLoading] = useState(false);

  const [darkMode, setDarkMode] = useState(
    localStorage.getItem("classhub_theme") === "dark"
  );

  useEffect(() => {
    const fetchLibrary = async () => {
      try {
        setLoading(true);

        const [booksResponse, subjectsResponse] = await Promise.all([
          api.get("/books"),
          api.get("/subjects"),
        ]);

        const bookData = booksResponse.data;
        const subjectData = subjectsResponse.data;

        setBooks(
          Array.isArray(bookData)
            ? bookData
            : bookData.books || []
        );

        setSubjects(
          Array.isArray(subjectData)
            ? subjectData
            : subjectData.subjects || []
        );
      } catch (err) {
        setError(
          err.response?.data?.detail || "Could not load the library."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLibrary();
  }, []);

  const toggleTheme = () => {
    const next = !darkMode;
    setDarkMode(next);
    localStorage.setItem("classhub_theme", next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
  };

  const filteredBooks = books.filter((book) => {
    const title = (book.title || "").toLowerCase();
    const author = (book.author || "").toLowerCase();
    const query = search.toLowerCase();

    const matchesSearch =
      title.includes(query) || author.includes(query);

    const matchesSubject =
      selectedSubject === "All" ||
      book.subject === selectedSubject;

    const matchesSemester =
      selectedSemester === "All" ||
      String(book.semester) === selectedSemester;

    return matchesSearch && matchesSubject && matchesSemester;
  });

  const openPdf = async (book, download = false) => {
    const bookId = book._id || book.id;

    if (!bookId) {
      setError("This book has an invalid ID.");
      return;
    }

    try {
      setPdfLoading(true);
      setError("");

      const response = await api.get(
        `/books/${bookId}/pdf`,
        {
          params: { download },
          responseType: "blob",
        }
      );

      const url = URL.createObjectURL(response.data);

      if (download) {
        const link = document.createElement("a");
        link.href = url;
        link.download = book.pdf_filename || `${book.title || "book"}.pdf`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      } else {
        setPdfUrl(url);
        setPdfTitle(book.title || "PDF Preview");
      }
    } catch (err) {
      setError("Unable to open this PDF. Please try again.");
    } finally {
      setPdfLoading(false);
    }
  };

  const closePdf = () => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
    setPdfUrl("");
    setPdfTitle("");
  };

  const getSubjectName = (subject) => {
    if (typeof subject === "object" && subject !== null) {
      return subject.name || "";
    }
    return subject || "";
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 transition-colors">

      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-white"
            >
              <ArrowLeft size={21} />
            </button>

            <div className="flex items-center gap-2">
              <BookOpen className="text-blue-600" size={25} />
              <h1 className="text-xl font-bold text-slate-800 dark:text-white">
                Digital Library
              </h1>
            </div>
          </div>

          <button
            onClick={toggleTheme}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-yellow-300"
          >
            {darkMode ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8">

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white">
            Explore Study Materials
          </h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2">
            Find your books, notes and subject materials.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">

          <div className="relative md:col-span-1">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              size={19}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search books..."
              className="w-full pl-11 pr-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-white outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-white outline-none"
          >
            <option value="All">All Subjects</option>
            {subjects.map((subject, index) => {
              const name = getSubjectName(subject);
              return (
                <option key={subject._id || index} value={name}>
                  {name}
                </option>
              );
            })}
          </select>

          <select
            value={selectedSemester}
            onChange={(e) => setSelectedSemester(e.target.value)}
            className="px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-white outline-none"
          >
            <option value="All">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((semester) => (
              <option key={semester} value={String(semester)}>
                Semester {semester}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="animate-spin text-blue-600" size={35} />
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
            <FileText className="mx-auto text-slate-400 mb-4" size={42} />
            <h3 className="font-semibold text-slate-700 dark:text-white">
              No books found
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mt-2">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredBooks.map((book) => {
              const bookId = book._id || book.id;

              return (
                <div
                  key={bookId}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:shadow-lg transition"
                >
                  <div className="flex items-start justify-between">
                    <div className="p-3 rounded-xl bg-blue-100 dark:bg-blue-950 text-blue-600">
                      <FileText size={25} />
                    </div>

                    <span className="text-xs px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {book.semester
                        ? `Semester ${book.semester}`
                        : "Study Material"}
                    </span>
                  </div>

                  <h3 className="text-lg font-semibold text-slate-800 dark:text-white mt-5">
                    {book.title || "Untitled Book"}
                  </h3>

                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
                    {getSubjectName(book.subject) || "General"}
                  </p>

                  {book.author && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                      By {book.author}
                    </p>
                  )}

                  {book.description && (
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-3 line-clamp-2">
                      {book.description}
                    </p>
                  )}

                  <div className="flex gap-2 mt-6">
                    <button
                      onClick={() => openPdf(book, false)}
                      disabled={!book.has_pdf || pdfLoading}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-40"
                    >
                      <Eye size={17} />
                      Preview
                    </button>

                    <button
                      onClick={() => openPdf(book, true)}
                      disabled={!book.has_pdf || pdfLoading}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40"
                      title="Download PDF"
                    >
                      <Download size={18} />
                    </button>
                  </div>

                  {!book.has_pdf && (
                    <p className="text-xs text-slate-400 mt-3">
                      PDF not uploaded yet.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>

      {pdfUrl && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl h-[90vh] bg-white dark:bg-slate-900 rounded-2xl overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-semibold text-slate-800 dark:text-white truncate">
                {pdfTitle}
              </h3>
              <button
                onClick={closePdf}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-white"
              >
                <X size={21} />
              </button>
            </div>

            <iframe
              src={pdfUrl}
              title={pdfTitle}
              className="flex-1 w-full"
            />
          </div>
        </div>
      )}
    </div>
  );
}
