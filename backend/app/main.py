
import os
import io
import re
from uuid import uuid4
from datetime import datetime, timezone

import requests
import cloudinary
import cloudinary.uploader

from dotenv import load_dotenv
from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status,
    Query,
    UploadFile,
    File
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field, field_validator

from app.database import (
    client,
    db,
    users_collection,
    books_collection,
    subjects_collection,
    ensure_indexes
)

from app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
    require_admin
)


# ==========================================
# CONFIGURATION
# ==========================================

load_dotenv()

# Cloudinary configuration
cloudinary.config(
    cloud_name=os.getenv("CLOUDINARY_CLOUD_NAME"),
    api_key=os.getenv("CLOUDINARY_API_KEY"),
    api_secret=os.getenv("CLOUDINARY_API_SECRET"),
    secure=True
)

MAX_PDF_SIZE = 20 * 1024 * 1024  # 20 MB


# ==========================================
# FASTAPI APPLICATION
# ==========================================

app = FastAPI(
    title="ClassHub API",
    description="Student Library and Gaming Platform",
    version="1.2.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        os.getenv(
            "FRONTEND_URL",
            "http://localhost:5173"
        )
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


# ==========================================
# REQUEST MODELS
# ==========================================

class StudentCreate(BaseModel):
    full_name: str = Field(
        min_length=2,
        max_length=100
    )

    email: str = Field(
        min_length=5,
        max_length=120
    )

    password: str = Field(
        min_length=8,
        max_length=128
    )

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()

        if "@" not in value:
            raise ValueError(
                "Enter a valid email or college ID"
            )

        local, domain = value.rsplit("@", 1)

        if not local or not domain:
            raise ValueError(
                "Invalid email or college ID"
            )

        if any(char.isspace() for char in value):
            raise ValueError(
                "Spaces are not allowed"
            )

        return value


class SubjectCreate(BaseModel):
    name: str = Field(
        min_length=2,
        max_length=80
    )

    description: str = Field(
        default="",
        max_length=500
    )


class BookCreate(BaseModel):
    title: str = Field(
        min_length=2,
        max_length=200
    )

    author: str = Field(
        default="Unknown",
        max_length=120
    )

    description: str = Field(
        default="",
        max_length=1000
    )

    subject: str = Field(
        min_length=2,
        max_length=80
    )

    semester: int = Field(
        ge=1,
        le=12
    )


# ==========================================
# STARTUP
# ==========================================

@app.on_event("startup")
def startup():
    client.admin.command("ping")
    ensure_indexes()


# ==========================================
# GENERAL ROUTES
# ==========================================

@app.get("/")
def home():
    return {
        "message": "Welcome to ClassHub API!",
        "status": "running"
    }


@app.get("/health")
def health():
    return {
        "status": "running"
    }


@app.get("/api/db-test")
def database_test():
    try:
        client.admin.command("ping")

        return {
            "status": "success",
            "message": "MongoDB connected successfully!",
            "database": db.name
        }

    except Exception:
        raise HTTPException(
            status_code=503,
            detail="MongoDB connection failed"
        )


# ==========================================
# AUTHENTICATION
# ==========================================

@app.post("/auth/login")
def login(
    form_data: OAuth2PasswordRequestForm = Depends()
):
    email = form_data.username.strip().lower()

    user = users_collection.find_one({
        "email": email
    })

    if not user or not verify_password(
        form_data.password,
        user["password"]
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password"
        )

    if not user.get("is_active", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is disabled"
        )

    token = create_access_token(
        str(user["_id"])
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user["role"]
    }


@app.get("/auth/me")
def current_user(
    user=Depends(get_current_user)
):
    return {
        "id": str(user["_id"]),
        "full_name": user["full_name"],
        "email": user["email"],
        "role": user["role"]
    }


# ==========================================
# ADMIN: STUDENT MANAGEMENT
# ==========================================

@app.post(
    "/admin/students",
    status_code=status.HTTP_201_CREATED
)
def create_student(
    student: StudentCreate,
    admin=Depends(require_admin)
):
    email = student.email

    new_student = {
        "full_name": student.full_name.strip(),
        "email": email,
        "password": hash_password(
            student.password
        ),
        "role": "student",
        "is_active": True,
        "created_at": datetime.now(timezone.utc)
    }

    try:
        result = users_collection.insert_one(
            new_student
        )

    except DuplicateKeyError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This email or college ID is already registered"
        )

    return {
        "message": "Student account created successfully",
        "student_id": str(result.inserted_id),
        "email": email
    }


@app.get("/admin/students")
def get_students(
    admin=Depends(require_admin)
):
    students = users_collection.find(
        {"role": "student"},
        {"password": 0}
    )

    return [
        {
            "id": str(student["_id"]),
            "full_name": student["full_name"],
            "email": student["email"],
            "is_active": student["is_active"]
        }
        for student in students
    ]


# ==========================================
# ADMIN: SUBJECT MANAGEMENT
# ==========================================

@app.post(
    "/admin/subjects",
    status_code=status.HTTP_201_CREATED
)
def create_subject(
    subject: SubjectCreate,
    admin=Depends(require_admin)
):
    name = subject.name.strip()

    existing = subjects_collection.find_one({
        "name": {
            "$regex": "^" + re.escape(name) + "$",
            "$options": "i"
        }
    })

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Subject already exists"
        )

    new_subject = {
        "name": name,
        "description": subject.description.strip(),
        "created_at": datetime.now(timezone.utc)
    }

    try:
        result = subjects_collection.insert_one(
            new_subject
        )

    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="Subject already exists"
        )

    return {
        "message": "Subject created successfully",
        "subject_id": str(result.inserted_id),
        "name": name
    }


@app.get("/subjects")
def get_subjects(
    user=Depends(get_current_user)
):
    subjects = subjects_collection.find().sort(
        "name", 1
    )

    return [
        {
            "id": str(subject["_id"]),
            "name": subject["name"],
            "description": subject.get(
                "description", ""
            )
        }
        for subject in subjects
    ]


# ==========================================
# ADMIN: BOOK MANAGEMENT
# ==========================================

@app.post(
    "/admin/books",
    status_code=status.HTTP_201_CREATED
)
def create_book(
    book: BookCreate,
    admin=Depends(require_admin)
):
    subject = subjects_collection.find_one({
        "name": {
            "$regex": "^" + re.escape(
                book.subject.strip()
            ) + "$",
            "$options": "i"
        }
    })

    if not subject:
        raise HTTPException(
            status_code=404,
            detail="Subject not found. Create the subject first."
        )

    new_book = {
        "title": book.title.strip(),
        "author": book.author.strip(),
        "description": book.description.strip(),
        "subject": subject["name"],
        "semester": book.semester,
        "pdf_public_id": None,
        "pdf_version": None,
        "pdf_filename": None,
        "pdf_size": None,
        "created_by": str(admin["_id"]),
        "created_at": datetime.now(timezone.utc)
    }

    result = books_collection.insert_one(
        new_book
    )

    return {
        "message": "Book added successfully",
        "book_id": str(result.inserted_id),
        "title": book.title
    }


@app.get("/books")
def get_books(
    q: str = Query(default="", max_length=100),
    subject: str = Query(default="", max_length=80),
    semester: int = Query(default=None, ge=1, le=12),
    limit: int = Query(default=50, ge=1, le=100),
    user=Depends(get_current_user)
):
    filters = {}

    if q.strip():
        search = re.escape(q.strip())

        filters["$or"] = [
            {
                "title": {
                    "$regex": search,
                    "$options": "i"
                }
            },
            {
                "author": {
                    "$regex": search,
                    "$options": "i"
                }
            },
            {
                "description": {
                    "$regex": search,
                    "$options": "i"
                }
            }
        ]

    if subject.strip():
        filters["subject"] = {
            "$regex": "^" + re.escape(
                subject.strip()
            ) + "$",
            "$options": "i"
        }

    if semester is not None:
        filters["semester"] = semester

    books = books_collection.find(
        filters
    ).sort(
        "created_at", -1
    ).limit(limit)

    return [
        {
            "id": str(book["_id"]),
            "title": book["title"],
            "author": book["author"],
            "description": book["description"],
            "subject": book["subject"],
            "semester": book["semester"],
            "has_pdf": bool(book.get("pdf_public_id")),
            "pdf_filename": book.get("pdf_filename"),
            "created_at": book["created_at"]
        }
        for book in books
    ]


@app.get("/books/{book_id}")
def get_book(
    book_id: str,
    user=Depends(get_current_user)
):
    if not ObjectId.is_valid(book_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid book ID"
        )

    book = books_collection.find_one({
        "_id": ObjectId(book_id)
    })

    if not book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    return {
        "id": str(book["_id"]),
        "title": book["title"],
        "author": book["author"],
        "description": book["description"],
        "subject": book["subject"],
        "semester": book["semester"],
        "has_pdf": bool(book.get("pdf_public_id")),
        "pdf_filename": book.get("pdf_filename"),
        "created_at": book["created_at"]
    }


@app.delete("/admin/books/{book_id}")
def delete_book(
    book_id: str,
    admin=Depends(require_admin)
):
    if not ObjectId.is_valid(book_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid book ID"
        )

    book = books_collection.find_one({
        "_id": ObjectId(book_id)
    })

    if not book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    # Delete PDF from Cloudinary if it exists
    public_id = book.get("pdf_public_id")

    if public_id:
        try:
            cloudinary.uploader.destroy(
                public_id,
                resource_type="image",
                type="authenticated",
                invalidate=True
            )
        except Exception:
            raise HTTPException(
                status_code=502,
                detail="Could not delete the PDF from cloud storage"
            )

    books_collection.delete_one({
        "_id": ObjectId(book_id)
    })

    return {
        "message": "Book deleted successfully"
    }


# ==========================================
# ADMIN: PDF UPLOAD
# ==========================================

@app.post("/admin/books/{book_id}/pdf")
def upload_book_pdf(
    book_id: str,
    file: UploadFile = File(...),
    admin=Depends(require_admin)
):
    if not ObjectId.is_valid(book_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid book ID"
        )

    book = books_collection.find_one({
        "_id": ObjectId(book_id)
    })

    if not book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    if book.get("pdf_public_id"):
        raise HTTPException(
            status_code=409,
            detail="This book already has a PDF"
        )

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are allowed"
        )

    content = file.file.read(
        MAX_PDF_SIZE + 1
    )

    if len(content) > MAX_PDF_SIZE:
        raise HTTPException(
            status_code=413,
            detail="PDF must be smaller than 20 MB"
        )

    if not content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file"
        )

    try:
        result = cloudinary.uploader.upload(
            io.BytesIO(content),
            resource_type="image",
            type="authenticated",
            folder="classhub/books",
            public_id=f"{book_id}_{uuid4().hex}",
            format="pdf",
            overwrite=False
        )

        books_collection.update_one(
            {"_id": ObjectId(book_id)},
            {
                "$set": {
                    "pdf_public_id": result["public_id"],
                    "pdf_version": result["version"],
                    "pdf_filename": os.path.basename(
                        file.filename
                    ),
                    "pdf_size": len(content)
                }
            }
        )

        return {
            "message": "PDF uploaded successfully",
            "book_id": book_id,
            "filename": os.path.basename(
                file.filename
            ),
            "size_bytes": len(content)
        }

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="PDF upload failed. Check Cloudinary configuration."
        )

    finally:
        file.file.close()


# ==========================================
# STUDENT AND ADMIN: PDF PREVIEW / DOWNLOAD
# ==========================================

@app.get("/books/{book_id}/pdf")
def view_book_pdf(
    book_id: str,
    download: bool = False,
    user=Depends(get_current_user)
):
    if not ObjectId.is_valid(book_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid book ID"
        )

    book = books_collection.find_one({
        "_id": ObjectId(book_id)
    })

    if not book:
        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    public_id = book.get("pdf_public_id")
    pdf_version = book.get("pdf_version")

    if not public_id:
        raise HTTPException(
            status_code=404,
            detail="PDF has not been uploaded yet"
        )

    if not pdf_version:
        raise HTTPException(
            status_code=500,
            detail="PDF version is missing in the database"
        )

    response = None

    try:
        pdf_url = cloudinary.CloudinaryImage(
            public_id
        ).build_url(
            type="authenticated",
            sign_url=True,
            secure=True,
            format="pdf",
            version=pdf_version
        )

        response = requests.get(
            pdf_url,
            stream=True,
            timeout=(10, 60)
        )

        if response.status_code != 200:
            print("\n========== CLOUDINARY PDF ERROR ==========")
            print("Book ID:", book_id)
            print("Public ID:", public_id)
            print("HTTP Status:", response.status_code)
            print("Content Type:", response.headers.get("Content-Type"))
            print("Response:", response.text[:1000] if response.text else "No response body")
            print("===========================================\n")

            response.close()

            raise HTTPException(
                status_code=502,
                detail=(
                    f"Cloudinary returned HTTP {response.status_code}. "
                    "Check the backend terminal for details."
                )
            )

        def stream_pdf():
            try:
                for chunk in response.iter_content(
                    chunk_size=64 * 1024
                ):
                    if chunk:
                        yield chunk
            finally:
                response.close()

        disposition = "attachment" if download else "inline"
        filename = book.get("pdf_filename") or "classhub-book.pdf"
        safe_filename = filename.replace('"', "")

        return StreamingResponse(
            stream_pdf(),
            media_type="application/pdf",
            headers={
                "Content-Disposition": (
                    f'{disposition}; filename="{safe_filename}"'
                ),
                "Cache-Control": "private, no-store"
            }
        )

    except HTTPException:
        raise

    except requests.RequestException as error:
        print("PDF REQUEST ERROR:", repr(error))

        if response is not None:
            response.close()

        raise HTTPException(
            status_code=502,
            detail="Could not connect to Cloudinary PDF storage"
        )

    except Exception as error:
        print("UNEXPECTED PDF ERROR:", repr(error))

        if response is not None:
            response.close()

        raise HTTPException(
            status_code=500,
            detail="An unexpected PDF retrieval error occurred"
        )
