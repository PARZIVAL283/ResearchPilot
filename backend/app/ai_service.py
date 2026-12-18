import os
import re
import time

from dotenv import load_dotenv
from groq import Groq

from app.pdf_service import (
    extract_pages_from_text,
    build_page_chunks,
)

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY is missing from .env")

client = Groq(api_key=api_key)

MODEL_NAME = "openai/gpt-oss-120b"

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "been", "by", "can",
    "could", "did", "do", "does", "for", "from", "had", "has", "have",
    "how", "in", "into", "is", "it", "its", "of", "on", "or", "paper",
    "study", "that", "the", "their", "them", "there", "these", "they",
    "this", "those", "to", "was", "were", "what", "when", "where",
    "which", "who", "why", "will", "with", "would", "about", "me",
    "please", "explain", "tell",
}


def generate_ai_response(prompt: str, max_tokens: int = 1500) -> str:
    max_retries = 3

    for attempt in range(max_retries + 1):
        try:
            response = client.chat.completions.create(
                model=MODEL_NAME,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=max_tokens,
                reasoning_effort="low",
            )

            content = response.choices[0].message.content or ""

            if not content.strip():
                raise RuntimeError(
                    "The model returned an empty response. Please retry."
                )

            return content

        except Exception as error:
            error_message = str(error)

            if "rate_limit_exceeded" not in error_message:
                raise

            # Daily quota cannot be fixed with a short retry.
            if "tokens per day" in error_message.lower():
                raise RuntimeError(
                    "Groq daily token quota exhausted. "
                    "Your completed sections have been saved. "
                    "Please retry after your quota resets."
                ) from error

            if attempt == max_retries:
                raise

            match = re.search(
                r"try again in ([\d.]+)s",
                error_message,
                re.IGNORECASE,
            )
            wait_time = float(match.group(1)) + 2 if match else 30

            print(
                f"Per-minute limit reached. "
                f"Retrying in {wait_time:.1f} seconds..."
            )
            time.sleep(wait_time)

    raise RuntimeError("AI response generation failed.")


def summarize_research_paper(paper, db):
    max_chars = 12000
    full_text = paper.full_text or ""

    if not full_text.strip():
        raise ValueError("No readable paper text found.")

    pages = extract_pages_from_text(full_text)

    if not pages:
        raise ValueError("Could not identify PDF page markers.")

    chunks = build_page_chunks(pages, max_chars=max_chars)
    total_chunks = len(chunks)

    # Load previously saved progress
    progress = paper.section_summaries or {}

    # Reset progress if chunk configuration changed
    if (
        progress.get("chunking_method") != "page_aware_v1"
        or progress.get("max_chars") != max_chars
        or progress.get("total_chunks") != total_chunks
        or not isinstance(progress.get("completed"), dict)
    ):
        progress = {
            "chunking_method": "page_aware_v1",
            "max_chars": max_chars,
            "total_chunks": total_chunks,
            "completed": {},
        }
        paper.section_summaries = progress
        db.commit()

    # Work on a copy so SQLAlchemy detects the change when saving
    completed = dict(progress["completed"])

    print(f"Paper divided into {total_chunks} page-aware sections.")

    for index, chunk in enumerate(chunks):
        section_number = str(index + 1)

        if completed.get(section_number, "").strip():
            print(f"Skipping completed section {section_number}.")
            continue

        print(
            f"Analyzing section {index + 1}/{total_chunks} "
            f"(PDF pages {chunk['page_start']}-{chunk['page_end']})..."
        )

        prompt = f"""You are an academic research assistant.

Paper: {paper.title}
Authors: {paper.authors or "Not available"}

Source PDF pages: {chunk["page_start"]} to {chunk["page_end"]}

Analyze this paper content:

{chunk["text"]}

Extract concise, evidence-based information about:
- Research problem and objectives
- Methodology and models
- Dataset and sample size
- Evaluation metrics
- Findings and limitations

Citation rules:
- Every factual bullet must include a page citation.
- Use [PDF Page N] for a single page.
- Use [PDF Pages N-M] for multiple supporting pages.
- Cite only pages included in this section.
- Place citations immediately after the supported claim.
- Never invent page numbers.
- If evidence is unavailable, say so.

Other rules:
- Use only information from this section.
- Preserve important technical details and numbers.
- Do not invent missing information.
- Use short bullet points.
- Mark unavailable information as "Not found in this section".
"""

        completed[section_number] = generate_ai_response(
            prompt, max_tokens=1200
        )

        # Save immediately after successful generation
        paper.section_summaries = {
            "chunking_method": "page_aware_v1",
            "max_chars": max_chars,
            "total_chunks": total_chunks,
            "completed": dict(completed),
        }
        db.commit()

        print(f"Section {index + 1} saved successfully.")

    combined_text = "\n\n".join(
        completed[str(i)] for i in range(1, total_chunks + 1)
    )

    print("Generating final structured summary...")

    final_prompt = f"""You are an expert academic research assistant.

Paper: {paper.title}
Authors: {paper.authors or "Not available"}

Create a structured research paper summary using
the section summaries below:

{combined_text}

Use these headings:

## 1. Research Problem
## 2. Research Objectives
## 3. Research Questions
## 4. Proposed Methodology
## 5. Dataset
## 6. Models and Algorithms
## 7. Evaluation Metrics
## 8. Key Findings
## 9. Limitations
## 10. Future Research Directions

Rules:
- Use plain Markdown headings.
- Use concise bullet points.
- Do not invent missing information.
- Write "Not explicitly stated" when information is unavailable.
- Distinguish author-stated limitations from inferred gaps.
- Keep the summary academically accurate.
- Preserve source page citations exactly.
- Every factual claim must have supporting PDF page citations.
- Do not remove citations when combining section summaries.
- Never invent page numbers.
- If evidence is insufficient, say so explicitly.
"""

    final_summary = generate_ai_response(final_prompt, max_tokens=2500)

    paper.summary = final_summary
    db.commit()
    db.refresh(paper)

    return final_summary


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return [w for w in words if len(w) > 1 and w not in STOPWORDS]


def retrieve_chunks(full_text: str, question: str, top_k: int = 4) -> list[dict]:
    pages = extract_pages_from_text(full_text)

    if not pages:
        raise ValueError("Could not identify PDF page markers.")

    # Chunk one page at a time so every chunk has an exact page number
    chunks = []
    for page in pages:
        chunks.extend(build_page_chunks([page], max_chars=2500))

    terms = set(tokenize(question))
    scored = []

    for index, chunk in enumerate(chunks):
        words = tokenize(chunk["text"])
        matched = terms.intersection(words)

        if matched:
            frequency = sum(1 for w in words if w in matched)
            scored.append((len(matched), frequency, index))

    scored.sort(reverse=True)
    selected = [index for _, _, index in scored[:top_k]]

    # No keyword match: fall back to the opening of the paper
    if not selected:
        selected = list(range(min(top_k, len(chunks))))

    return [chunks[i] for i in sorted(selected)]


def answer_research_question(paper, question: str) -> dict:
    question = question.strip()

    if not question:
        raise ValueError("Question cannot be empty.")

    full_text = paper.full_text or ""

    if not full_text.strip():
        raise ValueError("No readable paper text found.")

    chunks = retrieve_chunks(full_text, question)

    context = "\n\n".join(
        f"[PDF Page {chunk['page_start']}]\n{chunk['text']}"
        for chunk in chunks
    )

    source_pages = sorted({chunk["page_start"] for chunk in chunks})

    prompt = f"""You are ResearchPilot, an academic research assistant.

Answer the user's question using ONLY the provided
content from the uploaded research paper.

PAPER TITLE:
{paper.title}

AUTHORS:
{paper.authors or "Not available"}

USER QUESTION:
{question}

RETRIEVED PAPER CONTENT:
{context}

CITATION RULES:
- Cite every factual claim using [PDF Page N].
- Only cite page numbers provided in the retrieved content.
- Put citations immediately after the supported claims.
- Never invent page numbers or evidence.
- If the retrieved content does not contain enough evidence,
  clearly explain that.

ANSWERING RULES:
- Answer the question directly.
- Use clear academic language.
- Explain technical concepts when necessary.
- Do not use outside knowledge as evidence.
- Do not present an inference as something the authors stated.
- Keep the answer concise but informative.
"""

    answer = generate_ai_response(prompt, max_tokens=1500)

    return {"answer": answer, "sources": source_pages}

# Name expected by ai_routes.py
answer_paper_question = answer_research_question


def compare_research_papers(paper1, paper2) -> str:
    """
    Compare two research papers using their saved AI summaries.
    """

    if not paper1.summary or not paper1.summary.strip():
        raise ValueError(
            f"Paper '{paper1.title}' does not have an AI summary. "
            "Generate its summary first."
        )

    if not paper2.summary or not paper2.summary.strip():
        raise ValueError(
            f"Paper '{paper2.title}' does not have an AI summary. "
            "Generate its summary first."
        )

    prompt = f"""You are ResearchPilot, an expert academic research assistant.

Compare the following two research papers based ONLY on their
provided summaries.

PAPER 1:
Title: {paper1.title}
Authors: {paper1.authors or "Not available"}

Summary:
{paper1.summary[:10000]}

PAPER 2:
Title: {paper2.title}
Authors: {paper2.authors or "Not available"}

Summary:
{paper2.summary[:10000]}

Prepare a structured academic comparison using these headings:

## 1. Research Problem
## 2. Research Objectives
## 3. Research Questions
## 4. Methodology and Models
## 5. Dataset and Evaluation Metrics
## 6. Key Findings
## 7. Limitations
## 8. Similarities
## 9. Key Differences
## 10. Potential Research Gaps

Rules:
- Use a comparison table where appropriate.
- Be concise but academically informative.
- Use only information from the provided summaries.
- Do not invent missing information.
- Clearly mark unavailable information as "Not stated".
- Distinguish explicit findings from your own analysis.
- In Potential Research Gaps, identify possible opportunities
  based on differences or limitations in the two papers.
- Do not claim that a research gap is novel or unexplored
  without sufficient evidence.
- Preserve any PDF page citations already present in the summaries.
"""

    comparison = generate_ai_response(
        prompt,
        max_tokens=2200
    )

    return comparison
