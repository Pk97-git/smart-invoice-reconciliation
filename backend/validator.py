from sqlalchemy.orm import Session
from models import PurchaseOrder, Vendor, Invoice
from thefuzz import fuzz
import logging

logger = logging.getLogger(__name__)

class Validator:
    def __init__(self, db: Session):
        self.db = db

    def validate_invoice(self, invoice_data: dict) -> dict:
        """
        Run all validation checks on the invoice data.
        Returns a dictionary of validation results.
        """
        results = {
            "po_match": False,
            "arithmetic_check": False,
            "vendor_match": False,
            "confidence_score": 0.0,
            "flags": []
        }

        # 1. PO Matching
        po_number = invoice_data.get("po_number")
        total_amount = invoice_data.get("total_amount")
        
        if po_number:
            po = self.db.query(PurchaseOrder).filter(PurchaseOrder.po_number == po_number).first()
            if po:
                # Check amount tolerance (1%)
                if total_amount and abs(po.total_amount - total_amount) < (po.total_amount * 0.01):
                    results["po_match"] = True
                else:
                    results["flags"].append(f"PO found but amount mismatch: Invoice {total_amount} vs PO {po.total_amount}")
            else:
                results["flags"].append(f"PO Number {po_number} not found in database")
        else:
            results["flags"].append("No PO Number extracted")

        # 2. Arithmetic Check
        line_items = invoice_data.get("line_items", [])
        if line_items and total_amount:
            calculated_total = sum(item.get("total_price", 0) or 0 for item in line_items)
            # 5% tolerance for tax/rounding
            if abs(calculated_total - total_amount) < (total_amount * 0.05):
                results["arithmetic_check"] = True
            else:
                results["flags"].append(f"Arithmetic mismatch: Sum of lines {calculated_total} vs Total {total_amount}")

        # 3. Vendor Fuzzy Match
        vendor_name = invoice_data.get("vendor_name")
        if vendor_name:
            # Get all vendors
            vendors = self.db.query(Vendor).all()
            best_match = None
            highest_ratio = 0
            
            for vendor in vendors:
                ratio = fuzz.ratio(vendor_name.lower(), vendor.name.lower())
                if ratio > highest_ratio:
                    highest_ratio = ratio
                    best_match = vendor
            
            if highest_ratio > 80:
                results["vendor_match"] = True
                # Normalize vendor name to master data
                invoice_data["vendor_name"] = best_match.name
            else:
                results["flags"].append(f"Vendor '{vendor_name}' not found in master list (Best match: {highest_ratio}%)")

        # 4. Date Validation (Stage 3)
        date_str = invoice_data.get("date")
        if date_str:
            # Simple check: is it a future date?
            # Assuming date format YYYY-MM-DD from Gemini
            try:
                from datetime import datetime
                inv_date = datetime.strptime(date_str, "%Y-%m-%d")
                if inv_date > datetime.now():
                     results["flags"].append(f"Invoice Date {date_str} is in the future")
            except ValueError:
                # If format is not YYYY-MM-DD, we might skip or flag
                pass

        # Calculate Enterprise Confidence Score
        # Base score from Gemini (assumed passed in invoice_data, else default 0.7)
        base_score = invoice_data.get("confidence_score", 0.7)
        
        # Boost score if validations pass
        if results["po_match"]:
            base_score = 0.98  # High trust if PO matches
        elif results["vendor_match"] and results["arithmetic_check"]:
            base_score = max(base_score, 0.90)
            
        results["confidence_score"] = min(base_score, 1.0)
        
        return results
