from database import engine, Base
from models import Invoice, PurchaseOrder, Vendor, User

print("Dropping all tables...")
Base.metadata.drop_all(bind=engine)
print("Creating all tables...")
Base.metadata.create_all(bind=engine)
print("Database schema reset successfully.")
