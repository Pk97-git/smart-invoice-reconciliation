import uvicorn
import shutil
import os
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from database import engine, Base, get_db
from models import Invoice, InvoiceStatus
from tasks import extract_invoice_task
from dotenv import load_dotenv

load_dotenv()

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="S3RA Backend", version="2.0.0")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.get("/")
async def root():
    return {"message": "S3RA Backend v2 (Async)", "status": "ok"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

@app.post("/api/upload")
async def upload_invoice(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        # 1. Save file to disk
        file_location = f"{UPLOAD_DIR}/{file.filename}"
        with open(file_location, "wb+") as file_object:
            shutil.copyfileobj(file.file, file_object)
        
        # 2. Create DB Record
        new_invoice = Invoice(
            filename=file.filename,
            file_path=file_location,
            status=InvoiceStatus.UPLOADED
        )
        db.add(new_invoice)
        db.commit()
        db.refresh(new_invoice)
        
        # 3. Trigger Async Task
        extract_invoice_task.delay(new_invoice.id)
        
        return {
            "message": "File uploaded and processing started",
            "invoice_id": new_invoice.id,
            "status": "PROCESSING"
        }

    except Exception as e:
        print(f"Upload Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/invoices/{invoice_id}")
async def get_invoice_status(invoice_id: int, db: Session = Depends(get_db)):
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Generate image URL if file exists
    image_url = None
    if invoice.file_path and os.path.exists(invoice.file_path):
        # Convert file path to URL (e.g., uploads/file.jpg -> http://localhost:8001/uploads/file.jpg)
        filename = os.path.basename(invoice.file_path)
        image_url = f"/uploads/{filename}"
    
    return {
        "id": invoice.id,
        "filename": invoice.filename,
        "status": invoice.status,
        "extraction": invoice.extracted_data,
        "confidence_score": invoice.confidence_score,
        "validation_flags": invoice.validation_flags,
        "processing_metadata": invoice.processing_metadata,
        "imageUrl": image_url
    }

@app.get("/api/invoices")
async def list_invoices(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    invoices = db.query(Invoice).order_by(Invoice.created_at.desc()).offset(skip).limit(limit).all()
    return invoices

@app.get("/api/evaluation/status")
async def get_evaluation_status():
    """Check if evaluation data exists"""
    # ... (existing code)

@app.put("/api/invoices/{invoice_id}/correct")
async def correct_invoice(invoice_id: int, corrected_data: dict, db: Session = Depends(get_db)):
    """
    Stage 4: Human-in-the-Loop Correction
    Updates the invoice with human-verified data and re-runs validation.
    """
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")

    # 1. Update Data
    invoice.corrected_data = corrected_data
    invoice.is_corrected = True
    
    # 2. Re-run Validation on Corrected Data
    from validator import Validator
    validator = Validator(db)
    validation_results = validator.validate_invoice(corrected_data)
    
    invoice.validation_flags = validation_results["flags"]
    
    # Update metadata to reflect new validation status
    if invoice.processing_metadata:
        # Create a copy to ensure SQLAlchemy detects change
        new_metadata = dict(invoice.processing_metadata)
        new_metadata["validation_summary"] = validation_results
        invoice.processing_metadata = new_metadata
    
    # 3. Update Status
    # If human corrected it, we generally trust it, unless validation fails hard (e.g. PO still missing)
    if not validation_results["flags"]:
        invoice.status = InvoiceStatus.APPROVED
    else:
        # Still has issues even after correction?
        invoice.status = InvoiceStatus.REVIEW_REQUIRED
        
    db.commit()
    
    return {
        "message": "Invoice corrected successfully",
        "status": invoice.status,
        "validation_results": validation_results
    }
    report_path = "evaluation_report.json"
    if os.path.exists(report_path):
        with open(report_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
            return {
                "exists": True,
                "timestamp": data.get("timestamp"),
                "total_invoices": data.get("metrics", {}).get("total_invoices", 0)
            }
    return {"exists": False}

@app.get("/api/evaluation/results")
async def get_evaluation_results():
    """Get latest evaluation results"""
    report_path = "evaluation_report.json"
    if not os.path.exists(report_path):
        raise HTTPException(status_code=404, detail="No evaluation results found. Run evaluation first.")
    
    with open(report_path, 'r', encoding='utf-8') as f:
        return json.load(f)

@app.post("/api/evaluation/run")
async def run_evaluation(sample_size: int = 10):
    """Trigger evaluation run"""
    import subprocess
    
    try:
        # Run evaluation in background
        cmd = f"python run_evaluation.py --sample-size {sample_size} --output evaluation_report.json"
        subprocess.Popen(cmd, shell=True, cwd="/app")
        
        return {
            "status": "started",
            "message": f"Evaluation started for {sample_size} samples",
            "sample_size": sample_size
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/invoices/{invoice_id}/evaluate")
async def evaluate_single_invoice(invoice_id: int, db: Session = Depends(get_db)):
    """Evaluate a single invoice against ground truth if available"""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    # Check if ground truth exists for this invoice
    annotation_file = f"data/Invoice/ann/{invoice.filename.replace('.jpg', '.json')}"
    
    if not os.path.exists(annotation_file):
        return {
            "invoice_id": invoice_id,
            "has_ground_truth": False,
            "message": "No ground truth annotation available for this invoice"
        }
    
    try:
        from annotation_parser import load_ground_truth
        from evaluate import InvoiceEvaluator
        
        # Load ground truth
        ground_truth = load_ground_truth(annotation_file)
        
        # Compare with extracted data
        evaluator = InvoiceEvaluator("data/Invoice/img", "data/Invoice/ann")
        comparison = evaluator.compare_fields(invoice.extracted_data or {}, ground_truth)
        
        return {
            "invoice_id": invoice_id,
            "filename": invoice.filename,
            "has_ground_truth": True,
            "extracted": invoice.extracted_data,
            "ground_truth": ground_truth,
            "comparison": comparison,
            "matches": sum(1 for field in comparison.values() if field.get('match', False))
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Evaluation failed: {str(e)}")

# Serve uploaded files as static files (must be last)
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
