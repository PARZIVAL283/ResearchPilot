
from app.database import SessionLocal
from app.models import ResearchPaper
from app.pdf_service import (
    extract_pages_from_text,
    build_page_chunks
)

db = SessionLocal()

try:
    paper = (
        db.query(ResearchPaper)
        .filter(ResearchPaper.id == 7)
        .first()
    )

    if not paper:
        print("Paper not found.")
    else:
        pages = extract_pages_from_text(paper.full_text)

        chunks = build_page_chunks(
            pages,
            max_chars=12000
        )

        print("Total PDF pages:", len(pages))
        print("Total AI chunks:", len(chunks))

        for index, chunk in enumerate(chunks, start=1):
            print(
                f"\nChunk {index}: "
                f"Pages {chunk['page_start']}-"
                f"{chunk['page_end']}"
            )

            print("Characters:", len(chunk["text"]))
            print("Preview:", chunk["text"][:150])

finally:
    db.close()
