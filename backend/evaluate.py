"""
Evaluation Script for Invoice Extraction
Compares extracted data against ground truth annotations
"""
import json
import os
from pathlib import Path
from typing import Dict, List, Tuple
from annotation_parser import load_ground_truth
from gemini_client import GeminiClient
import Levenshtein


class InvoiceEvaluator:
    """Evaluate invoice extraction accuracy"""
    
    def __init__(self, images_dir: str, annotations_dir: str):
        self.images_dir = Path(images_dir)
        self.annotations_dir = Path(annotations_dir)
        self.extractor = GeminiClient()
    
    def normalize_text(self, text: str) -> str:
        """Normalize text for comparison"""
        if not text:
            return ""
        return text.strip().lower()
    
    def calculate_cer(self, predicted: str, ground_truth: str) -> float:
        """Calculate Character Error Rate using Levenshtein distance"""
        if not ground_truth:
            return 0.0 if not predicted else 1.0
        
        distance = Levenshtein.distance(predicted, ground_truth)
        return distance / len(ground_truth)
    
    def compare_amounts(self, predicted: float, ground_truth: float, tolerance: float = 0.01) -> bool:
        """Compare numeric amounts with tolerance"""
        if predicted is None or ground_truth is None:
            return predicted == ground_truth
        
        return abs(predicted - ground_truth) / max(ground_truth, 1) <= tolerance
    
    def compare_fields(self, extracted: Dict, ground_truth: Dict) -> Dict:
        """Compare individual fields and calculate metrics"""
        results = {
            'vendor_name': {
                'extracted': extracted.get('vendor_name'),
                'ground_truth': ground_truth.get('vendor_name'),
                'match': False,
                'cer': 1.0
            },
            'invoice_date': {
                'extracted': extracted.get('invoice_date'),
                'ground_truth': ground_truth.get('invoice_date'),
                'match': False,
                'cer': 1.0
            },
            'total_amount': {
                'extracted': extracted.get('total_amount'),
                'ground_truth': ground_truth.get('total_amount'),
                'match': False,
                'error': None
            },
            'po_number': {
                'extracted': extracted.get('po_number'),
                'ground_truth': ground_truth.get('po_number'),
                'match': False,
                'cer': 1.0
            }
        }
        
        # Vendor name comparison
        if extracted.get('vendor_name') and ground_truth.get('vendor_name'):
            ext_vendor = self.normalize_text(extracted['vendor_name'])
            gt_vendor = self.normalize_text(ground_truth['vendor_name'])
            results['vendor_name']['cer'] = self.calculate_cer(ext_vendor, gt_vendor)
            results['vendor_name']['match'] = results['vendor_name']['cer'] < 0.2  # 80% similarity
        
        # Date comparison
        if extracted.get('invoice_date') and ground_truth.get('invoice_date'):
            ext_date = self.normalize_text(str(extracted['invoice_date']))
            gt_date = self.normalize_text(str(ground_truth['invoice_date']))
            results['invoice_date']['cer'] = self.calculate_cer(ext_date, gt_date)
            results['invoice_date']['match'] = results['invoice_date']['cer'] < 0.2
        
        # Amount comparison
        if extracted.get('total_amount') is not None and ground_truth.get('total_amount') is not None:
            results['total_amount']['match'] = self.compare_amounts(
                float(extracted['total_amount']),
                float(ground_truth['total_amount'])
            )
            if not results['total_amount']['match']:
                results['total_amount']['error'] = abs(
                    float(extracted['total_amount']) - float(ground_truth['total_amount'])
                )
        
        # PO number comparison
        if extracted.get('po_number') and ground_truth.get('po_number'):
            ext_po = self.normalize_text(extracted['po_number'])
            gt_po = self.normalize_text(ground_truth['po_number'])
            results['po_number']['cer'] = self.calculate_cer(ext_po, gt_po)
            results['po_number']['match'] = results['po_number']['cer'] < 0.2
        
        return results
    
    def evaluate_invoice(self, image_file: str, annotation_file: str) -> Dict:
        """Evaluate a single invoice"""
        # Load ground truth
        ground_truth = load_ground_truth(annotation_file)
        
        # Extract data using Gemini
        with open(image_file, 'rb') as f:
            image_bytes = f.read()
        
        extracted = self.extractor.extract_invoice_data(image_bytes)
        
        # Compare fields
        comparison = self.compare_fields(extracted, ground_truth)
        
        return {
            'image_file': str(image_file),
            'annotation_file': str(annotation_file),
            'extracted': extracted,
            'ground_truth': ground_truth,
            'comparison': comparison
        }
    
    def calculate_metrics(self, results: List[Dict]) -> Dict:
        """Calculate overall metrics from evaluation results"""
        total = len(results)
        if total == 0:
            return {}
        
        metrics = {
            'total_invoices': total,
            'field_accuracy': {},
            'exact_match_rate': 0,
            'average_cer': {}
        }
        
        field_matches = {
            'vendor_name': 0,
            'invoice_date': 0,
            'total_amount': 0,
            'po_number': 0
        }
        
        field_cer_sum = {
            'vendor_name': 0,
            'invoice_date': 0,
            'po_number': 0
        }
        
        exact_matches = 0
        
        for result in results:
            comparison = result['comparison']
            all_match = True
            
            for field in ['vendor_name', 'invoice_date', 'total_amount', 'po_number']:
                if comparison[field]['match']:
                    field_matches[field] += 1
                else:
                    all_match = False
                
                # Accumulate CER for text fields
                if field in field_cer_sum and 'cer' in comparison[field]:
                    field_cer_sum[field] += comparison[field]['cer']
            
            if all_match:
                exact_matches += 1
        
        # Calculate percentages
        for field in field_matches:
            metrics['field_accuracy'][field] = (field_matches[field] / total) * 100
        
        metrics['exact_match_rate'] = (exact_matches / total) * 100
        
        # Calculate average CER
        for field in field_cer_sum:
            metrics['average_cer'][field] = field_cer_sum[field] / total
        
        return metrics


if __name__ == "__main__":
    print("Invoice Extraction Evaluator")
    print("=" * 50)
