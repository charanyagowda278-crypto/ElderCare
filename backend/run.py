"""
Convenience entry script to launch the FastAPI backend server.
Run from repository root:
    python backend/run.py
"""

import os
import sys

# Ensure backend directory is in python path
backend_dir = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, backend_dir)
sys.path.insert(0, os.path.dirname(backend_dir))

import uvicorn

if __name__ == "__main__":
    print("[ElderCare] Starting FastAPI server on http://localhost:8000...")
    print("[ElderCare] Swagger Interactive Docs: http://localhost:8000/docs")
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=True)
