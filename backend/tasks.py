from celery_app import celery_app
from database import SessionLocal
from models import Invoice, InvoiceStatus
from gemini_client import GeminiClient
from preprocessing import preprocess_image
from ocr_engine import extract_text_tesseract
from validator import Validator
import asyncio
import json
import os

# Initialize Gemini Client globally for the worker
try:
    extractor = GeminiClient()
except Exception as e:
    print(f"Worker Init Error: {e}")
    extractor = None

@celery_app.task(name="tasks.extract_invoice_task")
def extract_invoice_task(invoice_id: int):
    db = SessionLocal()
    try:
        invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
        if not invoice:
            print(f"Invoice {invoice_id} not found")
            return

        # Fix: Use .value for Enum
        invoice.status = InvoiceStatus.PROCESSING.value
        db.commit()

        if not extractor:
            raise Exception("Gemini Client not initialized")

        # 1. Preprocessing (Layer 1)
        processed_path = preprocess_image(invoice.file_path)
        
        # 2. Hybrid AI (Layer 2)
        # Run Tesseract OCR
        ocr_text = extract_text_tesseract(processed_path)
        
        # Run Gemini with Image + OCR Context
        loop = asyncio.get_event_loop()
        if loop.is_closed():
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            
        extracted_data = loop.run_until_complete(
            extractor.extract_invoice_data(processed_path, ocr_text)
        )
        
        # 3. Validation (Layer 3)
        validator = Validator(db)
        validation_results = validator.validate_invoice(extracted_data)
        
        # Update Invoice Record
        invoice.extracted_data = extracted_data
        invoice.confidence_score = validation_results["confidence_score"]
        invoice.validation_flags = validation_results["flags"]
        invoice.processing_metadata = {
            "ocr_text_preview": ocr_text[:200],
            "preprocessed_path": processed_path,
            "validation_summary": validation_results
        }
        
        # Determine status based on validation
        if validation_results["confidence_score"] > 0.95 and not validation_results["flags"]:
            invoice.status = InvoiceStatus.COMPLETED.value  # Auto-Approved
        elif validation_results["confidence_score"] < 0.7:
            invoice.status = InvoiceStatus.FAILED.value
        else:
            invoice.status = InvoiceStatus.COMPLETED.value # Needs Review
            
        db.commit()
        
    except Exception as e:
        print(f"Error processing invoice {invoice_id}: {str(e)}")
        if invoice:
            invoice.status = InvoiceStatus.FAILED.value
            db.commit()
    finally:
        db.close()
