const API_BASE_URL = "http://127.0.0.1:8000";

export interface ResearchPaper {
  id: number;
  title: string;
  authors: string | null;
  abstract: string | null;
  publication_year: number | null;
  doi: string | null;
  source_url: string | null;
  file_path: string | null;
  created_at: string;
  full_text: string | null;
}

export async function getPapers(): Promise<ResearchPaper[]> {
  const response = await fetch(`${API_BASE_URL}/papers/`);

  if (!response.ok) {
    throw new Error("Failed to retrieve research papers");
  }

  return response.json();
}

export async function createPaper(
  paper: Omit<ResearchPaper, "id" | "created_at" | "full_text">
): Promise<ResearchPaper> {
  const response = await fetch(`${API_BASE_URL}/papers/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(paper),
  });

  if (!response.ok) {
    throw new Error("Failed to create research paper");
  }

  return response.json();
}

export interface PDFUploadResponse {
  message: string;
  paper_id: number;
  title: string;
  filename: string;
  extracted_text_length: number;
}

export async function uploadPDF(file: File): Promise<PDFUploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/upload/pdf`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "PDF upload failed");
  }

  return response.json();
}

export interface SummarizationResponse {
  message: string;
  paper_id: number;
  title: string;
  summary: string;
}

export async function summarizePaper(
  paperId: number
): Promise<SummarizationResponse> {
  const response = await fetch(`${API_BASE_URL}/ai/summarize/${paperId}`, {
    method: "POST",
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "AI summarization failed");
  }

  return response.json();
}

// Paper Question Answering

export interface PaperAnswer {
  paper_id: number;
  title: string;
  question: string;
  answer: string;
  sources: number[];
}

export async function askPaperQuestion(
  paperId: number,
  question: string
): Promise<PaperAnswer> {
  const response = await fetch(`${API_BASE_URL}/ai/ask/${paperId}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ question }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Failed to answer your question");
  }

  return data;
}

export interface PaperComparison {
  paper_1: {
    id: number;
    title: string;
  };
  paper_2: {
    id: number;
    title: string;
  };
  comparison: string;
}

export async function comparePapers(
  paperId1: number,
  paperId2: number
): Promise<PaperComparison> {
  const response = await fetch(`${API_BASE_URL}/ai/compare`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      paper_id_1: paperId1,
      paper_id_2: paperId2,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.detail || "Failed to compare research papers");
  }

  return data;
}

export async function deletePaper(paperId: number): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/papers/${paperId}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));

    throw new Error(data.detail || "Failed to delete research paper.");
  }
}