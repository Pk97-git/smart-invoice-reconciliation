import os
import google.generativeai as genai
import json
from PIL import Image
import io

class GeminiClient:
    def __init__(self):
        self.api_key = os.getenv("GOOGLE_API_KEY")
        if not self.api_key:
            raise ValueError("GOOGLE_API_KEY environment variable is not set")
        genai.configure(api_key=self.api_key)
        self.model = genai.GenerativeModel('models/gemini-2.5-flash')

    async def extract_invoice_data(self, image_path: str, ocr_text: str = "") -> dict:
        """
        Extracts structured data from an invoice image using Gemini 2.5 Flash with Hybrid Context.
        """
        try:
            # Open image
            image = Image.open(image_path)

            prompt = """
            You are an expert invoice data extraction agent. 
            I will provide an invoice image AND the raw OCR text extracted from it.
            
            Your goal is to extract structured JSON data with 100% accuracy.
            Use the OCR text to verify spelling of names and numbers, but rely on the image for layout and structure.
            
            OCR Context:
            """ + ocr_text + """
            
            Extract the following fields and return ONLY a valid JSON object:
            
            IMPORTANT: 
            1. Look carefully for the Purchase Order Number. It might be labeled as "P.O. #", "PO No.", "Order Number", "Reference", "Your Ref", "Customer Ref", or just a number near the top.
            2. If you find multiple numbers that could be the PO, list them in "candidate_po_numbers".
            3. If the PO number is combined with other text (e.g. "PO: 12345"), extract only the number/code.

            {
                "invoice_number": "string",
                "date": "YYYY-MM-DD",
                "vendor_name": "string",
                "total_amount": number,
                "currency": "string (e.g. USD, EUR, GBP)",
                "po_number": "string (The most likely PO Number)",
                "candidate_po_numbers": ["string"],
                "line_items": [
                    {
                        "description": "string",
                        "quantity": number,
                        "unit_price": number,
                        "total": number
                    }
                ]
            }
            If a field is missing, use null. Do not include any markdown formatting or explanations.
            """

            response = self.model.generate_content([prompt, image])
            
            # Clean response text (remove markdown code blocks if present)
            text = response.text.replace('```json', '').replace('```', '').strip()
            
            return json.loads(text)

        except Exception as e:
            print(f"Error extracting data with Gemini: {e}")
            raise e
