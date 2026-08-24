import mimetypes
import hashlib
from typing import Tuple

class FileSecurityPipeline:
    """
    Centralized file scanning, validation, and quarantine pipeline.
    """
    
    ALLOWED_MIME_TYPES = {
        'application/pdf': b'%PDF-',
        'image/jpeg': b'\xff\xd8\xff',
        'image/png': b'\x89PNG\r\n\x1a\n',
        'application/msword': b'\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1', # doc
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': b'PK\x03\x04', # docx
    }

    MAX_FILE_SIZE = 10 * 1024 * 1024 # 10 MB

    @classmethod
    def validate_magic_bytes(cls, file_content: bytes, declared_mime_type: str) -> bool:
        """
        Validates the file signature (magic bytes) matches the declared MIME type.
        """
        if declared_mime_type not in cls.ALLOWED_MIME_TYPES:
            return False
            
        expected_magic = cls.ALLOWED_MIME_TYPES[declared_mime_type]
        return file_content.startswith(expected_magic)

    @classmethod
    def generate_checksum(cls, file_content: bytes) -> str:
        """
        Generate SHA-256 checksum for deduplication and integrity.
        """
        return hashlib.sha256(file_content).hexdigest()

    @classmethod
    def scan_for_malware(cls, file_content: bytes) -> Tuple[bool, str]:
        """
        Mock ClamAV / Malware scan.
        In a real environment, this would send the bytes to a ClamAV daemon via clamd.
        Returns (is_clean, status_message)
        """
        # Mock detection: if a disguised executable is found (e.g. MZ header inside a PDF)
        if b'MZ' in file_content[:100] and not file_content.startswith(b'MZ'):
            return False, "Malware signature detected (Disguised Executable)"
        
        # Another mock signature
        if b'EICAR-STANDARD-ANTIVIRUS-TEST-FILE' in file_content:
            return False, "EICAR Test File Detected"
            
        return True, "Clean"

    @classmethod
    async def process_upload(cls, db, file_content: bytes, file_name: str, declared_mime_type: str, user_id: str, file_key: str = "mock_key") -> dict:
        """
        Full security pipeline for a file upload.
        Validates content magic bytes, runs malware scanners, logs scans in DB, and isolates infections.
        """
        from app.models import FileSecurityScan
        from datetime import datetime, timezone
        from uuid import UUID

        # Handle size check
        if len(file_content) > cls.MAX_FILE_SIZE:
            return {"status": "REJECTED", "reason": "File size exceeds 10MB limit"}

        # Handle type check
        if declared_mime_type not in cls.ALLOWED_MIME_TYPES:
            return {"status": "REJECTED", "reason": f"Unsupported MIME type: {declared_mime_type}"}

        # Handle magic bytes check
        if not cls.validate_magic_bytes(file_content, declared_mime_type):
            return {"status": "REJECTED", "reason": "Magic byte validation failed. File content does not match extension."}

        # Check malware status
        is_clean, scan_msg = cls.scan_for_malware(file_content)
        status = "CLEAN" if is_clean else "INFECTED"
        checksum = cls.generate_checksum(file_content)

        # Log entry in Database
        scan_record = FileSecurityScan(
            user_id=UUID(user_id) if isinstance(user_id, str) else user_id,
            file_key=file_key,
            original_name=file_name,
            status=status if status == "CLEAN" else "QUARANTINED",
            mime_type=declared_mime_type,
            checksum=checksum,
            scanned_at=datetime.now(timezone.utc)
        )
        db.add(scan_record)
        await db.commit()

        # Telemetry/Structured logging
        if status == "INFECTED":
            print(f"[SECURITY_VIOLATION] [MALWARE_DETECTED] User {user_id} uploaded infected file: {file_name}. Threat: {scan_msg}. Quarantining file.")
            return {"status": "INFECTED", "reason": scan_msg}

        print(f"[FILE_UPLOAD_CLEAN] User {user_id} uploaded secure file: {file_name}. Checksum: {checksum}.")
        return {
            "status": "CLEAN",
            "checksum": checksum,
            "size": len(file_content)
        }
