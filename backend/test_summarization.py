from app.database import SessionLocal
from app.models import ResearchPaper
from app.ai_service import summarize_research_paper

db = SessionLocal()

try:
    paper = db.query(ResearchPaper).filter(
        ResearchPaper.id == 7
    ).first()

    if not paper:
        print("Paper ID 7 not found.")
    else:
        print(f"Testing paper: {paper.title}")

        summary = summarize_research_paper(
            paper=paper,
            db=db
        )

        print("\n===== FINAL SUMMARY =====\n")
        print(summary)

finally:
    db.close()