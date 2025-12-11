import pytesseract
from PIL import Image
import logging

logger = logging.getLogger(__name__)

def extract_text_tesseract(image_path: str) -> str:
    """
    Extract raw text from an image using Tesseract OCR.
    This serves as a secondary validation layer for the LLM.
    """
    try:
        image = Image.open(image_path)
        text = pytesseract.image_to_string(image)
        return text
    except Exception as e:
        logger.error(f"Tesseract extraction failed: {str(e)}")
        return ""
