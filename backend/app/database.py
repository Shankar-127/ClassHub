
import os
from dotenv import load_dotenv
from pymongo import MongoClient

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL")
DATABASE_NAME = os.getenv("DATABASE_NAME", "classhub_db")

if not MONGODB_URL:
    raise ValueError("MONGODB_URL is missing")

client = MongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=5000
)

db = client[DATABASE_NAME]

users_collection = db["users"]
books_collection = db["books"]
subjects_collection = db["subjects"]


def ensure_indexes():
    books_collection.create_index([
        ("subject", 1),
        ("semester", 1),
        ("created_at", -1)
    ])

    books_collection.create_index("title")
    subjects_collection.create_index("name", unique=True)
