"""
Download Kaggle Arabic Documents OCR Dataset
Requires: Kaggle API credentials (kaggle.json)
"""

import os
import sys
import subprocess
import zipfile
from pathlib import Path

# Dataset details
DATASET_NAME = "humansintheloop/arabic-documents-ocr-dataset"
DOWNLOAD_DIR = Path(r"c:\Users\PrashanthKumar\Desktop\PO\test_data\raw")
EXTRACT_DIR = Path(r"c:\Users\PrashanthKumar\Desktop\PO\test_data\invoices\arabic")

def check_kaggle_setup():
    """Check if Kaggle API is properly configured"""
    kaggle_json = Path.home() / ".kaggle" / "kaggle.json"
    
    if not kaggle_json.exists():
        print("❌ Kaggle API credentials not found!")
        print("\nTo set up Kaggle API:")
        print("1. Go to https://www.kaggle.com/settings/account")
        print("2. Scroll to 'API' section")
        print("3. Click 'Create New Token'")
        print("4. Save kaggle.json to:", kaggle_json.parent)
        print("\nAfter setup, run this script again.")
        return False
    
    print("✅ Kaggle credentials found")
    return True

def install_kaggle():
    """Install kaggle package if not present"""
    try:
        import kaggle
        print("✅ Kaggle package already installed")
        return True
    except ImportError:
        print("📦 Installing Kaggle package...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "kaggle"])
        print("✅ Kaggle package installed")
        return True

def download_dataset():
    """Download the Arabic OCR dataset from Kaggle"""
    try:
        import kaggle
        
        # Create download directory
        DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
        
        print(f"\n📥 Downloading dataset: {DATASET_NAME}")
        print(f"📁 Download location: {DOWNLOAD_DIR}")
        
        # Download dataset
        kaggle.api.dataset_download_files(
            DATASET_NAME,
            path=str(DOWNLOAD_DIR),
            unzip=False
        )
        
        print("✅ Download complete!")
        return True
        
    except Exception as e:
        print(f"❌ Download failed: {e}")
        return False

def extract_dataset():
    """Extract the downloaded ZIP file"""
    try:
        # Find the ZIP file
        zip_files = list(DOWNLOAD_DIR.glob("*.zip"))
        
        if not zip_files:
            print("❌ No ZIP file found in download directory")
            return False
        
        zip_path = zip_files[0]
        print(f"\n📦 Extracting: {zip_path.name}")
        
        # Create extraction directory
        EXTRACT_DIR.mkdir(parents=True, exist_ok=True)
        
        # Extract
        with zipfile.ZipFile(zip_path, 'r') as zip_ref:
            zip_ref.extractall(EXTRACT_DIR)
        
        print(f"✅ Extracted to: {EXTRACT_DIR}")
        
        # Count files
        total_files = len(list(EXTRACT_DIR.rglob("*.*")))
        print(f"📊 Total files extracted: {total_files}")
        
        return True
        
    except Exception as e:
        print(f"❌ Extraction failed: {e}")
        return False

def filter_invoices():
    """Filter and organize invoice files"""
    try:
        # Look for invoice-specific folders
        invoice_dirs = list(EXTRACT_DIR.rglob("*invoice*"))
        
        if invoice_dirs:
            print(f"\n📋 Found {len(invoice_dirs)} invoice-related directories")
            for inv_dir in invoice_dirs:
                files = list(inv_dir.glob("*.*"))
                print(f"  - {inv_dir.name}: {len(files)} files")
        else:
            print("\n⚠️  No specific 'invoice' folder found")
            print("You may need to manually filter the dataset")
        
        return True
        
    except Exception as e:
        print(f"❌ Filtering failed: {e}")
        return False

def main():
    """Main execution flow"""
    print("=" * 60)
    print("📥 Kaggle Arabic Documents OCR Dataset Downloader")
    print("=" * 60)
    
    # Step 1: Check Kaggle setup
    if not check_kaggle_setup():
        return
    
    # Step 2: Install Kaggle package
    if not install_kaggle():
        return
    
    # Step 3: Download dataset
    if not download_dataset():
        return
    
    # Step 4: Extract dataset
    if not extract_dataset():
        return
    
    # Step 5: Filter invoices
    filter_invoices()
    
    print("\n" + "=" * 60)
    print("✅ Dataset download complete!")
    print("=" * 60)
    print(f"\n📁 Dataset location: {EXTRACT_DIR}")
    print("\nNext steps:")
    print("1. Review the extracted files")
    print("2. Filter for invoice images only")
    print("3. Create ground truth annotations")

if __name__ == "__main__":
    main()
