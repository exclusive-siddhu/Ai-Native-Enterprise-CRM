import sys
import os

# Add backend directory to Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "../backend")))

from app.db.base import Base
from app.db.session import engine, SessionLocal
from app.db.seed import seed_database
from app.core.logging import logger


def init():
    logger.info("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Tables created.")

    db = SessionLocal()
    try:
        seed_database(db)
    finally:
        db.close()
    logger.info("Database initialization and seed complete.")


if __name__ == "__main__":
    init()
