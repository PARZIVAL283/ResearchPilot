
from app.pdf_service import extract_pdf_metadata

file_path = "uploads/4c8a27e7-96c5-4e60-8e97-8c24b3d4acb3.pdf"

metadata = extract_pdf_metadata(file_path)

print("PDF Metadata:")
for key, value in metadata.items():
    print(f"{key}: {value}")
