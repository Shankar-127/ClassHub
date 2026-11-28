
from datetime import datetime, timezone
from getpass import getpass

from pymongo.errors import DuplicateKeyError

from app.database import users_collection, ensure_indexes
from app.auth import hash_password


def main():

    ensure_indexes()

    # Allow only one administrator
    existing_admin = users_collection.find_one({
        "role": "admin"
    })

    if existing_admin:
        print("An administrator already exists.")
        return

    print("\n===== CLASSHUB ADMIN SETUP =====\n")

    full_name = input("Enter your name: ").strip()
    email = input("Enter admin email: ").strip().lower()

    password = getpass("Create admin password: ")
    confirm = getpass("Confirm admin password: ")

    if len(full_name) < 2:
        print("Name must contain at least 2 characters.")
        return

    if len(password) < 12:
        print("Admin password must contain at least 12 characters.")
        return

    if password != confirm:
        print("Passwords do not match.")
        return

    admin = {
        "full_name": full_name,
        "email": email,
        "password": hash_password(password),
        "role": "admin",
        "is_active": True,
        "created_at": datetime.now(timezone.utc)
    }

    try:
        users_collection.insert_one(admin)
        print("\nAdmin account created successfully!")

    except DuplicateKeyError:
        print("This email is already registered.")


if __name__ == "__main__":
    main()
