import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useEffect, useRef, useState } from "react";
import PdfViewer from "./PdfViewer";

import {
  ArrowLeft,
  FileText,
  Sparkles,
  Loader2,
  AlertCircle,
} from "lucide-react";

import {
  type ResearchPaper,
  summarizePaper,
  askPaperQuestion,
} from "../services/api";

interface PaperDetailsProps {
  paperId: number;
  onBack: () => void;
}

// Clean unnecessary Markdown formatting
function cleanMarkdown(content: string) {
  return content
    .replace(/^\s*\*\*(#{1,6}\s.*)\*\*\s*$/gm, "$1")
    .replace(/\\\r?\n/g, "\n");
}

// Extract individual PDF pages from stored text
function extractPdfPages(fullText: string) {
  const pagePattern = /--- Page (\d+) ---/g;
  const matches = [...fullText.matchAll(pagePattern)];

  return matches.map((match, index) => {
    const start = (match.index ?? 0) + match[0].length;

    const end =
      index + 1 < matches.length ? matches[index + 1].index! : fullText.length;

    return {
      pageNumber: Number(match[1]),
      text: fullText.slice(start, end).trim(),
    };
  });
}

// Convert PDF page references into Markdown links
function makeCitationsClickable(content: string) {
  return cleanMarkdown(content)
    .replace(
      /\[PDF Pages\s+(\d+)\s*[-–]\s*(\d+)\]/gi,
      "[PDF Pages $1–$2](#pdf-page-$1)",
    )
    .replace(/\[PDF Page\s+(\d+)\]/gi, "[PDF Page $1](#pdf-page-$1)");
}

export default function PaperDetails({ paperId, onBack }: PaperDetailsProps) {
  const [paper, setPaper] = useState<ResearchPaper | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activePdfPage, setActivePdfPage] = useState(1);
  const pdfViewerRef = useRef<HTMLDivElement>(null);
  const [summary, setSummary] = useState("");
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState("");

  // Paper Question Answering
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [asking, setAsking] = useState(false);
  const [questionError, setQuestionError] = useState("");

  // Fetch paper details
  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError("");
    setPaper(null);
    setSummary("");
    setSummaryError("");
    setQuestion("");
    setAnswer("");
    setQuestionError("");
    setActivePdfPage(1);

    fetch(`http://127.0.0.1:8000/papers/${paperId}`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Paper not found");
        }

        return response.json();
      })
      .then((data) => {
        if (cancelled) return;

        setPaper(data);
        setSummary(data.summary || "");
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load paper.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [paperId]);

  // Generate AI summary
  const handleSummarize = async () => {
    setSummarizing(true);
    setSummaryError("");

    try {
      const result = await summarizePaper(paperId);
      setSummary(result.summary);
    } catch (error) {
      setSummaryError(
        error instanceof Error ? error.message : "AI summarization failed.",
      );
    } finally {
      setSummarizing(false);
    }
  };

  // Ask a question about the research paper
  const handleAskQuestion = async () => {
    if (!question.trim()) return;

    setAsking(true);
    setQuestionError("");
    setAnswer("");

    try {
      const result = await askPaperQuestion(paperId, question.trim());

      setAnswer(result.answer);
    } catch (error) {
      setQuestionError(
        error instanceof Error
          ? error.message
          : "Failed to answer your question.",
      );
    } finally {
      setAsking(false);
    }
  };

  // Loading state
  if (loading) {
    return <div className="p-8 text-gray-600">Loading paper...</div>;
  }

  // Error state
  if (error || !paper) {
    return (
      <div className="mx-auto w-full max-w-[1600px] p-4 md:p-8">
        <p className="mb-4 text-red-600">{error || "Paper not found"}</p>

        <button
          onClick={onBack}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white"
        >
          Go Back
        </button>
      </div>
    );
  }

  // Extract PDF pages
  const pdfPages = extractPdfPages(paper.full_text || "");

  // Prepare summary and answer with clickable citations
  const linkedSummary = makeCitationsClickable(summary);
  const linkedAnswer = makeCitationsClickable(answer);

  // Navigate to a specific extracted PDF page
  const handleCitationClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href?: string,
  ) => {
    if (!href?.startsWith("#pdf-page-")) {
      return;
    }

    event.preventDefault();

    const pageNumber = Number(href.replace("#pdf-page-", ""));

    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      return;
    }

    setActivePdfPage(pageNumber);

    pdfViewerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  };

  return (
    <div className="p-8">
      {/* Back Button */}
      <button
        onClick={onBack}
        className="mb-6 flex items-center gap-2 text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft size={18} />
        Back to Dashboard
      </button>

      {/* Paper Details Card */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        {/* Paper Header */}
        <div className="mb-4 flex items-center gap-3">
          <FileText size={28} className="text-blue-600" />

          <span className="text-sm text-gray-500">
            Research Paper #{paper.id}
          </span>
        </div>

        <h1 className="mb-4 text-2xl font-bold text-gray-900">{paper.title}</h1>

        <p className="mb-2 text-gray-600">
          {paper.authors || "Authors not available"}
        </p>

        <p className="mb-6 text-sm text-gray-500">
          Publication Year: {paper.publication_year || "Not available"}
        </p>

        {/* Abstract */}
        <h2 className="mb-2 text-lg font-semibold">Abstract</h2>

        <p className="mb-6 whitespace-pre-wrap text-gray-700">
          {paper.abstract || "No abstract available."}
        </p>

        {/* Research Workspace */}
        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
          {/* Original PDF Viewer */}
          <div
            ref={pdfViewerRef}
            className="min-w-0 scroll-mt-6 lg:sticky lg:top-6"
          >
            <PdfViewer
              paperId={paperId}
              pageNumber={activePdfPage}
              onPageChange={setActivePdfPage}
            />
          </div>

          {/* Right-hand Panel */}
          <div className="min-w-0">
            {/* Extracted Full Text */}
            <div className="mb-6">
              <h2 className="mb-2 text-lg font-semibold">
                Extracted Full Text
              </h2>

              <div className="mb-3 text-sm text-gray-500">
                {paper.full_text?.length || 0} characters extracted
              </div>

              <div className="max-h-[600px] overflow-y-auto rounded-lg bg-gray-50 p-5 text-sm leading-7 text-gray-700">
                {pdfPages.length > 0 ? (
                  pdfPages.map((page) => (
                    <div
                      key={page.pageNumber}
                      id={`pdf-page-${page.pageNumber}`}
                      className="mb-6 scroll-mt-4 border-b border-gray-200 pb-5"
                    >
                      <h3 className="mb-3 font-bold text-blue-700">
                        PDF Page {page.pageNumber}
                      </h3>

                      <p className="whitespace-pre-wrap">{page.text}</p>
                    </div>
                  ))
                ) : (
                  <p>No extracted text available.</p>
                )}
              </div>
            </div>

            {/* AI Summary Section */}
            <div className="mt-8 border-t border-gray-200 pt-6">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="text-purple-600" size={26} />

                <h2 className="text-xl font-bold text-gray-900">
                  AI Research Summary
                </h2>
              </div>

              <p className="mb-4 text-sm text-gray-500">
                Generate an AI-powered academic summary covering the problem,
                objectives, methodology, dataset, findings, and limitations.
              </p>

              {/* Generate Button */}
              <button
                onClick={handleSummarize}
                disabled={summarizing || !paper.full_text}
                className="flex items-center gap-2 rounded-lg bg-purple-600 px-5 py-3 font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {summarizing ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Generating Summary...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    {summary ? "Regenerate AI Summary" : "Generate AI Summary"}
                  </>
                )}
              </button>

              {/* Loading Message */}
              {summarizing && (
                <div className="mt-4 rounded-lg bg-purple-50 p-4 text-sm text-purple-700">
                  ResearchPilot is analyzing your paper. This may take a few
                  minutes. Please keep this page open.
                </div>
              )}

              {/* Error Message */}
              {summaryError && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-4 text-sm text-red-600">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />

                  <p>{summaryError}</p>
                </div>
              )}

              {/* Generated Summary */}
              {summary && (
                <div className="mt-6">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">
                      Generated Summary
                    </h3>

                    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
                      Saved
                    </span>
                  </div>

                  <div className="rounded-xl border border-purple-100 bg-purple-50 p-6 text-sm leading-7 text-gray-800">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        // Clickable PDF citations
                        a: ({ href, children }) => (
                          <a
                            href={href}
                            onClick={(event) =>
                              handleCitationClick(event, href)
                            }
                            className="cursor-pointer font-semibold text-blue-700 underline decoration-blue-400 hover:text-blue-900"
                          >
                            {children}
                          </a>
                        ),

                        h2: ({ children }) => (
                          <h2 className="mb-3 mt-6 border-b border-purple-200 pb-2 text-lg font-bold text-gray-900 first:mt-0">
                            {children}
                          </h2>
                        ),

                        h3: ({ children }) => (
                          <h3 className="mb-2 mt-4 text-base font-semibold text-gray-900">
                            {children}
                          </h3>
                        ),

                        p: ({ children }) => (
                          <p className="mb-4">{children}</p>
                        ),

                        ul: ({ children }) => (
                          <ul className="mb-4 list-disc space-y-2 pl-6">
                            {children}
                          </ul>
                        ),

                        ol: ({ children }) => (
                          <ol className="mb-4 list-decimal space-y-2 pl-6">
                            {children}
                          </ol>
                        ),

                        li: ({ children }) => <li>{children}</li>,

                        strong: ({ children }) => (
                          <strong className="font-semibold text-gray-900">
                            {children}
                          </strong>
                        ),
                      }}
                    >
                      {linkedSummary}
                    </ReactMarkdown>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!summary && !summarizing && (
                <div className="mt-5 rounded-lg border border-dashed border-gray-300 p-6 text-center">
                  <Sparkles size={30} className="mx-auto mb-2 text-gray-400" />

                  <p className="text-sm text-gray-500">
                    No AI summary generated yet.
                  </p>
                </div>
              )}
            </div>
            {/* End AI Summary Section */}

            {/* Ask Your Paper Section */}
            <div className="mt-8 border-t border-gray-200 pt-6">
              <div className="mb-4 flex items-center gap-2">
                <Sparkles className="text-blue-600" size={26} />
                <h2 className="text-xl font-bold text-gray-900">
                  Ask Your Paper
                </h2>
              </div>

              <p className="mb-4 text-sm text-gray-500">
                Ask questions about this research paper and get AI-generated
                answers with PDF page references.
              </p>

              <textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Example: What are the main limitations of this research?"
                rows={3}
                className="w-full rounded-lg border border-gray-300 p-4 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <button
                onClick={handleAskQuestion}
                disabled={asking || !question.trim()}
                className="mt-3 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {asking ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Thinking...
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    Ask Question
                  </>
                )}
              </button>

              {asking && (
                <div className="mt-4 rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
                  ResearchPilot is searching the paper and preparing your
                  answer. Please wait...
                </div>
              )}

              {questionError && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-red-50 p-4 text-sm text-red-600">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <p>{questionError}</p>
                </div>
              )}

              {answer && (
                <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-6">
                  <h3 className="mb-4 font-semibold text-gray-900">
                    ResearchPilot's Answer
                  </h3>

                  <div className="text-sm leading-7 text-gray-800">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        a: ({ href, children }) => (
                          <a
                            href={href}
                            onClick={(event) =>
                              handleCitationClick(event, href)
                            }
                            className="cursor-pointer font-semibold text-blue-700 underline hover:text-blue-900"
                          >
                            {children}
                          </a>
                        ),

                        h2: ({ children }) => (
                          <h2 className="mb-3 mt-5 text-lg font-bold text-gray-900">
                            {children}
                          </h2>
                        ),

                        h3: ({ children }) => (
                          <h3 className="mb-2 mt-4 font-semibold text-gray-900">
                            {children}
                          </h3>
                        ),

                        p: ({ children }) => (
                          <p className="mb-4">{children}</p>
                        ),

                        ul: ({ children }) => (
                          <ul className="mb-4 list-disc space-y-2 pl-6">
                            {children}
                          </ul>
                        ),

                        ol: ({ children }) => (
                          <ol className="mb-4 list-decimal space-y-2 pl-6">
                            {children}
                          </ol>
                        ),

                        strong: ({ children }) => (
                          <strong className="font-semibold text-gray-900">
                            {children}
                          </strong>
                        ),
                      }}
                    >
                      {linkedAnswer}
                    </ReactMarkdown>
                  </div>
                </div>
              )}
            </div>
            {/* End Ask Your Paper Section */}
          </div>
          {/* End right-hand panel */}
        </div>
        {/* End Research Workspace grid */}
      </div>
      {/* End Paper Details Card */}
    </div>
  );
}
