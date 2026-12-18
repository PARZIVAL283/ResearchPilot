import { useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";

import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

// Configure the PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

interface PdfViewerProps {
  paperId: number;
  pageNumber: number;
  onPageChange?: (page: number) => void;
}

function PdfViewer({ paperId, pageNumber, onPageChange }: PdfViewerProps) {
  const [numPages, setNumPages] = useState(0);
  const [error, setError] = useState("");
  // Text being typed in the page box (null = not editing)
  const [pageInput, setPageInput] = useState<string | null>(null);

  // Keep the page inside the document, e.g. if a citation points past the end
  const currentPage =
    numPages > 0 ? Math.min(Math.max(pageNumber, 1), numPages) : 1;

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    setError("");
  }

  function goToPage(page: number) {
    setPageInput(null);

    if (page >= 1 && page <= numPages) {
      onPageChange?.(page);
    }
  }

  // Apply the typed page number on Enter or when the box loses focus
  function commitPageInput() {
    if (pageInput === null) return;

    const page = Number(pageInput);

    if (pageInput.trim() !== "" && Number.isInteger(page)) {
      goToPage(page);
    } else {
      setPageInput(null);
    }
  }

  return (
    <div className="w-full rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-gray-800">Original PDF</h2>

        <span className="text-sm text-gray-500">
          {numPages > 0
            ? `Page ${currentPage} of ${numPages}`
            : "Loading PDF..."}
        </span>
      </div>

      {error ? (
        <div className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
          Failed to load PDF: {error}
        </div>
      ) : (
        <div className="flex justify-center overflow-auto rounded-lg bg-gray-100 p-3">
          <Document
            file={`http://127.0.0.1:8000/papers/${paperId}/pdf`}
            onLoadSuccess={onDocumentLoadSuccess}
            onLoadError={(error) => setError(error.message)}
            loading={<p className="p-8 text-gray-500">Loading your PDF...</p>}
          >
            <Page
              pageNumber={currentPage}
              width={Math.min(650, window.innerWidth - 100)}
              renderTextLayer
              renderAnnotationLayer
            />
          </Document>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => goToPage(1)}
          disabled={currentPage <= 1}
          className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
        >
          First
        </button>

        <button
          type="button"
          onClick={() => goToPage(currentPage - 1)}
          disabled={currentPage <= 1}
          className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
        >
          Previous
        </button>

        <div className="flex items-center gap-2 text-sm">
          <span>Page</span>

          <input
            type="number"
            aria-label="Page number"
            min={1}
            max={numPages || 1}
            value={pageInput ?? currentPage}
            disabled={numPages === 0}
            onChange={(event) => setPageInput(event.target.value)}
            onBlur={commitPageInput}
            onKeyDown={(event) => {
              if (event.key === "Enter") commitPageInput();
              if (event.key === "Escape") setPageInput(null);
            }}
            className="w-16 rounded-md border px-2 py-1 text-center"
          />

          <span>of {numPages}</span>
        </div>

        <button
          type="button"
          onClick={() => goToPage(currentPage + 1)}
          disabled={currentPage >= numPages}
          className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
        </button>

        <button
          type="button"
          onClick={() => goToPage(numPages)}
          disabled={currentPage >= numPages}
          className="rounded-lg border px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
        >
          Last
        </button>
      </div>
    </div>
  );
}

export default PdfViewer;