# Skema Pydantic untuk response metadata dokumen pengetahuan (AD/ART & Pedoman Administrasi).

from datetime import datetime
from typing import Literal

from pydantic import BaseModel

DocumentCategory = Literal["ad_art", "administration"]


class DocumentResponse(BaseModel):
    id: int
    title: str
    category: DocumentCategory
    filename: str
    file_size: int
    version: int
    is_active: bool
    uploaded_by: int
    created_at: datetime

    model_config = {"from_attributes": True}
    