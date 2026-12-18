from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ResearchPaper

from app.ai_service import (
    summarize_research_paper,
    answer_paper_question,
    compare_research_papers,
)

router = APIRouter(prefix="/ai", tags=["AI Features"])


# Request format for paper questions
class PaperQuestionRequest(BaseModel):
    question: str = Field(
        min_length=3,
        max_length=1000
    )


# Request format for comparing two papers
class PaperComparisonRequest(BaseModel):
    paper_id_1: int = Field(gt=0)
    paper_id_2: int = Field(gt=0)


@router.post("/summarize/{paper_id}")
def summarize_paper(
    paper_id: int,
    db: Session = Depends(get_db)
):
    paper = (
        db.query(ResearchPaper)
        .filter(ResearchPaper.id == paper_id)
        .first()
    )

    if not paper:
        raise HTTPException(
            status_code=404,
            detail="Research paper not found"
        )

    if not paper.full_text:
        raise HTTPException(
            status_code=400,
            detail="No extracted text available for this paper"
        )

    try:
        summary = summarize_research_paper(
            paper=paper,
            db=db
        )

        return {
            "message": "Paper summarized successfully",
            "paper_id": paper.id,
            "title": paper.title,
            "summary": summary
        }

    except Exception as error:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail=f"AI summarization failed: {str(error)}"
        )


# Ask questions about a research paper
@router.post("/ask/{paper_id}")
def ask_paper_question(
    paper_id: int,
    request: PaperQuestionRequest,
    db: Session = Depends(get_db)
):
    paper = (
        db.query(ResearchPaper)
        .filter(ResearchPaper.id == paper_id)
        .first()
    )

    if not paper:
        raise HTTPException(
            status_code=404,
            detail="Research paper not found"
        )

    if not paper.full_text:
        raise HTTPException(
            status_code=400,
            detail="No extracted text available for this paper"
        )

    try:
        result = answer_paper_question(
            paper=paper,
            question=request.question.strip()
        )

        return {
            "paper_id": paper.id,
            "title": paper.title,
            "question": request.question,
            "answer": result["answer"],
            "sources": result["sources"]
        }

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Question answering failed: {str(error)}"
        )


# Compare two research papers
@router.post("/compare")
def compare_papers(
    request: PaperComparisonRequest,
    db: Session = Depends(get_db)
):
    if request.paper_id_1 == request.paper_id_2:
        raise HTTPException(
            status_code=400,
            detail="Please select two different research papers."
        )

    paper1 = (
        db.query(ResearchPaper)
        .filter(ResearchPaper.id == request.paper_id_1)
        .first()
    )

    paper2 = (
        db.query(ResearchPaper)
        .filter(ResearchPaper.id == request.paper_id_2)
        .first()
    )

    if not paper1 or not paper2:
        raise HTTPException(
            status_code=404,
            detail="One or both research papers were not found."
        )

    try:
        comparison = compare_research_papers(
            paper1=paper1,
            paper2=paper2
        )

        return {
            "paper_1": {
                "id": paper1.id,
                "title": paper1.title
            },
            "paper_2": {
                "id": paper2.id,
                "title": paper2.title
            },
            "comparison": comparison
        }

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Paper comparison failed: {str(error)}"
        )