from typing import Optional, Dict

class MockERPService:
    def __init__(self):
        # Mock Data Store
        self.purchase_orders = {
            "PO-2024-001": {
                "id": "PO-2024-001",
                "vendor_name": "Tech Solutions Inc.",
                "total_amount": 1500.00,
                "currency": "USD",
                "status": "APPROVED"
            },
            "PO-2024-002": {
                "id": "PO-2024-002",
                "vendor_name": "Office Supplies Co.",
                "total_amount": 250.50,
                "currency": "USD",
                "status": "APPROVED"
            }
        }

        self.goods_receipts = {
            "PO-2024-001": {
                "grn_id": "GRN-001",
                "po_id": "PO-2024-001",
                "items_received": [
                    {"description": "Server Maintenance", "quantity": 1},
                    {"description": "Software License", "quantity": 5}
                ],
                "status": "RECEIVED"
            }
        }

    def get_po(self, po_number: str) -> Optional[Dict]:
        return self.purchase_orders.get(po_number)

    def get_grn(self, po_number: str) -> Optional[Dict]:
        return self.goods_receipts.get(po_number)
