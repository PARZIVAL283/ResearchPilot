
import os
import uuid

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import ResearchPaper
from app.pdf_service import (
    extract_text_from_pdf,
    extract_pdf_metadata
)

router = APIRouter(prefix="/upload", tags=["PDF Upload"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/pdf")
async def upload_pdf(
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are allowed")

    file_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{file_id}.pdf")

    try:
        content = await file.read()

        if not content.startswith(b"%PDF-"):
            raise HTTPException(status_code=400, detail="Invalid PDF file")

        with open(file_path, "wb") as pdf_file:
            pdf_file.write(content)

        extracted_text = extract_text_from_pdf(file_path)
        metadata = extract_pdf_metadata(file_path)

        if not extracted_text.strip():
            raise HTTPException(
                status_code=422,
                detail="No readable text found in this PDF"
            )

        # Use PDF metadata when available
        paper_title = (
            metadata.get("title")
            or os.path.splitext(file.filename)[0]
        )

        paper_author = metadata.get("author") or None

        paper = ResearchPaper(
            title=paper_title,
            authors=paper_author,
            file_path=file_path,
            full_text=extracted_text
        )

        db.add(paper)
        db.commit()
        db.refresh(paper)

        return {
    "message": "PDF uploaded and saved successfully",
    "paper_id": paper.id,
    "title": paper.title,
    "authors": paper.authors,
    "page_count": metadata.get("page_count"),
    "filename": file.filename,
    "extracted_text_length": len(extracted_text)
}

    except HTTPException:
        if os.path.exists(file_path):
            os.remove(file_path)
        raise

    except Exception as error:
        db.rollback()

        if os.path.exists(file_path):
            os.remove(file_path)

        raise HTTPException(
            status_code=500,
            detail=f"PDF processing failed: {str(error)}"
        )
