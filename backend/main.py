
import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pymongo import MongoClient

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME", "classhub_db")

if not MONGODB_URL:
    raise ValueError("MONGODB_URL is missing from .env")

# Connect to MongoDB
client = MongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=5000
)

db = client[DATABASE_NAME]

app = FastAPI(title="ClassHub API")

# Allow our React frontend to communicate with Python
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.getenv("FRONTEND_URL", "http://localhost:5173")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "Welcome to ClassHub API!"}

@app.get("/health")
def health():
    return {"status": "running"}

@app.get("/api/db-test")
def database_test():
    try:
        client.admin.command("ping")
        return {
            "status": "success",
            "message": "MongoDB connected successfully!",
            "database": DATABASE_NAME
        }
    except Exception:
        return {
            "status": "error",
            "message": "MongoDB connection failed. Check your configuration."
        }
