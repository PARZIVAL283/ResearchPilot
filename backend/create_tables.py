
from app.database import engine, Base
from app.models import ResearchPaper

Base.metadata.create_all(bind=engine)

print("ResearchPilot database tables created successfully!")
