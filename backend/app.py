# AdibaOS - Optional Python Backend Starter
# Run with: uvicorn app:app --reload

from fastapi import FastAPI
from datetime import datetime

app = FastAPI(title="AdibaOS Backend")


@app.get("/")
def home():
    return {
        "app": "AdibaOS",
        "status": "running",
        "time": datetime.now().isoformat(),
    }