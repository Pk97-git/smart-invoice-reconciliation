## ⚙️ Technical Design Document (TDD) for Smart 3-Way Reconciliation Agent (S3RA)

This document outlines the technical architecture, component specifications, data contracts, and development strategy for the S3RA MVP, built on the principles of serverless scalability and low operational cost using **Vercel, Render, and LLM APIs (Gemini 1.5 Flash)**.

---

### 1. Architecture Overview: The Serverless Agent Pipeline

The S3RA is designed as an **Asynchronous, Event-Driven Agent Pipeline**. The architecture is decoupled into distinct services hosted on their most appropriate platform (Vercel for burst scaling/web, Render for persistence/cron), communicating via secure HTTP requests.

| Layer                 | Component Name                     | Hosting Platform                     | Core Function                                                                              |
| :-------------------- | :--------------------------------- | :----------------------------------- | :----------------------------------------------------------------------------------------- |
| **I. Ingestion**      | **SharePoint Poller** (Cron Job)   | **Render Background Worker**         | Periodically checks SharePoint, downloads files, and triggers the Orchestrator.            |
| **II. Orchestration** | **`process_invoice` API Endpoint** | **Vercel Serverless Function**       | Manages the full pipeline: calling LLM, running reconciliation logic, and updating status. |
| **III. Intelligence** | **Multimodal LLM Agent**           | **Gemini 1.5 Flash API**             | Performs robust data extraction from variable PDF/Image inputs (F-2.0).                    |
| **IV. Data**          | **Status & Audit Log DB**          | **Render Key Value (KV) / Postgres** | Stores match status, confidence scores, and audit history.                                 |
| **V. Interface**      | **HIL Dashboard**                  | **Vercel Frontend (Next.js)**        | The web application for human reviewers to manage exceptions.                              |

---

### 2. Component Specifications & Technology Stack

#### **2.1. Ingestion Layer (Render Cron Job)**

- **Technology:** Python/Node.js application deployed as a **Render Background Worker** (or Cron Job for scheduled polling).
- **Trigger Mechanism:** **API Polling**. The service will make a scheduled call (e.g., every 5 minutes) to the Microsoft Graph API (SharePoint endpoint: `GET /sites/{site-id}/lists/{list-id}/items`) to look for new documents.
- **Task:**
  1.  Authenticate securely with SharePoint (via OAuth/Service Principal).
  2.  Identify new files.
  3.  Download the file content and encode it as a Base64 string.
  4.  POST the Base64 payload, along with file metadata (SharePoint ID, filename), to the **Vercel Orchestration Endpoint**.

#### **2.2. Orchestration Layer (Vercel Serverless Function)**

- **Technology:** Vercel Serverless Function (using Next.js API Routes or pure Node/Python runtime) combined with the **Vercel AI SDK**.
- **Role:** The central traffic controller. This is where the core business logic resides.
- **Dependencies:** Will integrate external libraries like **LlamaIndex** or **LangChain** to manage prompt engineering, tool use, and structured output parsing.

#### **2.3. Extraction Agent (LLM Integration)**

- **Model:** **Gemini 1.5 Flash** (or a comparable multimodal LLM optimized for speed).
- **Function:** Accepts the Base64 invoice image. The primary task is to read the image/PDF and convert it into a **predictable JSON object**.
- **Key Technical Requirement:** **Strict JSON Schema Enforcement**. The API call _must_ include a detailed JSON schema defining the required output fields (Invoice Number, Line Items array, Totals, etc.). This minimizes LLM hallucination and ensures clean input for the reconciliation code.

#### **2.4. Data Persistence (Render)**

- **Service:** **Render Key Value (KV)** (for high-speed status updates) or **Render Postgres** (for audit log durability).
- **Data Stored:**
  - `Invoice_ID` (Primary Key, unique identifier from SharePoint).
  - `Extraction_JSON` (Full structured output from the LLM).
  - `PO_ID` and `GRN_ID` (Looked-up data from mock ERP).
  - `Confidence_Score` (F-2.4).
  - `Match_Status` (`MATCH (STP)`, `PENDING_REVIEW (HIL)`, `REJECT (Audited)`).
- **Security Note:** Full invoice file content will **NOT** be stored in the Render database due to free-tier constraints and data residency requirements.

---

### 3. Detailed Data Flow & Processing Steps

The **Vercel Orchestration Function** executes the following sequence:

| Step                        | Component                                      | Input                                                              | Output                                       | Logic/Action                                                                                           |
| :-------------------------- | :--------------------------------------------- | :----------------------------------------------------------------- | :------------------------------------------- | :----------------------------------------------------------------------------------------------------- |
| **1. Trigger & Receive**    | Render Cron Job $\rightarrow$ Vercel Function  | Base64 Invoice + SharePoint Metadata.                              | N/A                                          | Receives payload; sets initial status to `PROCESSING`.                                                 |
| **2. PO/GRN Lookup**        | Vercel Function                                | Extracted Invoice Number (via a quick LLM call or a simple regex). | PO/GRN Mock JSON Data.                       | Calls the simulated ERP service (local mock/DB) to fetch the comparison documents.                     |
| **3. Data Extraction**      | Vercel Function $\rightarrow$ Gemini 1.5 Flash | Base64 Invoice + **JSON Schema**.                                  | Structured `InvoiceData` JSON.               | LLM extracts all required fields, including line item tables.                                          |
| **4. Reconciliation Logic** | Vercel Function                                | `InvoiceData` vs. `PO/GRN Data`.                                   | `Confidence_Score` (0-100) + `Match_Status`. | Deterministic code (Python/Node.js) performs comparison on totals and quantities.                      |
| **5. HIL Routing**          | Vercel Function $\rightarrow$ Render DB        | Status and Audit data.                                             | N/A                                          | If Score $\ge 95$: Set status to `MATCH (STP)`. If Score $< 95$: Set status to `PENDING_REVIEW (HIL)`. |

---

### 4. Technical Requirements (Non-Functional)

| Requirement ID                   | Technical Specification                                                                                                                               | Rationale & Constraint                                                          |
| :------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| **T-1.1: Latency (P90)**         | P90 processing time (Ingestion to Status Update) must be $\le 120$ seconds.                                                                           | Ensures the system is fast enough to deliver real-time value to AP staff.       |
| **T-1.2: Orchestration Timeout** | Vercel Function timeout must be set to $\ge 60$ seconds.                                                                                              | Accounts for potential network latency and LLM response time during extraction. |
| **T-2.1: Data Contract**         | LLM output must strictly adhere to a **TypeScript/Pydantic schema** (e.g., `InvoiceSchema`).                                                          | Enforces data quality and enables the deterministic reconciliation logic.       |
| **T-2.2: Free Tier Limits**      | Monitor and manage monthly **Vercel Function duration/requests** and **Render build minutes/data usage** to stay within free tiers for the MVP phase. | Essential for cost control during the initial POC phase.                        |
| **T-2.3: Security (Base64)**     | Base64 strings of the invoice must be securely handled, decrypted/processed in memory, and not written to disk or logs.                               | Adherence to data security policy (T-2.2 in PRD).                               |

---

### 5. Development Strategy & MLOps

#### **5.1. Code Base Acceleration**

We will not build the LLM orchestration from scratch. To accelerate development and ensure production readiness, we will leverage battle-tested open-source frameworks:

| Repository/Library       | Purpose in S3RA                                                                                                                                                                               |
| :----------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **LlamaIndex/LangChain** | Used as the foundation for the Agent Orchestration layer (Vercel Function). Provides structured approaches to parsing LLM output, defining tools, and managing the sequential pipeline steps. |
| **AI SDK (Vercel)**      | Will be used for direct integration with Vercel's platform features and for streamlined LLM API calls with structured output formats.                                                         |

#### **5.2. Testing and Validation**

A robust testing environment is mandatory to guarantee the target $\ge 98\%$ accuracy.

- **Test Set Generation:** The initial model's performance will be benchmarked against the **Kaggle: Invoice NER Dataset**. A subset of this data will be adapted and augmented with our internal, complex **Arabic invoice examples** to create a tailored MVP test set.
- **Validation:** Automated tests will run after every code change (CI/CD) to confirm that the `Confidence_Score` and `Match_Status` produced by the agent on the test set meet the accuracy threshold.

#### **5.3. MLOps (Human-in-the-Loop Loop)**

The HIL dashboard (B-3.4) is the key to long-term model improvement:

1.  **Correction Capture:** When a human reviewer corrects a field extracted by the LLM, the original LLM output, the original invoice image, and the **corrected human data (Ground Truth)** are all logged in the Audit DB.
2.  **Model Refinement:** Periodically, this human-corrected data set will be used to **refine the LLM System Prompts and JSON Schema** to reduce error types and increase the STP rate in future deployments.
