
import os
import time

files_to_delete = [
    "d:/__KALICODE/mapeca/backend/app/admin_setup.py",
    "d:/__KALICODE/mapeca/backend/app/check_db.py",
    "d:/__KALICODE/mapeca/backend/app/factory_reset.py",
    "d:/__KALICODE/mapeca/backend/app/fix_db.py",
    "d:/__KALICODE/mapeca/backend/app/init_db.py",
    "d:/__KALICODE/mapeca/backend/app/recreate_db.py",
    "d:/__KALICODE/mapeca/backend/app/seed_data.py"
]

for file_path in files_to_delete:
    try:
        if os.path.exists(file_path):
            os.remove(file_path)
            print(f"Deleted: {file_path}")
        else:
            print(f"File not found: {file_path}")
    except Exception as e:
        print(f"Failed to delete {file_path}: {e}")
