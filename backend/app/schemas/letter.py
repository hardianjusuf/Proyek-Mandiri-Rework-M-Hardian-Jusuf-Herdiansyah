from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict


class LetterExtractResponse(BaseModel):
    letter_type: str               # "incoming" | "outgoing" | "unknown"
    letter_date: Optional[str] = ""
    received_date: Optional[str] = ""
    letter_number: Optional[str] = ""
    party: Optional[str] = ""
    subject: Optional[str] = ""
    raw_text_preview: Optional[str] = ""


class LetterResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    letter_type: str               # "Surat Masuk" | "Surat Keluar"
    agenda_number: str
    year: str
    archive_name: str
    letter_date: str
    received_date: Optional[str] = None
    letter_number: str
    party: str
    subject: str
    filename: str
    file_size: int
    is_deleted: bool
    uploaded_by: int
    created_at: datetime