from sqlalchemy import Column, Integer, String, Text, DateTime
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.sql import func

from app.database import Base


class ResearchPaper(Base):
    __tablename__ = "research_papers"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(500), nullable=False)

    authors = Column(Text, nullable=True)

    abstract = Column(Text, nullable=True)

    publication_year = Column(Integer, nullable=True)

    doi = Column(String(255), nullable=True)

    source_url = Column(Text, nullable=True)

    file_path = Column(Text, nullable=True)
    
    full_text = Column(Text, nullable=True)

    summary = Column(Text, nullable=True)
    
    section_summaries = Column(JSONB, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
