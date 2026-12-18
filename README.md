# 🚀 ResearchPilot

### `Your AI-Powered Research Companion`

\<p align="center">
&#x20; \<img src="[https://img.shields.io/badge/Powered%20By-Generative%20AI-8A2BE2?style=for-the-badge](https://img.shields.io/badge/Powered%20By-Generative%20AI-8A2BE2?style=for-the-badge)" />
&#x20; \<img src="[https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-61DAFB?style=for-the-badge&logo=react&logoColor=black](https://img.shields.io/badge/Frontend-React%20%2B%20TypeScript-61DAFB?style=for-the-badge\&logo=react\&logoColor=black)" />
&#x20; \<img src="[https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white](https://img.shields.io/badge/Backend-FastAPI-009688?style=for-the-badge\&logo=fastapi\&logoColor=white)" />
&#x20; \<img src="[https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white](https://img.shields.io/badge/Database-PostgreSQL-4169E1?style=for-the-badge\&logo=postgresql\&logoColor=white)" />
\</p>

\<p align="center">
&#x20; \<b>Research smarter. Understand deeper. Discover faster.\</b>
\</p>

---

## 🌌 Overview

**ResearchPilot** is an AI-powered research assistant designed to simplify academic research for students and researchers.

It combines document processing with Generative AI to help users upload, analyze, summarize, explore, and compare academic research papers — all within one workspace.

Whether you're exploring a new research topic, understanding complex methodologies, or identifying differences between multiple studies, ResearchPilot helps make the process smarter and more efficient.

## ✨ Key Features

| Feature                  | Description                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ |
| 📄 PDF Upload            | Upload academic research papers and extract their content.                                                   |
| 🧠 AI Summarization      | Generate structured summaries using Generative AI.                                                           |
| 💬 Intelligent Q&A       | Ask questions about a research paper and receive context-based answers with page references.                 |
| 📊 Paper Comparison      | Compare two papers across research problems, objectives, methodologies, datasets, findings, and limitations. |
| 📚 Research Library      | Organize and manage uploaded research papers.                                                                |
| 📖 Integrated PDF Viewer | Read and navigate academic papers inside the application.                                                    |

## 🛠️ Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Markdown

### Backend

- Python
- FastAPI
- SQLAlchemy
- PyMuPDF

### Database

- PostgreSQL

### AI Integration

- Groq API
- OpenAI GPT-OSS-120B

## 🏗️ System Architecture

```text
              ┌──────────────────────┐
              │      User Interface  │
              │   React + TypeScript │
              └──────────┬───────────┘
                         │
                         ▼
              ┌──────────────────────┐
              │      FastAPI         │
              │      Backend         │
              └──────────┬───────────┘
                         │
          ┌──────────────┼──────────────┐
          ▼              ▼              ▼
    ┌───────────┐  ┌────────────┐  ┌────────────┐
    │ PDF       │  │ AI Service │  │ PostgreSQL │
    │ Processing│  │ Groq API   │  │ Database   │
    └───────────┘  └────────────┘  └────────────┘
```

## ⚙️ Getting Started

Follow these steps to run ResearchPilot locally.

### Prerequisites

- Python 3.11+
- Node.js 22+
- PostgreSQL
- Groq API Key

### 1. Clone the Repository

```bash
git clone https://github.com/PARZIVAL283/ResearchPilot.git
cd ResearchPilot
```

### 2. Backend Setup

```bash
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r backend/requirements.txt
```

> Make sure `backend/requirements.txt` is present in the repository. If your dependencies are recorded elsewhere, update this command accordingly.

Create `backend/.env`:

```env
DATABASE_URL=postgresql://your_user:your_password@localhost:5432/researchpilot_db
GROQ_API_KEY=your_groq_api_key
```

Create the PostgreSQL database and configure your credentials.

Start the backend:

```bash
cd backend
uvicorn app.main:app --reload
```

Backend API: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## 📂 Project Structure

```text
ResearchPilot/
│
├── backend/
│   ├── app/
│   │   ├── ai_routes.py
│   │   ├── ai_service.py
│   │   ├── database.py
│   │   ├── main.py
│   │   ├── models.py
│   │   ├── pdf_service.py
│   │   ├── routes.py
│   │   ├── schemas.py
│   │   └── upload_routes.py
│   │
│   └── uploads/
│
├── frontend/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── services/
│       ├── App.tsx
│       └── main.tsx
│
└── .gitignore
```

## 🎯 Project Vision

ResearchPilot aims to reduce the complexity of academic literature analysis by bringing essential research tools into a single AI-powered environment.

Our vision is to help students and researchers spend less time navigating documents and more time discovering meaningful insights.

## 🚧 Future Improvements

- Semantic search across research papers
- Research paper discovery and external academic database integration
- Citation and reference extraction
- Exportable research reports
- Multilingual AI assistance
- Advanced research gap detection

## 👨‍💻 Developer

**Parzival**

- GitHub: [@PARZIVAL283](https://github.com/PARZIVAL283)
- Project: [ResearchPilot](https://github.com/PARZIVAL283/ResearchPilot)

---

\<p align="center">   \<b>Built with ❤️ and Generative AI\</b>   \<br/>   \<i>Research smarter. Let ResearchPilot lead the way.\</i> \</p>
