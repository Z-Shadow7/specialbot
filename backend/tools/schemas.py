from pydantic import BaseModel
from typing import Optional


class TextToImageRequest(BaseModel):
    prompt: str


class ImageToImageRequest(BaseModel):
    prompt: str
    image_path: str