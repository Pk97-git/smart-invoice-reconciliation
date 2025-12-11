# ⚙️ S3RA Backend Implementation Plan

## 🎯 Goal

Build a robust, scalable **Python/FastAPI** backend that serves as the intelligence engine for the S3RA system. It will handle:

1. **Ingestion**: Receiving invoice files from the frontend.
2. **Extraction**: Using **Groq API (Llama 3.2 Vision)** for ultra-fast structured data extraction.
3. **Reconciliation**: Matching extracted data against Mock ERP (PO/GRN) records.
4. **Persistence**: Storing results and audit logs in a database.

---

## 🏗️ Tech Stack

- **Framework**: FastAPI (Python 3.10+)
- **LLM Provider**: **Groq Cloud API**
- **Model**: `llama-3.2-11b-vision-preview` (or `90b` variant) for Multimodal Invoice Processing
- **Database**: SQLite (MVP) / PostgreSQL (Production)
- **ORM**: SQLAlchemy or Prisma Client Python
- **Validation**: Pydantic v2
- **Testing**: Pytest

---

## 🧩 Core Services (Microservices Architecture)

### 1. **API Gateway (FastAPI)**

- **Role**: Entry point for the Frontend.
- **Endpoints**:
  - `POST /upload`: Accepts file, saves to temp storage, triggers processing.
  - `GET /status/{id}`: Returns processing status and results.
  - `POST /validate/{id}`: Accepts human corrections and finalizes the record.

### 2. **Extraction Service (Groq Agent)**

- **Role**: The "Vision" of the system.
- **Input**: Base64 encoded PDF/Image.
- **Logic**:
  - Constructs a prompt with the image and a strict JSON schema.
  - Calls **Groq API** (Llama 3.2 Vision).
  - **Why Groq?**: Extremely low latency inference for near real-time extraction.
  - Validates output against `InvoiceSchema` (Pydantic).
  - **Retry Logic**: If JSON is malformed, auto-retry with error feedback.

### 3. **Reconciliation Service (The "Brain")**

- **Role**: The 3-Way Match Logic.
- **Input**: Extracted Invoice Data.
- **Logic**:
  - **Step 1**: Look up PO using `invoice.po_number`.
  - **Step 2**: Look up GRN using `po.id`.
  - **Step 3**: Compare:
    - `Invoice Total` vs `PO Total` (Tolerance: ±0.01)
    - `Line Item Qty` vs `GRN Qty`
  - **Output**: `ConfidenceScore` (0-100) + `MatchStatus` (MATCH / MISMATCH).

### 4. **Mock ERP Service**

- **Role**: Simulates a real ERP system (SAP/Oracle).
- **Implementation**: Simple JSON file-based lookup or a dedicated SQLite table.
- **Data**: Stores "Golden" PO and GRN records for testing.

---

## 💾 Database Schema

```mermaid
erDiagram
    INVOICE ||--o{ LINE_ITEM : contains
    INVOICE {
        string id PK
        string filename
        string status "PROCESSING, REVIEW, APPROVED, REJECTED"
        float confidence_score
        datetime created_at
        json raw_extraction
    }
    LINE_ITEM {
        string id PK
        string invoice_id FK
        string description
        int quantity
        float unit_price
        float total
    }
    AUDIT_LOG {
        string id PK
        string invoice_id FK
        string action "UPLOAD, EXTRACT, EDIT, APPROVE"
        json changes
        datetime timestamp
    }
```

---

## 🔌 API Specification

### **1. Upload Invoice**

- **Endpoint**: `POST /api/v1/invoices/upload`
- **Request**: `multipart/form-data` (file)
- **Response**:

```json
{
  "job_id": "inv_12345",
  "status": "processing",
  "message": "File uploaded successfully"
}
```

### **2. Get Result**

- **Endpoint**: `GET /api/v1/invoices/{job_id}`
- **Response**:

```json
{
  "id": "inv_12345",
  "status": "pending_review",
  "confidence_score": 88.5,
  "extraction": {
    "invoice_number": "INV-001",
    "total": 1500.00,
    "line_items": [...]
  },
  "reconciliation": {
    "po_match": true,
    "grn_match": false,
    "discrepancies": ["Qty mismatch: Expected 10, Got 12"]
  }
}
```

---

## 📅 Implementation Steps

### **Phase 1: Foundation (Day 1)**

- [ ] Set up FastAPI project structure
- [ ] Configure **Groq API Key** (`GROQ_API_KEY`)
- [ ] Create Pydantic Models (`Invoice`, `LineItem`)

### **Phase 2: Extraction Engine (Day 2)**

- [ ] Implement `GroqExtractor` class
- [ ] Create System Prompts for Llama 3.2 Vision
- [ ] Test with sample Arabic/English invoices (verify Llama 3.2 Arabic performance)

### **Phase 3: Reconciliation Logic (Day 3)**

- [ ] Build `MockERP` service (load JSON data)
- [ ] Implement `Reconciler` class (comparison logic)
- [ ] Calculate Confidence Scores

### **Phase 4: API & Integration (Day 4)**

- [ ] Connect API endpoints to services
- [ ] Implement CORS for Frontend integration
- [ ] Add basic logging and error handling
