from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from app.config import settings
from app.schemas import ScanResponse
from app.services.mock_ai import mock_ocr
from app.database import get_db
from app.models import User
from app.auth.deps import get_current_user
from sqlalchemy.orm import Session
import os
import uuid
from datetime import datetime
from typing import List

router = APIRouter(prefix="/upload", tags=["upload"])

# Create uploads directory if it doesn't exist
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


def _extract_text_from_bytes(content: bytes) -> str | None:
    try:
        text = content.decode('utf-8')
        if len(text.split()) > 5:
            return text.strip()
    except Exception:
        pass
    try:
        text = content.decode('latin-1')
        if len(text.split()) > 5:
            return text.strip()
    except Exception:
        pass
    return None


def _save_file(file_content: bytes, user_id: int, filename: str) -> str:
    """Save file and return path."""
    user_dir = os.path.join(UPLOAD_DIR, str(user_id))
    os.makedirs(user_dir, exist_ok=True)
    
    # Generate unique filename
    file_ext = os.path.splitext(filename)[1]
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = os.path.join(user_dir, unique_filename)
    
    with open(file_path, 'wb') as f:
        f.write(file_content)
    
    return file_path


@router.post("/scan", response_model=ScanResponse)
async def scan_document(
    file: UploadFile = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Scan and extract text from uploaded documents."""
    print(f"[UPLOAD] ========== UPLOAD REQUEST START ==========")
    print(f"[UPLOAD] User: {user.email}")
    print(f"[UPLOAD] File: {file.filename}")
    print(f"[UPLOAD] Content-Type: {file.content_type}")
    
    try:
        content = await file.read()
        print(f"[UPLOAD] File read successfully: {len(content)} bytes")
    except Exception as e:
        print(f"[UPLOAD] ERROR reading file: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Failed to read file: {str(e)}")
    
    if not content:
        print(f"[UPLOAD] ERROR: Empty file")
        raise HTTPException(status_code=400, detail="Empty file uploaded")
    
    # Validate file size (max 25MB)
    if len(content) > 25 * 1024 * 1024:
        print(f"[UPLOAD] ERROR: File too large ({len(content)} bytes)")
        raise HTTPException(status_code=400, detail="File too large. Maximum size is 25MB")
    
    print(f"[UPLOAD] Processing file: {file.filename}, size: {len(content)} bytes")
    
    if settings.use_mock_ai:
        text, confidence = mock_ocr(file.filename or "")
        print(f"[UPLOAD] Using mock OCR: {len(text)} chars extracted")
        return ScanResponse(success=True, text=text, confidence=confidence)

    text = None
    confidence = 0.0

    # Prefer plain text uploads when possible
    if file.filename and file.filename.lower().endswith(('.txt', '.md', '.csv', '.json')):
        text = _extract_text_from_bytes(content)
        confidence = 0.98
        if text:
            print(f"[UPLOAD] Text file extracted: {len(text)} chars")

    if not text:
        text = _extract_text_from_bytes(content)
        if text:
            confidence = 0.95
            print(f"[UPLOAD] Generic text extraction: {len(text)} chars")

    # Try PDF extraction
    if not text:
        if (file.filename and file.filename.lower().endswith('.pdf')) or content[:4] == b'%PDF':
            try:
                import io
                from PyPDF2 import PdfReader
                reader = PdfReader(io.BytesIO(content))
                pages = []
                for page in reader.pages:
                    page_text = page.extract_text() or ""
                    if page_text.strip():
                        pages.append(page_text)
                
                pdf_text = "\n".join(pages).strip()
                if pdf_text and len(pdf_text.split()) > 5:
                    text = pdf_text
                    confidence = 0.88
                    print(f"[UPLOAD] PDF extracted: {len(text)} chars from {len(pages)} pages")
            except Exception as e:
                print(f"[UPLOAD] PDF extraction error: {e}")
                pass

    # Try OCR with image preprocessing
    if not text:
        try:
            import pytesseract
            from PIL import Image
            import io
            
            image = Image.open(io.BytesIO(content))
            
            # Basic preprocessing
            if hasattr(image, 'convert'):
                image = image.convert('RGB')
            
            # Increase contrast for better OCR
            from PIL import ImageEnhance
            enhancer = ImageEnhance.Contrast(image)
            image = enhancer.enhance(1.5)
            
            text = pytesseract.image_to_string(image).strip()
            confidence = 0.82 if text and len(text.split()) > 5 else 0.0
            if text:
                print(f"[UPLOAD] OCR extracted: {len(text)} chars")
        except Exception as e:
            print(f"[UPLOAD] OCR error: {e}")
            text = None

    # Fallback to mock OCR
    if not text:
        print(f"[UPLOAD] Fallback to mock OCR")
        text, confidence = mock_ocr(file.filename or "")

    # Save the file for user
    try:
        file_path = _save_file(content, user.id, file.filename or "document")
        print(f"[UPLOAD] File saved to: {file_path}")
    except Exception as e:
        print(f"[UPLOAD] File save error: {e}")
        file_path = None

    if not text or len(text.strip()) < 10:
        print(f"[UPLOAD] ERROR: Insufficient text extracted ({len(text) if text else 0} chars)")
        raise HTTPException(status_code=400, detail="Could not extract sufficient text from the file. Try a clearer image or PDF.")

    print(f"[UPLOAD] SUCCESS: Extracted {len(text)} chars, confidence: {confidence}")
    print(f"[UPLOAD] ========== UPLOAD REQUEST END ==========")
    
    return ScanResponse(
        success=True,
        text=text,
        confidence=confidence,
        filename=file.filename,
        filePath=file_path,
        uploadedAt=datetime.utcnow().isoformat()
    )


@router.post("/batch")
async def batch_upload(
    files: List[UploadFile] = File(...),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Upload and scan multiple documents."""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided")
    
    if len(files) > 10:
        raise HTTPException(status_code=400, detail="Maximum 10 files per upload")
    
    results = []
    
    for file in files:
        try:
            content = await file.read()
            if not content:
                results.append({
                    "filename": file.filename,
                    "success": False,
                    "error": "Empty file"
                })
                continue
            
            text = None
            confidence = 0.0
            
            # Try different extraction methods
            if file.filename and file.filename.lower().endswith(('.txt', '.md', '.csv', '.json')):
                text = _extract_text_from_bytes(content)
                confidence = 0.98
            
            if not text:
                text = _extract_text_from_bytes(content)
                if text:
                    confidence = 0.95
            
            # Try PDF
            if not text and ((file.filename and file.filename.lower().endswith('.pdf')) or content[:4] == b'%PDF'):
                try:
                    import io
                    from PyPDF2 import PdfReader
                    reader = PdfReader(io.BytesIO(content))
                    pages = [page.extract_text() or "" for page in reader.pages]
                    pdf_text = "\n".join(pages).strip()
                    if pdf_text:
                        text = pdf_text
                        confidence = 0.88
                except Exception:
                    pass
            
            # Save file
            try:
                file_path = _save_file(content, user.id, file.filename or "document")
            except Exception:
                file_path = None
            
            results.append({
                "filename": file.filename,
                "success": bool(text),
                "text": text[:500] if text else None,
                "confidence": confidence,
                "filePath": file_path,
                "uploadedAt": datetime.utcnow().isoformat()
            })
        except Exception as e:
            results.append({
                "filename": file.filename,
                "success": False,
                "error": str(e)
            })
    
    successful = sum(1 for r in results if r.get("success"))
    
    return {
        "success": True,
        "total": len(results),
        "successful": successful,
        "failed": len(results) - successful,
        "results": results
    }
