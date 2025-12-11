"""
CLI tool to run invoice extraction evaluation
"""
import argparse
import json
import random
from pathlib import Path
from evaluate import InvoiceEvaluator
from datetime import datetime


def main():
    parser = argparse.ArgumentParser(description='Evaluate invoice extraction accuracy')
    parser.add_argument('--images-dir', default='data/Invoice/img', help='Directory containing invoice images')
    parser.add_argument('--annotations-dir', default='data/Invoice/ann', help='Directory containing annotations')
    parser.add_argument('--sample-size', type=int, help='Number of random samples to evaluate')
    parser.add_argument('--all', action='store_true', help='Evaluate all invoices')
    parser.add_argument('--output', default='evaluation_report.json', help='Output report file')
    parser.add_argument('--verbose', action='store_true', help='Print detailed results')
    
    args = parser.parse_args()
    
    # Initialize evaluator
    evaluator = InvoiceEvaluator(args.images_dir, args.annotations_dir)
    
    # Get list of annotation files
    annotations_dir = Path(args.annotations_dir)
    annotation_files = list(annotations_dir.glob('*.json'))
    
    if not annotation_files:
        print(f"No annotation files found in {args.annotations_dir}")
        return
    
    # Determine which files to evaluate
    if args.sample_size:
        annotation_files = random.sample(annotation_files, min(args.sample_size, len(annotation_files)))
        print(f"Evaluating {len(annotation_files)} random samples...")
    elif args.all:
        print(f"Evaluating all {len(annotation_files)} invoices...")
    else:
        # Default: evaluate 10 samples
        annotation_files = random.sample(annotation_files, min(10, len(annotation_files)))
        print(f"Evaluating {len(annotation_files)} samples (use --all for all invoices)...")
    
    # Run evaluation
    results = []
    images_dir = Path(args.images_dir)
    
    for i, ann_file in enumerate(annotation_files, 1):
        # Find corresponding image file
        image_name = ann_file.stem + '.jpg'
        image_file = images_dir / image_name
        
        if not image_file.exists():
            print(f"Warning: Image not found for {ann_file.name}, skipping...")
            continue
        
        print(f"[{i}/{len(annotation_files)}] Evaluating {image_name}...", end=' ')
        
        try:
            result = evaluator.evaluate_invoice(str(image_file), str(ann_file))
            results.append(result)
            
            # Print quick summary
            comparison = result['comparison']
            matches = sum(1 for field in comparison.values() if field['match'])
            print(f"✓ {matches}/4 fields matched")
            
            if args.verbose:
                print(f"  Vendor: {comparison['vendor_name']['match']}")
                print(f"  Date: {comparison['invoice_date']['match']}")
                print(f"  Amount: {comparison['total_amount']['match']}")
                print(f"  PO: {comparison['po_number']['match']}")
        
        except Exception as e:
            print(f"✗ Error: {e}")
            continue
    
    # Calculate metrics
    print("\n" + "=" * 50)
    print("EVALUATION RESULTS")
    print("=" * 50)
    
    metrics = evaluator.calculate_metrics(results)
    
    print(f"\nTotal Invoices Evaluated: {metrics['total_invoices']}")
    print(f"Exact Match Rate: {metrics['exact_match_rate']:.2f}%")
    print("\nField-Level Accuracy:")
    for field, accuracy in metrics['field_accuracy'].items():
        print(f"  {field}: {accuracy:.2f}%")
    
    print("\nAverage Character Error Rate:")
    for field, cer in metrics['average_cer'].items():
        print(f"  {field}: {cer:.4f}")
    
    # Save report
    report = {
        'timestamp': datetime.now().isoformat(),
        'metrics': metrics,
        'results': results
    }
    
    with open(args.output, 'w', encoding='utf-8') as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
    
    print(f"\nDetailed report saved to: {args.output}")


if __name__ == "__main__":
    main()
