# AdibaOS - Local Backup Automation Script

import os
import shutil
from datetime import datetime

BACKUP_DIR = os.path.join("..", "database", "local-backups")


def save_backup_file(source_file: str):
    if not os.path.exists(source_file):
        print(f"File not found: {source_file}")
        return

    os.makedirs(BACKUP_DIR, exist_ok=True)
    stamp = datetime.now().strftime("%Y-%m-%d_%H-%M")
    dest = os.path.join(BACKUP_DIR, f"backup_{stamp}.json")
    shutil.copy2(source_file, dest)
    print(f"Backup saved successfully: {dest}")


if __name__ == "__main__":
    print("AdibaOS automation is ready.")