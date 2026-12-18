
from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class ResearchPaperCreate(BaseModel):
    title: str
    authors: Optional[str] = None
    abstract: Optional[str] = None
    publication_year: Optional[int] = None
    doi: Optional[str] = None
    source_url: Optional[str] = None
    file_path: Optional[str] = None


class ResearchPaperResponse(ResearchPaperCreate):
    id: int
    created_at: datetime
    full_text: Optional[str] = None
    summary: Optional[str] = None
    class Config:
        from_attributes = True
