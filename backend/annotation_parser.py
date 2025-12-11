"""
Annotation Parser for Invoice Ground Truth Data
Converts annotation JSON files to structured invoice data
"""
import json
import re
from typing import Dict, List, Optional
from pathlib import Path


class AnnotationParser:
    """Parse invoice annotation JSON files to extract ground truth data"""
    
    def __init__(self, annotation_path: str):
        self.annotation_path = Path(annotation_path)
        with open(self.annotation_path, 'r', encoding='utf-8') as f:
            self.data = json.load(f)
    
    def get_transcriptions(self) -> Dict[str, List[str]]:
        """Extract all transcriptions grouped by class title"""
        transcriptions = {}
        
        for obj in self.data.get('objects', []):
            class_title = obj.get('classTitle', 'Unknown')
            
            # Extract transcription from tags
            for tag in obj.get('tags', []):
                if tag.get('name') == 'Transcription':
                    value = tag.get('value', '').strip()
                    if value:
                        if class_title not in transcriptions:
                            transcriptions[class_title] = []
                        transcriptions[class_title].append(value)
        
        return transcriptions
    
    def extract_vendor_name(self) -> Optional[str]:
        """Extract vendor name from annotations"""
        transcriptions = self.get_transcriptions()
        
        # Try to find vendor in Title first
        for class_title in ['Title', 'Vendor', 'Company']:
            if class_title in transcriptions and transcriptions[class_title]:
                return transcriptions[class_title][0]
        
        # If not found in Title, look for company-like text in Body text
        # Common patterns: company names often appear first or contain certain keywords
        if 'Body text' in transcriptions and transcriptions['Body text']:
            for text in transcriptions['Body text'][:3]:  # Check first 3 body texts
                # Skip if it looks like a number or date
                if re.match(r'^[\d\s\-\/\.]+$', text):
                    continue
                # Skip if too short
                if len(text.strip()) < 3:
                    continue
                # If it contains company-related keywords or is the first substantial text
                company_keywords = ['شركة', 'مؤسسة', 'للكهرباء', 'electricity', 'company', 'corp', 'inc', 'ltd']
                text_lower = text.lower()
                if any(keyword in text_lower for keyword in company_keywords):
                    return text
                # Return first substantial text as vendor (often company name is first)
                if len(transcriptions['Body text']) > 0:
                    return transcriptions['Body text'][0]
        
        return None
    
    def extract_total_amount(self) -> Optional[float]:
        """Extract total amount from annotations"""
        transcriptions = self.get_transcriptions()
        
        # Search all text for amount patterns
        all_text = []
        for texts in transcriptions.values():
            all_text.extend(texts)
        
        # Look for common amount patterns
        amount_patterns = [
            r'(?:total|المجموع|الإجمالي|المبلغ|الكلي)[\s:]*([0-9,]+\.?\d*)',  # Total: 123.45
            r'([0-9,]+\.?\d*)\s*(?:ريال|SR|SAR|USD|$)',  # 123.45 SAR
            r'(?:amount|قيمة)[\s:]*([0-9,]+\.?\d*)',  # Amount: 123.45
        ]
        
        amounts_found = []
        
        for text in all_text:
            for pattern in amount_patterns:
                matches = re.findall(pattern, text, re.IGNORECASE)
                for match in matches:
                    try:
                        amount_str = match.replace(',', '').strip()
                        amount = float(amount_str)
                        if amount > 0:  # Valid positive amount
                            amounts_found.append(amount)
                    except ValueError:
                        continue
        
        # Also look for standalone numbers that might be amounts
        for text in all_text:
            # Match numbers with optional decimals and commas
            number_matches = re.findall(r'\b([0-9]{1,3}(?:,?[0-9]{3})*(?:\.[0-9]{1,2})?)\b', text)
            for match in number_matches:
                try:
                    amount_str = match.replace(',', '')
                    amount = float(amount_str)
                    # Only consider amounts in reasonable range (10 to 1,000,000)
                    if 10 <= amount <= 1000000:
                        amounts_found.append(amount)
                except ValueError:
                    continue
        
        # Return the largest amount found (likely to be the total)
        if amounts_found:
            return max(amounts_found)
        
        return None
    
    def extract_invoice_date(self) -> Optional[str]:
        """Extract invoice date from annotations"""
        transcriptions = self.get_transcriptions()
        
        all_text = []
        for texts in transcriptions.values():
            all_text.extend(texts)
        
        # Date patterns (various formats)
        date_patterns = [
            r'(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})',
            r'(\d{4}[-/]\d{1,2}[-/]\d{1,2})',
            r'(\d{1,2}\s+\w+\s+\d{4})'
        ]
        
        for text in all_text:
            for pattern in date_patterns:
                match = re.search(pattern, text)
                if match:
                    return match.group(1)
        
        return None
    
    def extract_po_number(self) -> Optional[str]:
        """Extract PO number from annotations"""
        transcriptions = self.get_transcriptions()
        
        all_text = []
        for texts in transcriptions.values():
            all_text.extend(texts)
        
        # PO number patterns
        po_patterns = [
            r'(?:PO|P\.O\.|Purchase Order|أمر شراء|رقم الطلب)[\s#:]*([A-Z0-9\-]+)',
            r'(?:Order|طلب)[\s#:]*([A-Z0-9\-]+)',
            r'\b([A-Z]{2,}\d{4,})\b',  # Generic code pattern (e.g., PO1234)
            r'\b(\d{5,})\b',  # 5+ digit numbers might be PO numbers
        ]
        
        for text in all_text:
            for pattern in po_patterns:
                match = re.search(pattern, text, re.IGNORECASE)
                if match:
                    po = match.group(1).strip()
                    # Validate it's not just a phone number or amount
                    if len(po) >= 4 and not po.replace('-', '').isdigit() or len(po) <= 10:
                        return po
        
        return None
    
    def to_structured_data(self) -> Dict:
        """Convert annotations to structured invoice data"""
        return {
            'vendor_name': self.extract_vendor_name(),
            'invoice_date': self.extract_invoice_date(),
            'total_amount': self.extract_total_amount(),
            'po_number': self.extract_po_number(),
            'all_transcriptions': self.get_transcriptions()
        }


def load_ground_truth(annotation_file: str) -> Dict:
    """Load ground truth data from annotation file"""
    parser = AnnotationParser(annotation_file)
    return parser.to_structured_data()


if __name__ == "__main__":
    # Test with sample annotation
    import sys
    if len(sys.argv) > 1:
        annotation_file = sys.argv[1]
        parser = AnnotationParser(annotation_file)
        data = parser.to_structured_data()
        
        print("Ground Truth Data:")
        print(f"Vendor: {data['vendor_name']}")
        print(f"Date: {data['invoice_date']}")
        print(f"Total: {data['total_amount']}")
        print(f"PO Number: {data['po_number']}")
        print(f"\nAll Transcriptions:")
        for class_title, texts in data['all_transcriptions'].items():
            print(f"  {class_title}: {texts[:3]}")  # Show first 3
