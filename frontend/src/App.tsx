import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  getPapers,
  createPaper,
  uploadPDF,
  comparePapers,
  deletePaper,
  type ResearchPaper,
} from "./services/api";

import PaperDetails from "./components/PaperDetails";

import {
  Plus,
  X,
  BookOpen,
  LayoutDashboard,
  Search,
  BrainCircuit,
  FileText,
  Settings,
  Bell,
  ArrowUpRight,
  Sparkles,
  Languages,
  Trash2,
} from "lucide-react";

function App() {
  const [papers, setPapers] = useState<ResearchPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedPaperId, setSelectedPaperId] = useState<number | null>(null);

  const [notice, setNotice] = useState("");
  const noticeTimer = useRef<number | null>(null);

  const scrollToSection = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  const showComingSoon = (feature: string) => {
    if (noticeTimer.current !== null) {
      window.clearTimeout(noticeTimer.current);
    }

    setNotice(`${feature} is coming soon!`);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 3000);
  };

  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    authors: "",
    abstract: "",
    publication_year: "",
    doi: "",
    source_url: "",
    file_path: "",
  });
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");

  // Paper comparison states
  const [paperId1, setPaperId1] = useState("");
  const [paperId2, setPaperId2] = useState("");
  const [comparing, setComparing] = useState(false);
  const [comparison, setComparison] = useState("");
  const [comparisonError, setComparisonError] = useState("");

  useEffect(() => {
    getPapers()
      .then(setPapers)
      .catch(() => setError("Could not load papers. Check the backend server."))
      .finally(() => setLoading(false));
  }, []);

  // Clear the notice timer when the component unmounts
  useEffect(() => {
    return () => {
      if (noticeTimer.current !== null) {
        window.clearTimeout(noticeTimer.current);
      }
    };
  }, []);

  const handlePDFUpload = async () => {
    if (!selectedFile) {
      setUploadError("Please select a PDF file first.");
      return;
    }

    setUploading(true);
    setUploadError("");
    setUploadSuccess("");

    try {
      const result = await uploadPDF(selectedFile);

      const updatedPapers = await getPapers();
      setPapers(updatedPapers);

      setUploadSuccess(
        `${result.title} uploaded successfully! ${result.extracted_text_length} characters extracted.`,
      );

      setSelectedFile(null);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : "PDF upload failed.",
      );
    } finally {
      setUploading(false);
    }
  };

  const handleCompare = async () => {
    if (!paperId1 || !paperId2) {
      setComparisonError("Please select two research papers.");
      return;
    }

    if (paperId1 === paperId2) {
      setComparisonError("Please select two different papers.");
      return;
    }

    setComparing(true);
    setComparison("");
    setComparisonError("");

    try {
      const result = await comparePapers(Number(paperId1), Number(paperId2));

      setComparison(result.comparison);
    } catch (error) {
      setComparisonError(
        error instanceof Error ? error.message : "Paper comparison failed.",
      );
    } finally {
      setComparing(false);
    }
  };
  const [deletingPaperId, setDeletingPaperId] = useState<number | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const handleDeletePaper = async (paperId: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this research paper? This action cannot be undone.",
    );

    if (!confirmed) return;

    setDeletingPaperId(paperId);
    setDeleteError("");

    try {
      await deletePaper(paperId);

      setPapers((previous) => previous.filter((paper) => paper.id !== paperId));

      if (selectedPaperId === paperId) {
        setSelectedPaperId(null);
      }

      if (Number(paperId1) === paperId) setPaperId1("");
      if (Number(paperId2) === paperId) setPaperId2("");

      setComparison("");
      setComparisonError("");
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Could not delete research paper.",
      );
    } finally {
      setDeletingPaperId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      const newPaper = await createPaper({
        ...formData,
        publication_year: formData.publication_year
          ? Number(formData.publication_year)
          : null,
      });

      setPapers((previous) => [newPaper, ...previous]);

      setFormData({
        title: "",
        authors: "",
        abstract: "",
        publication_year: "",
        doi: "",
        source_url: "",
        file_path: "",
      });

      setShowForm(false);
    } catch {
      setFormError("Could not save the paper. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  // Show individual paper details when a paper is selected
  if (selectedPaperId !== null) {
    return (
      <PaperDetails
        key={selectedPaperId}
        paperId={selectedPaperId}
        onBack={() => setSelectedPaperId(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 text-white min-h-screen p-6 hidden md:flex flex-col">
        <div className="flex items-center gap-3 mb-12">
          <div className="bg-blue-600 p-2 rounded-xl">
            <BrainCircuit size={25} />
          </div>

          <div>
            <h1 className="text-xl font-bold">ResearchPilot</h1>
            <p className="text-xs text-slate-400">Research Intelligence</p>
          </div>
        </div>

        <p className="text-xs text-slate-500 uppercase mb-4">Workspace</p>

        <nav className="space-y-2">
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="w-full flex items-center gap-3 bg-blue-600 p-3 rounded-lg text-left"
          >
            <LayoutDashboard size={19} />
            Dashboard
          </button>

          <button
            onClick={() => scrollToSection("my-library")}
            className="w-full flex items-center gap-3 p-3 rounded-lg text-slate-300 hover:bg-slate-800 text-left"
          >
            <BookOpen size={19} />
            My Library
          </button>

          <button
            onClick={() => showComingSoon("Discover Papers")}
            className="w-full flex items-center gap-3 p-3 rounded-lg text-slate-300 hover:bg-slate-800 text-left"
          >
            <Search size={19} />
            Discover Papers
          </button>

          <button
            onClick={() => scrollToSection("ai-assistant")}
            className="w-full flex items-center gap-3 p-3 rounded-lg text-slate-300 hover:bg-slate-800 text-left"
          >
            <BrainCircuit size={19} />
            AI Assistant
          </button>

          <button
            onClick={() => showComingSoon("Research Reports")}
            className="w-full flex items-center gap-3 p-3 rounded-lg text-slate-300 hover:bg-slate-800 text-left"
          >
            <FileText size={19} />
            Research Reports
          </button>
        </nav>

        <div className="mt-auto">
          <a className="flex items-center gap-3 p-3 rounded-lg text-slate-300 hover:bg-slate-800">
            <Settings size={19} />
            Settings
          </a>

          <div className="border-t border-slate-800 mt-5 pt-5">
            <p className="text-sm font-semibold">ResearchPilot</p>
            <p className="text-xs text-slate-500">Your research companion</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Top Navigation */}
        <header className="bg-white border-b border-slate-200 px-5 md:px-10 py-5 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">Dashboard</h2>
            <p className="text-sm text-slate-500">
              Welcome to your research workspace.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <button className="text-slate-500 hover:text-blue-600">
              <Bell size={21} />
            </button>

            <button className="flex items-center gap-2 border rounded-lg px-3 py-2 text-sm">
              <Languages size={17} />
              English
            </button>

            <div className="w-9 h-9 bg-blue-100 text-blue-700 rounded-full flex items-center justify-center font-bold">
              R
            </div>
          </div>
        </header>

        {/* Coming Soon Notice (fixed so it is visible wherever you are scrolled) */}
        {notice && (
          <div
            role="status"
            className="fixed top-5 right-5 z-50 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-xl text-sm shadow-lg"
          >
            {notice}
          </div>
        )}

        <div className="p-5 md:p-10 max-w-7xl mx-auto">
          {/* Welcome Section */}
          <section className="flex flex-col md:flex-row justify-between md:items-center gap-5 mb-9">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Your Research Workspace
              </h1>

              <p className="text-slate-500 mt-2">
                Explore papers, understand research, and discover new ideas.
              </p>
            </div>

            <button
              onClick={() => setShowForm(true)}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl flex items-center justify-center gap-2 font-medium"
            >
              <Plus size={19} />
              Add Research Paper
            </button>
          </section>

          {/* PDF Upload Section */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-9">
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-blue-100 text-blue-600 p-3 rounded-xl">
                <FileText size={24} />
              </div>

              <div>
                <h2 className="text-lg font-bold">Upload Research Paper</h2>
                <p className="text-sm text-slate-500">
                  Upload a PDF to add it to your research library.
                </p>
              </div>
            </div>

            <input
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] || null);
                setUploadError("");
                setUploadSuccess("");
              }}
              className="block w-full text-sm text-slate-600 border border-slate-200 rounded-lg p-3 mb-4"
            />

            {selectedFile && (
              <p className="text-sm text-slate-600 mb-3">
                Selected: {selectedFile.name}
              </p>
            )}

            {uploadError && (
              <p className="text-sm text-red-600 mb-3">{uploadError}</p>
            )}

            {uploadSuccess && (
              <p className="text-sm text-green-600 mb-3">{uploadSuccess}</p>
            )}

            <button
              onClick={handlePDFUpload}
              disabled={!selectedFile || uploading}
              className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl font-medium disabled:opacity-50"
            >
              {uploading ? "Uploading PDF..." : "Upload PDF"}
            </button>
          </section>

          {/* Statistics */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-9">
            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex justify-between items-center">
                <p className="text-sm text-slate-500">Total Papers</p>
                <BookOpen className="text-blue-600" size={22} />
              </div>

              <h2 className="text-3xl font-bold mt-4">{papers.length}</h2>

              <p className="text-xs text-slate-400 mt-2">
                Papers in your library
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex justify-between items-center">
                <p className="text-sm text-slate-500">AI Conversations</p>
                <BrainCircuit className="text-purple-600" size={22} />
              </div>

              <h2 className="text-3xl font-bold mt-4">0</h2>

              <p className="text-xs text-slate-400 mt-2">
                Research discussions
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6">
              <div className="flex justify-between items-center">
                <p className="text-sm text-slate-500">Reports Generated</p>
                <FileText className="text-emerald-600" size={22} />
              </div>

              <h2 className="text-3xl font-bold mt-4">0</h2>

              <p className="text-xs text-slate-400 mt-2">Research reports</p>
            </div>
          </section>

          {/* Paper Comparison Section */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-9">
            <div className="flex items-center gap-3 mb-5">
              <div className="bg-purple-100 text-purple-600 p-3 rounded-xl">
                <BrainCircuit size={24} />
              </div>

              <div>
                <h2 className="text-xl font-bold">Compare Research Papers</h2>

                <p className="text-sm text-slate-500">
                  Analyze two research papers and discover their similarities,
                  differences, and research gaps.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
              {/* First Paper */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  First Research Paper
                </label>

                <select
                  value={paperId1}
                  onChange={(e) => {
                    setPaperId1(e.target.value);
                    setComparison("");
                    setComparisonError("");
                  }}
                  className="w-full border border-slate-300 rounded-lg p-3"
                >
                  <option value="">Select first paper</option>

                  {papers.map((paper) => (
                    <option key={paper.id} value={paper.id}>
                      {paper.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Second Paper */}
              <div>
                <label className="block text-sm font-medium mb-2">
                  Second Research Paper
                </label>

                <select
                  value={paperId2}
                  onChange={(e) => {
                    setPaperId2(e.target.value);
                    setComparison("");
                    setComparisonError("");
                  }}
                  className="w-full border border-slate-300 rounded-lg p-3"
                >
                  <option value="">Select second paper</option>

                  {papers.map((paper) => (
                    <option
                      key={paper.id}
                      value={paper.id}
                      disabled={String(paper.id) === paperId1}
                    >
                      {paper.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              onClick={handleCompare}
              disabled={
                comparing ||
                papers.length < 2 ||
                !paperId1 ||
                !paperId2 ||
                paperId1 === paperId2
              }
              className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-xl font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <Sparkles size={18} />

              {comparing ? "Comparing Papers..." : "Compare Papers"}
            </button>

            {papers.length < 2 && (
              <p className="text-sm text-amber-600 mt-3">
                Upload at least two research papers to use this feature.
              </p>
            )}

            {comparisonError && (
              <div className="mt-4 bg-red-50 border border-red-200 text-red-700 p-4 rounded-lg text-sm">
                {comparisonError}
              </div>
            )}

            {comparing && (
              <div className="mt-5 bg-purple-50 p-5 rounded-xl">
                <p className="text-purple-700 font-medium">
                  AI is analyzing both research papers. Please wait...
                </p>
                <p className="text-sm text-purple-500 mt-1">
                  This may take a little time.
                </p>
              </div>
            )}

            {comparison && (
              <div className="mt-7 border-t border-slate-200 pt-6">
                <div className="flex items-center gap-2 mb-5">
                  <Sparkles className="text-purple-600" size={22} />

                  <h3 className="text-xl font-bold text-slate-900">
                    AI Comparison Results
                  </h3>
                </div>

                <div className="bg-slate-50 rounded-xl p-5 md:p-7 overflow-x-auto">
                  <article className="text-sm leading-7 text-slate-700 space-y-4">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h2: ({ children }) => (
                          <h2 className="text-lg font-bold text-slate-900 mt-6 mb-3">
                            {children}
                          </h2>
                        ),
                        h3: ({ children }) => (
                          <h3 className="text-base font-semibold text-slate-900 mt-5 mb-2">
                            {children}
                          </h3>
                        ),
                        p: ({ children }) => <p className="mb-3">{children}</p>,
                        ul: ({ children }) => (
                          <ul className="list-disc pl-6 mb-4 space-y-2">
                            {children}
                          </ul>
                        ),
                        ol: ({ children }) => (
                          <ol className="list-decimal pl-6 mb-4 space-y-2">
                            {children}
                          </ol>
                        ),
                        table: ({ children }) => (
                          <div className="overflow-x-auto mb-5">
                            <table className="w-full border-collapse border border-slate-300 text-sm">
                              {children}
                            </table>
                          </div>
                        ),
                        th: ({ children }) => (
                          <th className="border border-slate-300 bg-slate-200 p-3 text-left font-semibold">
                            {children}
                          </th>
                        ),
                        td: ({ children }) => (
                          <td className="border border-slate-300 p-3 align-top">
                            {children}
                          </td>
                        ),
                      }}
                    >
                      {comparison}
                    </ReactMarkdown>
                  </article>
                </div>
              </div>
            )}
          </section>

          {/* AI Assistant Banner */}
          <section
            id="ai-assistant"
            className="bg-gradient-to-r from-blue-700 to-indigo-700 rounded-2xl p-7 md:p-9 text-white mb-10"
          >
            <div className="flex items-center gap-2 text-blue-200 text-sm mb-3">
              <Sparkles size={17} />
              YOUR AI RESEARCH COMPANION
            </div>

            <h2 className="text-2xl md:text-3xl font-bold">
              Have a research question?
            </h2>

            <p className="text-blue-100 mt-3 max-w-xl">
              Ask questions about academic research, understand complex
              methodologies, and explore research directions.
            </p>

            <button
              onClick={() => scrollToSection("my-library")}
              className="mt-6 bg-white text-blue-700 px-5 py-3 rounded-xl font-semibold flex items-center gap-2 hover:bg-blue-50"
            >
              Start Researching
              <ArrowUpRight size={18} />
            </button>
          </section>

          {/* Recent Papers */}
          <section id="my-library">
            <div className="flex justify-between items-center mb-5">
              <div>
                <h2 className="text-xl font-bold">My Research Papers</h2>

                <p className="text-sm text-slate-500 mt-1">
                  Papers stored in your ResearchPilot library
                </p>
              </div>
            </div>

            {loading ? (
              <p className="text-slate-500">Loading research papers...</p>
            ) : error ? (
              <p className="text-red-600">{error}</p>
            ) : papers.length === 0 ? (
              <p className="text-slate-500">No research papers found yet.</p>
            ) : (
              <div className="space-y-4">
                {papers.map((paper) => (
                  <div
                    key={paper.id}
                    onClick={() => setSelectedPaperId(paper.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        setSelectedPaperId(paper.id);
                      }
                    }}
                    className="cursor-pointer rounded-xl border border-gray-100 bg-white p-5 transition hover:bg-gray-50 hover:shadow-sm"
                  >
                    <h3 className="font-semibold text-gray-800">
                      {paper.title}
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      {paper.authors || "Authors not available"}
                    </p>

                    <p className="mt-2 text-xs text-blue-600">View Paper →</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Footer */}
          <footer className="mt-12 border-t border-slate-200 pt-6 text-center text-xs text-slate-400">
            ResearchPilot · AI-powered research intelligence
          </footer>
        </div>

        {/* Add Research Paper Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold">Add Research Paper</h2>

                  <p className="text-sm text-slate-500 mt-1">
                    Enter the details of your academic paper.
                  </p>
                </div>

                <button
                  onClick={() => setShowForm(false)}
                  className="text-slate-500 hover:text-red-500"
                >
                  <X size={22} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Paper Title *
                  </label>

                  <input
                    required
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    className="w-full border rounded-lg p-3"
                    placeholder="Enter research paper title"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Authors
                  </label>

                  <input
                    value={formData.authors}
                    onChange={(e) =>
                      setFormData({ ...formData, authors: e.target.value })
                    }
                    className="w-full border rounded-lg p-3"
                    placeholder="e.g. Author One, Author Two"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Abstract
                  </label>

                  <textarea
                    value={formData.abstract}
                    onChange={(e) =>
                      setFormData({ ...formData, abstract: e.target.value })
                    }
                    className="w-full border rounded-lg p-3 min-h-28"
                    placeholder="Enter paper abstract"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Publication Year
                  </label>

                  <input
                    type="number"
                    min="1900"
                    max={new Date().getFullYear()}
                    value={formData.publication_year}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        publication_year: e.target.value,
                      })
                    }
                    className="w-full border rounded-lg p-3"
                    placeholder="e.g. 2024"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">DOI</label>

                  <input
                    value={formData.doi}
                    onChange={(e) =>
                      setFormData({ ...formData, doi: e.target.value })
                    }
                    className="w-full border rounded-lg p-3"
                    placeholder="e.g. 10.1000/example"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">
                    Paper URL
                  </label>

                  <input
                    type="url"
                    value={formData.source_url}
                    onChange={(e) =>
                      setFormData({ ...formData, source_url: e.target.value })
                    }
                    className="w-full border rounded-lg p-3"
                    placeholder="https://..."
                  />
                </div>

                {formError && (
                  <p className="text-red-600 text-sm">{formError}</p>
                )}

                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="px-5 py-3 border rounded-lg"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-3 bg-blue-600 text-white rounded-lg disabled:opacity-50"
                  >
                    {saving ? "Saving..." : "Save Paper"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
