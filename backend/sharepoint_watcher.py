import time
import os
import shutil
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
from database import SessionLocal
from models import Invoice, InvoiceStatus
from tasks import extract_invoice_task

WATCH_DIR = "/app/sharepoint_mock"
PROCESSED_DIR = "/app/sharepoint_mock/processed"
UPLOAD_DIR = "uploads"

os.makedirs(WATCH_DIR, exist_ok=True)
os.makedirs(PROCESSED_DIR, exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)

class SharePointHandler(FileSystemEventHandler):
    def on_created(self, event):
        if event.is_directory:
            return
        
        filename = os.path.basename(event.src_path)
        if filename.startswith("."): # Ignore hidden files
            return

        print(f"New file detected: {filename}")
        
        # Wait a bit for file copy to finish
        time.sleep(1)
        
        try:
            # 1. Move to internal upload dir (simulate download)
            internal_path = f"{UPLOAD_DIR}/{filename}"
            shutil.copy2(event.src_path, internal_path)
            
            # 2. Create DB Record
            db = SessionLocal()
            new_invoice = Invoice(
                filename=filename,
                file_path=internal_path,
                status=InvoiceStatus.UPLOADED
            )
            db.add(new_invoice)
            db.commit()
            db.refresh(new_invoice)
            db.close()
            
            # 3. Trigger Async Task
            extract_invoice_task.delay(new_invoice.id)
            print(f"Triggered task for invoice {new_invoice.id}")
            
            # 4. Move original to 'processed' folder
            shutil.move(event.src_path, f"{PROCESSED_DIR}/{filename}")
            
        except Exception as e:
            print(f"Error processing file {filename}: {e}")

if __name__ == "__main__":
    print(f"Starting Mock SharePoint Watcher on {WATCH_DIR}...")
    event_handler = SharePointHandler()
    observer = Observer()
    observer.schedule(event_handler, WATCH_DIR, recursive=False)
    observer.start()
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()
