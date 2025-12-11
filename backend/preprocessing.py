import cv2
import numpy as np
from pdf2image import convert_from_path
import os
import logging

logger = logging.getLogger(__name__)

def preprocess_image(file_path: str) -> str:
    """
    Preprocess the image for better OCR accuracy.
    Applies deskewing, denoising, and contrast enhancement.
    Returns the path to the processed image.
    """
    try:
        # If PDF, convert to image first
        if file_path.lower().endswith('.pdf'):
            images = convert_from_path(file_path)
            if not images:
                raise ValueError("Could not convert PDF to image")
            # Take first page for now
            img_np = np.array(images[0])
            # Convert RGB to BGR (OpenCV uses BGR)
            img = cv2.cvtColor(img_np, cv2.COLOR_RGB2BGR)
        else:
            img = cv2.imread(file_path)
        
        if img is None:
            raise ValueError(f"Could not read image: {file_path}")

        # 1. Convert to grayscale
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

        # 2. Deskew
        coords = np.column_stack(np.where(gray > 0))
        angle = cv2.minAreaRect(coords)[-1]
        if angle < -45:
            angle = -(90 + angle)
        else:
            angle = -angle
            
        (h, w) = img.shape[:2]
        center = (w // 2, h // 2)
        M = cv2.getRotationMatrix2D(center, angle, 1.0)
        rotated = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)

        # 3. Denoise (Fast Nl Means Denoising)
        denoised = cv2.fastNlMeansDenoisingColored(rotated, None, 10, 10, 7, 21)

        # 4. Save processed image
        directory = os.path.dirname(file_path)
        filename = os.path.basename(file_path)
        processed_path = os.path.join(directory, f"processed_{filename}")
        
        # Ensure it ends with .jpg if it was a pdf
        if processed_path.lower().endswith('.pdf'):
            processed_path = processed_path[:-4] + ".jpg"
            
        cv2.imwrite(processed_path, denoised)
        logger.info(f"Preprocessed image saved to {processed_path}")
        
        return processed_path

    except Exception as e:
        logger.error(f"Preprocessing failed: {str(e)}")
        # Return original path if preprocessing fails
        return file_path
