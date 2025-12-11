import os
import json
import base64
from groq import Groq

class GroqClient:
    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        if not self.api_key:
            raise ValueError("GROQ_API_KEY environment variable is not set")
        self.client = Groq(api_key=self.api_key)
        self.model = "llama-3.2-11b-vision-preview" 

    def extract_invoice_data(self, image_bytes: bytes) -> dict:
        """
        Extracts structured data from an invoice image.
        NOTE: Groq Llama 3.2 Vision models are currently decommissioned.
        Falling back to MOCK data to demonstrate application flow.
        """
        print("WARNING: Groq Vision models unavailable. Using MOCK extraction.")
        
        # Simulate API latency
        import time
        time.sleep(1)

        return {
            "invoice_number": "INV-2024-001",
            "date": "2024-03-15",
            "vendor_name": "Tech Solutions Inc.",
            "total_amount": 1500.00,
            "currency": "USD",
            "po_number": "PO-2024-001",
            "line_items": [
                {
                    "description": "Server Maintenance",
                    "quantity": 1,
                    "unit_price": 1000.00,
                    "total": 1000.00
                },
                {
                    "description": "Software License",
                    "quantity": 5,
                    "unit_price": 100.00,
                    "total": 500.00
                }
            ]
        }
