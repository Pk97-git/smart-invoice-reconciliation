# 🎨 S3RA Frontend Implementation Plan

## 🎯 Goal

Build a modern, responsive **Next.js** web application that allows users to:

1. **Upload** invoice files (PDF/Image)
2. **Visualize** the extraction and reconciliation process
3. **Validate** results with a side-by-side view (Original vs. Extracted)
4. **View** the final confidence score and match status

---

## 🏗️ Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Styling**: Tailwind CSS + Shadcn/UI (for premium components)
- **State Management**: React Hooks + Zustand (for global upload state)
- **Icons**: Lucide React
- **HTTP Client**: Axios or Fetch API
- **PDF Viewer**: `react-pdf` or native iframe

---

## 🧩 Core Features & Pages

### 1. **Home / Upload Page** (`/`)

- **Hero Section**: Clean, professional interface
- **Drag & Drop Zone**: Large, intuitive area for file upload
- **Processing Indicator**: Real-time progress bar (Uploading → Extracting → Reconciling)

### 2. **Dashboard / Results Page** (`/dashboard/[id]`)

- **Split View Layout**:
  - **Left Panel**: PDF/Image Viewer (Original Document)
  - **Right Panel**: Extracted Data Form (Editable)
- **Confidence Score Badge**:
  - 🟢 **High (≥95%)**: Green badge, "Auto-Match"
  - 🔴 **Low (<95%)**: Red/Orange badge, "Needs Review"
- **Action Buttons**: "Approve Match" / "Reject" / "Edit"

---

## 📱 Component Architecture

```mermaid
graph TD
    A[Layout] --> B[Navbar]
    A --> C[Page Content]
    C --> D[UploadZone]
    C --> E[ProcessingStatus]
    C --> F[ResultSplitView]
    F --> G[DocumentViewer]
    F --> H[ExtractionForm]
    H --> I[ConfidenceBadge]
    H --> J[ActionButtons]
```

### **Key Components**

#### **1. `UploadZone.tsx`**

- Handles file selection and drag-and-drop
- Validates file type (PDF, PNG, JPG) and size
- Triggers the backend API call

#### **2. `DocumentViewer.tsx`**

- Renders the uploaded file
- Supports zoom and pan controls
- Highlights extracted regions (future enhancement)

#### **3. `ExtractionForm.tsx`**

- Displays extracted fields (Invoice #, Date, Total, Line Items)
- Highlights low-confidence fields
- Allows manual editing for HIL (Human-in-the-Loop) correction

#### **4. `ScoreCard.tsx`**

- Visualizes the overall Confidence Score (0-100%)
- Shows breakdown of matching criteria (PO Match, GRN Match)

---

## 🛣️ Routing Structure

| Route              | Description                               |
| ------------------ | ----------------------------------------- |
| `/`                | Landing page + Upload functionality       |
| `/processing/[id]` | Loading state while backend processes     |
| `/review/[id]`     | Main validation interface (HIL Dashboard) |
| `/history`         | List of previously processed invoices     |

---

## 🔌 API Integration Strategy

### **1. Upload Endpoint**

- **POST** `/api/upload`
- **Body**: `FormData` (file)
- **Response**: `{ id: "123", status: "processing" }`

### **2. Polling / Status Endpoint**

- **GET** `/api/status/{id}`
- **Response**: `{ status: "completed", score: 98, data: {...} }`

### **3. Validation Endpoint**

- **POST** `/api/validate/{id}`
- **Body**: `{ approved: true, corrections: {...} }`

---

## 🎨 Design System (Premium Aesthetics)

- **Color Palette**:
  - Primary: Deep Indigo (`#4F46E5`)
  - Success: Emerald Green (`#10B981`)
  - Warning: Amber (`#F59E0B`)
  - Background: Slate/Gray (`#F8FAFC`)
- **Typography**: Inter (Clean, modern sans-serif)
- **Effects**: Glassmorphism cards, smooth transitions, subtle shadows

---

## 📅 Implementation Steps

### **Phase 1: Setup & Basic UI (Day 1)**

- [ ] Initialize Next.js project
- [ ] Install Tailwind & Shadcn/UI
- [ ] Create Layout and Navbar

### **Phase 2: Upload Workflow (Day 2)**

- [ ] Build `UploadZone` component
- [ ] Implement file handling logic
- [ ] Create mock API for testing upload

### **Phase 3: Results Interface (Day 3)**

- [ ] Build `DocumentViewer` (PDF/Image support)
- [ ] Build `ExtractionForm` with read-only mode
- [ ] Implement Split View layout

### **Phase 4: Integration & Polish (Day 4)**

- [ ] Connect to real Backend API
- [ ] Add loading skeletons and animations
- [ ] Implement "Approve/Reject" logic
