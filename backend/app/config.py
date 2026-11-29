"""
Elder Care Backend Configuration
Handles database connections (MySQL with SQLite automatic fallback),
JWT security tokens, and hardware communication parameters.
"""

import os

class Settings:
    PROJECT_NAME: str = "Intelligent Elder Care IoT & ML Monitoring System"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"
    
    # Database Settings
    # Default MySQL URL: mysql+pymysql://root:@localhost:3306/eldercare_db
    # If MySQL connection fails, auto-fallback to SQLite
    MYSQL_URL: str = os.getenv("MYSQL_URL", "mysql+pymysql://root:@localhost:3306/eldercare_db")
    USE_SQLITE_FALLBACK: bool = True
    SQLITE_PATH: str = os.path.join(
        os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
        "eldercare.db"
    )
    
    # Security
    SECRET_KEY: str = os.getenv("SECRET_KEY", "eldercare-super-secret-security-key-college-demo-2026")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 # 24 hours
    
    # Hardware Connection Timing (in seconds)
    DEVICE_ACTIVE_TIMEOUT_SEC: int = 15    # Automatically considered DISCONNECTED if no packet within 15s
    DEVICE_STALE_TIMEOUT_SEC: int = 45     # Secondary stale window

settings = Settings()
