from fastapi import APIRouter, File, UploadFile, Depends, HTTPException, Header
from backend.services.ml_service import predict_adherence
from backend.services.lstm_service import predict_lstm
from backend.services.shap_service import explain_prediction
from backend.services.csv_service import process_csv_file, validate_csv_row
from backend.services.pdf_service import process_pdf_file
from backend.database.mongodb import predictions_collection, uploads_collection
from backend.config import SECRET_KEY
from jose import jwt
from datetime import datetime
from typing import Optional

router = APIRouter()

def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization:
        raise HTTPException(401, "Authorization header missing")

    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise HTTPException(401, "Invalid auth scheme")

        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        user_email = payload.get("sub")

        if not user_email:
            raise HTTPException(401, "Invalid token payload")

        return user_email
    except:
        raise HTTPException(401, "Invalid token")

@router.post("/predict")
def predict(payload: dict, authorization: Optional[str] = Header(None)):
    user_email = get_current_user(authorization)

    ml_result = predict_adherence(payload)
    sequence = [1] * min(payload.get('observed_days', 14), 14)
    lstm_result = predict_lstm(sequence)
    shap_result = explain_prediction(payload)

    prediction_doc = {
        "user_id": user_email,
        "input_type": "form",
        "features": payload,
        "prediction": ml_result["prediction"],
        "probability": ml_result["probability"],
        "temporal_prediction": lstm_result,
        "explanation": shap_result,
        "timestamp": datetime.utcnow()
    }

    predictions_collection.insert_one(prediction_doc)

    return {
        "prediction": ml_result,
        "temporal": lstm_result,
        "explanation": shap_result
    }
@router.post("/csv")
async def predict_csv(file: UploadFile = File(...), authorization: Optional[str] = Header(None)):
    """Process CSV file with medication data and make predictions"""
    user_email = get_current_user(authorization)

    # Validate file type and size
    if not file.filename.endswith('.csv'):
        raise HTTPException(400, "File must be a CSV file")
    
    file_content = await file.read()
    
    if len(file_content) == 0:
        raise HTTPException(400, "CSV file is empty")
    
    if len(file_content) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(413, "CSV file is too large (max 10MB)")

    try:
        records = process_csv_file(file_content)
        
        if not records:
            raise HTTPException(400, "No valid records in CSV file")
        
        # Process each record and store predictions
        predictions_made = []
        for record in records:
            try:
                ml_result = predict_adherence(record)
                observed_days = record.get('observed_days', 14)
                sequence = [1] * min(observed_days, 14)
                lstm_result = predict_lstm(sequence)
                shap_result = explain_prediction(record)

                prediction_doc = {
                    "user_id": user_email,
                    "input_type": "csv",
                    "features": record,
                    "prediction": ml_result["prediction"],
                    "probability": ml_result["probability"],
                    "temporal_prediction": lstm_result,
                    "explanation": shap_result,
                    "timestamp": datetime.utcnow()
                }
                
                predictions_collection.insert_one(prediction_doc)
                predictions_made.append(prediction_doc)
            except Exception as e:
                # Log but continue with next record
                continue
        
        if not predictions_made:
            raise HTTPException(400, "Failed to process any records from CSV")
        
        return {
            "success": True,
            "records_processed": len(predictions_made),
            "filename": file.filename,
            "predictions": predictions_made
        }
    
    except ValueError as e:
        raise HTTPException(400, f"CSV processing error: {str(e)}")
    except Exception as e:
        raise HTTPException(500, f"Error processing CSV: {str(e)}")

@router.post("/pdf")
async def predict_pdf(file: UploadFile = File(...), authorization: Optional[str] = Header(None)):
    """Extract features from PDF and make prediction"""
    user_email = get_current_user(authorization)

    # Validate file type and size
    if not file.filename.endswith('.pdf'):
        raise HTTPException(400, "File must be a PDF file")
    
    file_content = await file.read()
    
    if len(file_content) == 0:
        raise HTTPException(400, "PDF file is empty")
    
    if len(file_content) > 10 * 1024 * 1024:  # 10MB limit
        raise HTTPException(413, "PDF file is too large (max 10MB)")

    try:
        extracted_features = process_pdf_file(file_content)
        
        # Ensure required fields have defaults
        features = {
            "age": extracted_features.get("age", 45),
            "GENDER": extracted_features.get("GENDER", "Male"),
            "DISEASE": extracted_features.get("DISEASE", "Unknown"),
            "TOTALCOST": extracted_features.get("TOTALCOST", 1000),
            "observed_days": extracted_features.get("observed_days", 14)
        }
        
        # Make prediction
        ml_result = predict_adherence(features)
        sequence = [1] * min(features.get('observed_days', 14), 14)
        lstm_result = predict_lstm(sequence)
        shap_result = explain_prediction(features)

        prediction_doc = {
            "user_id": user_email,
            "input_type": "pdf",
            "features": features,
            "prediction": ml_result["prediction"],
            "probability": ml_result["probability"],
            "temporal_prediction": lstm_result,
            "explanation": shap_result,
            "timestamp": datetime.utcnow()
        }
        
        predictions_collection.insert_one(prediction_doc)
        
        return {
            "success": True,
            "extracted_features": features,
            "prediction": ml_result,
            "temporal": lstm_result,
            "explanation": shap_result
        }
    
    except ValueError as e:
        raise HTTPException(400, f"PDF processing error: {str(e)}")
    except Exception as e:
        raise HTTPException(500, f"Error processing PDF: {str(e)}")

@router.get("/history")
def get_prediction_history(authorization: Optional[str] = Header(None)):
    """Get user's prediction history"""
    user_email = get_current_user(authorization)
    
    try:
        predictions = list(predictions_collection.find(
            {"user_id": user_email},
            {"_id": 0}
        ).sort("timestamp", -1).limit(100))
        return {"predictions": predictions, "count": len(predictions)}
    except Exception as e:
        return {"error": str(e), "predictions": [], "count": 0}