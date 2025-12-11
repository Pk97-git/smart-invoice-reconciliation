from typing import Dict, List
from mock_erp import MockERPService

class ReconciliationService:
    def __init__(self):
        self.erp = MockERPService()

    def reconcile(self, invoice_data: Dict) -> Dict:
        po_number = invoice_data.get("po_number")
        if not po_number:
            return {
                "status": "REVIEW_REQUIRED",
                "confidence_score": 0.0,
                "reasons": ["Missing PO Number"]
            }

        po = self.erp.get_po(po_number)
        if not po:
            return {
                "status": "REVIEW_REQUIRED",
                "confidence_score": 10.0,
                "reasons": [f"PO {po_number} not found"]
            }

        grn = self.erp.get_grn(po_number)
        
        # Scoring Logic
        score = 0
        checks = []

        # 1. Vendor Match
        if invoice_data.get("vendor_name", "").lower() in po["vendor_name"].lower():
            score += 30
            checks.append("Vendor Match: OK")
        else:
            checks.append("Vendor Match: FAILED")

        # 2. Total Amount Match (Tolerance 0.01)
        inv_total = invoice_data.get("total_amount", 0)
        po_total = po["total_amount"]
        if abs(inv_total - po_total) < 0.01:
            score += 40
            checks.append("Total Amount Match: OK")
        else:
            checks.append(f"Total Mismatch: Inv {inv_total} vs PO {po_total}")

        # 3. GRN Match
        if grn:
            score += 30
            checks.append("GRN Exists: OK")
        else:
            checks.append("GRN Missing: WARNING")

        return {
            "status": "MATCH" if score >= 90 else "REVIEW_REQUIRED",
            "confidence_score": float(score),
            "reasons": checks,
            "erp_data": {
                "po": po,
                "grn": grn
            }
        }
