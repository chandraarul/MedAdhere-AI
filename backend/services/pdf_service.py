import PyPDF2
import io
from typing import List, Dict, Any
import re

def extract_text_from_pdf(file_content: bytes) -> str:
    """Extract text from PDF file with error handling"""
    if not file_content or len(file_content) < 100:
        raise ValueError("PDF file is empty or corrupted (too small)")
    
    try:
        pdf_file = io.BytesIO(file_content)
        pdf_reader = PyPDF2.PdfReader(pdf_file)
        
        # Check if PDF has pages
        if not pdf_reader.pages:
            raise ValueError("PDF file has no pages")
        
        text = ""
        pages_with_text = 0
        
        # Extract text with per-page error handling
        for page_num, page in enumerate(pdf_reader.pages):
            try:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + " "
                    pages_with_text += 1
            except Exception as page_err:
                # Log but continue with other pages
                continue
        
        if not text or len(text.strip()) < 10:
            raise ValueError("No readable text could be extracted from PDF")
        
        return text
    
    except ValueError:
        raise  # Re-raise ValueError as-is
    except Exception as e:
        raise ValueError(f"Failed to read PDF file: {str(e)}")


def extract_features_from_pdf_text(text: str) -> Dict[str, Any]:
    """
    Extract features from PDF text using regex patterns.
    Looks for patterns like: Age: 45, Gender: Male, etc.
    """
    try:
        features = {}
        
        # Extract age (numbers between 1-120)
        age_match = re.search(r'(?:age|Age)[\s:]*(\d+)', text)
        if age_match:
            features['age'] = int(age_match.group(1))
        
        # Extract gender
        gender_match = re.search(r'(?:gender|Gender|sex|Sex)[\s:]*([MF]|Male|Female|Other)', text, re.IGNORECASE)
        if gender_match:
            gender = gender_match.group(1).lower()
            if gender.startswith('m'):
                features['GENDER'] = 'Male'
            elif gender.startswith('f'):
                features['GENDER'] = 'Female'
            else:
                features['GENDER'] = 'Other'
        
        # Extract disease/condition
        disease_match = re.search(r'(?:disease|Disease|condition|Condition|diagnosis|Diagnosis)[\s:]*([^\n,]+)', text)
        if disease_match:
            features['DISEASE'] = disease_match.group(1).strip()
        
        # Extract cost (currency amounts)
        cost_match = re.search(r'(?:cost|Cost|price|Price|amount|Amount)[\s:]*\$?(\d+(?:\.\d{2})?)', text)
        if cost_match:
            features['TOTALCOST'] = float(cost_match.group(1))
        
        # Extract days/duration
        days_match = re.search(r'(?:days|Days|duration|Duration)[\s:]*(\d+)', text)
        if days_match:
            features['observed_days'] = int(days_match.group(1))
        
        return features
    
    except Exception as e:
        raise ValueError(f"Error extracting features from PDF text: {str(e)}")


def process_pdf_file(file_content: bytes) -> Dict[str, Any]:
    """
    Main function to process PDF file and extract features.
    Returns extracted features dictionary.
    """
    try:
        text = extract_text_from_pdf(file_content)
        features = extract_features_from_pdf_text(text)
        
        # Validate extracted features - allow partial extraction
        # Instead of requiring all fields, just return what we have
        if not features:
            raise ValueError("Could not extract any features from PDF")
        
        return features
    
    except ValueError:
        raise  # Re-raise ValueError with original message
    except Exception as e:
        raise ValueError(f"PDF processing failed: {str(e)}")
