# S3RA - Smart Invoice Reconciliation Application 🧾✨

**S3RA** (Smart Invoice Reconciliation Application) is an enterprise-grade AI-powered platform designed to automate the extraction, validation, and reconciliation of invoices. It leverages **Google Gemini 2.5 Flash** for multimodal understanding and **PostgreSQL/Celery** for robust asynchronous processing.

![S3RA Dashboard](https://via.placeholder.com/800x400?text=S3RA+Dashboard+Preview)
_(Replace with actual screenshot)_

## 🚀 Key Features

- **AI-Powered Extraction**: Uses Google Gemini 2.5 Flash to extract vendor details, dates, line items, and totals from PDF/Image invoices with high accuracy.
- **Automated Reconciliation**: Automatically validates extracted data against internal business rules and mock ERP data (PO Matching).
- **Interactive Dashboard**: A modern Next.js frontend to view, edit, and approve extracted data side-by-side with the original document.
- **Evaluation System**: Built-in ground truth comparison tool to benchmark extraction accuracy (Field-level accuracy, CER, Exact Match Rate).
- **Asynchronous Processing**: Scalable architecture using Celery & Redis to handle high-volume ingestion without blocking the UI.
- **SharePoint Watcher**: Simulates enterprise ingestion by monitoring a folder for new files and automatically processing them.

## 🛠️ Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, Shadcn/UI, Lucide Icons.
- **Backend**: FastAPI (Python), SQLAlchemy, Pydantic.
- **AI/ML**: Google Gemini 1.5/2.5 Flash API.
- **Database**: PostgreSQL (Data), Redis (Task Queue).
- **Infrastructure**: Docker & Docker Compose.
- **Tools**: Celery (Async Workers), Watchdog (File Monitoring).

## 📋 Prerequisites

- **Docker Desktop** installed and running.
- **Google Cloud API Key** with access to Gemini models.

## ⚡ Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/s3ra.git
cd s3ra
```

### 2. Configure Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# backend/.env
DATABASE_URL=postgresql://user:password@db:5432/s3ra
REDIS_URL=redis://redis:6379/0
GOOGLE_API_KEY=your_google_api_key_here
```

### 3. Run with Docker Compose

Build and start all services (Frontend, Backend, DB, Redis, Worker, Watcher):

```bash
docker-compose up --build -d
```

### 4. Access the Application

- **Frontend Dashboard**: [http://localhost:3005](http://localhost:3005)
- **Backend API Docs**: [http://localhost:8001/docs](http://localhost:8001/docs)

## 📖 Usage Guide

### Upload & Process

1. Go to the **Dashboard**.
2. Drag & drop an invoice (PDF/JPG) into the upload zone.
3. Watch the real-time status update from `UPLOADED` → `PROCESSING` → `COMPLETED`.

### Review & Edit

1. Click on a processed invoice to open the **Detail View**.
2. Review extracted fields against the document viewer.
3. Edit any incorrect fields and click **"Approve Match"**.

### Run Evaluation

1. Navigate to the **Evaluation** page.
2. Click **"Run Evaluation"** to compare extraction results against the ground truth dataset (if configured).
3. View detailed metrics like Field Accuracy and Character Error Rate (CER).

## 📂 Project Structure

```
s3ra/
├── backend/                # FastAPI Application
│   ├── app/                # Core logic
│   ├── models.py           # Database Models
│   ├── tasks.py            # Celery Tasks
│   ├── gemini_client.py    # AI Extraction Logic
│   └── ...
├── frontend/               # Next.js Application
│   ├── src/app/            # Pages & Routing
│   ├── src/components/     # React Components
│   └── ...
├── data/                   # Data storage (Invoices, Annotations)
├── docker-compose.yml      # Container Orchestration
└── README.md               # Project Documentation
```

## 📊 Data Source

The dataset used for this project is available on Kaggle.
Please download it and extract it into the `data/` directory.

[Link to Kaggle Dataset](https://www.kaggle.com/datasets/humansintheloop/arabic-documents-ocr-dataset/data) _(Please replace with specific dataset link)_

## 🔮 Roadmap

- [ ] **Authentication**: JWT-based Login/Signup (In Progress).
- [ ] **PO Matching**: Advanced 3-way matching against real ERP data.
- [ ] **Multi-Page Support**: Better handling of multi-page PDF invoices.
- [ ] **User Roles**: Admin vs. Reviewer permissions.

## 📄 License

This project is licensed under the MIT License.
