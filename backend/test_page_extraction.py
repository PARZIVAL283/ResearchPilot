
from app.database import SessionLocal
from app.models import ResearchPaper
from app.pdf_service import extract_pages_from_text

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

        print("Paper:", paper.title)
        print("Total extracted pages:", len(pages))

        for page in pages[:3]:
            print("\nPage:", page["page_number"])
            print("Characters:", len(page["text"]))
            print("Preview:", page["text"][:150])

finally:
    db.close()
