"""
Database Connection & Session Management
Supports MySQL 8.0+ with automatic zero-configuration fallback to SQLite
"""

import os
import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.config import settings

logger = logging.getLogger("eldercare.database")

Base = declarative_base()

def init_engine():
    engine = None
    connected_db_type = "UNKNOWN"
    
    # 1. Check if SQLite forced via env
    if os.getenv("FORCE_SQLITE", "0") == "1":
        sqlite_url = f"sqlite:///{settings.SQLITE_PATH}"
        engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
        return engine, "SQLite"

    # 2. Attempt MySQL Connection
    try:
        mysql_url = settings.MYSQL_URL
        test_engine = create_engine(mysql_url, pool_pre_ping=True, pool_recycle=3600, connect_args={"connect_timeout": 2})
        with test_engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("[Database] Successfully connected to MySQL Server.")
        print("[Database] Successfully connected to MySQL Server.")
        engine = test_engine
        connected_db_type = "MySQL"
    except Exception as e:
        logger.warning(f"[Database] MySQL connection failed ({e}). Checking fallback...")
        if settings.USE_SQLITE_FALLBACK:
            sqlite_url = f"sqlite:///{settings.SQLITE_PATH}"
            logger.info(f"[Database] Falling back to SQLite database at: {sqlite_url}")
            print(f"[Database] Notice: MySQL not active locally. Using SQLite zero-config database at: {sqlite_url}")
            engine = create_engine(
                sqlite_url,
                connect_args={"check_same_thread": False}
            )
            connected_db_type = "SQLite"
        else:
            raise e
            
    return engine, connected_db_type

engine, db_type = init_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
