import pymupdf

def extract_text_from_pdf(file_path: str) -> str:
    extracted_text = []

    with pymupdf.open(file_path) as pdf:
        for page_number, page in enumerate(pdf, start=1):
            text = page.get_text("text")

            extracted_text.append(
                f"\n--- Page {page_number} ---\n{text}"
            )

    return "\n".join(extracted_text)


def extract_pdf_metadata(file_path: str) -> dict:
    with pymupdf.open(file_path) as pdf:
        metadata = pdf.metadata or {}

        return {
            "title": metadata.get("title"),
            "author": metadata.get("author"),
            "subject": metadata.get("subject"),
            "keywords": metadata.get("keywords"),
            "page_count": len(pdf)
        }



def extract_pages_from_text(full_text: str) -> list[dict]:
    """
    Split extracted PDF text into individual pages
    while preserving their original PDF page numbers.
    """

    import re

    page_pattern = r"--- Page (\d+) ---"

    matches = list(re.finditer(page_pattern, full_text))

    pages = []

    for index, match in enumerate(matches):

        page_number = int(match.group(1))

        start = match.end()

        end = (
            matches[index + 1].start()
            if index + 1 < len(matches)
            else len(full_text)
        )

        page_text = full_text[start:end].strip()

        if page_text:
            pages.append({
                "page_number": page_number,
                "text": page_text
            })

    return pages



def build_page_chunks(pages: list[dict], max_chars: int = 12000) -> list[dict]:
    """
    Group complete PDF pages into chunks without losing
    their original page numbers.
    """

    chunks = []
    current_pages = []
    current_length = 0

    for page in pages:

        page_number = page["page_number"]
        page_text = page["text"]

        page_content = (
            f"\n--- PDF Page {page_number} ---\n"
            f"{page_text}"
        )

        # Start a new chunk if adding this page exceeds the limit
        if current_pages and current_length + len(page_content) > max_chars:

            chunks.append({
                "page_start": current_pages[0]["page_number"],
                "page_end": current_pages[-1]["page_number"],
                "text": "\n".join(
                    item["content"] for item in current_pages
                )
            })

            current_pages = []
            current_length = 0

        current_pages.append({
            "page_number": page_number,
            "content": page_content
        })

        current_length += len(page_content)

    # Save the final chunk
    if current_pages:
        chunks.append({
            "page_start": current_pages[0]["page_number"],
            "page_end": current_pages[-1]["page_number"],
            "text": "\n".join(
                item["content"] for item in current_pages
            )
        })

    return chunks
