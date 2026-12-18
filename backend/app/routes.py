
import os

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ResearchPaper
from app.schemas import ResearchPaperCreate, ResearchPaperResponse

router = APIRouter(prefix="/papers", tags=["Research Papers"])

# Absolute path to the backend directory
BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


@router.post("/", response_model=ResearchPaperResponse)
def create_paper(
    paper: ResearchPaperCreate,
    db: Session = Depends(get_db)
):
    new_paper = ResearchPaper(**paper.model_dump())

    db.add(new_paper)
    db.commit()
    db.refresh(new_paper)

    return new_paper


@router.get("/", response_model=list[ResearchPaperResponse])
def get_all_papers(db: Session = Depends(get_db)):
    return db.query(ResearchPaper).order_by(
        ResearchPaper.created_at.desc()
    ).all()


@router.get("/{paper_id}", response_model=ResearchPaperResponse)
def get_paper(paper_id: int, db: Session = Depends(get_db)):
    paper = db.query(ResearchPaper).filter(
        ResearchPaper.id == paper_id
    ).first()

    if not paper:
        raise HTTPException(status_code=404, detail="Paper not found")

    return paper


# NEW: Serve the original PDF
@router.get("/{paper_id}/pdf", response_class=FileResponse)
def get_paper_pdf(
    paper_id: int,
    db: Session = Depends(get_db)
):
    paper = db.query(ResearchPaper).filter(
        ResearchPaper.id == paper_id
    ).first()

    if not paper:
        raise HTTPException(
            status_code=404,
            detail="Paper not found"
        )

    if not paper.file_path:
        raise HTTPException(
            status_code=404,
            detail="PDF file path not found"
        )

    # Resolve the stored path relative to the backend directory
    file_path = os.path.abspath(
        os.path.join(BACKEND_DIR, paper.file_path)
    )

    # Prevent paths from escaping the backend directory
    try:
        if os.path.commonpath([BACKEND_DIR, file_path]) != BACKEND_DIR:
            raise HTTPException(
                status_code=403,
                detail="Invalid PDF file path"
            )
    except ValueError:
        raise HTTPException(
            status_code=403,
            detail="Invalid PDF file path"
        )

    if not os.path.isfile(file_path):
        raise HTTPException(
            status_code=404,
            detail="Original PDF file not found"
        )

    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        filename=os.path.basename(file_path)
    )


@router.delete("/{paper_id}")
def delete_paper(paper_id: int, db: Session = Depends(get_db)):
    paper = db.query(ResearchPaper).filter(
        ResearchPaper.id == paper_id
    ).first()

    if not paper:
        raise HTTPException(
            status_code=404,
            detail="Paper not found"
        )

    # Delete the uploaded PDF if it exists
    if paper.file_path:
        file_path = os.path.abspath(
            os.path.join(BACKEND_DIR, paper.file_path)
        )

        # Ensure the file is inside the backend directory
        try:
            is_safe_path = (
                os.path.commonpath([BACKEND_DIR, file_path])
                == BACKEND_DIR
            )
        except ValueError:
            is_safe_path = False

        if is_safe_path and os.path.isfile(file_path):
            os.remove(file_path)

    # Delete the database record
    db.delete(paper)
    db.commit()

    return {"message": "Paper and associated PDF deleted successfully"}