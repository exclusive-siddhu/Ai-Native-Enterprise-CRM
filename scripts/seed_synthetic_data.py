import sys
import os

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.db.session import SessionLocal
from app.db.seed import seed_database

if __name__ == "__main__":
    db = SessionLocal()
    try:
        seed_database(db)
        print("Successfully seeded synthetic CRM data.")
    finally:
        db.close()
