from fastapi import APIRouter, HTTPException, Header
from backend.database.mongodb import doctor_collection, predictions_collection, patient_collection
from backend.config import SECRET_KEY
from jose import jwt
from typing import Optional

def get_current_user(authorization: Optional[str] = Header(None)):
    if not authorization:
        raise HTTPException(401, "Authorization header required")
    try:
        scheme, token = authorization.split()
        if scheme.lower() != 'bearer':
            raise HTTPException(401, "Invalid authentication scheme")
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        user_email = payload.get('sub')
        if not user_email:
            raise HTTPException(401, "Invalid token payload")
        return user_email
    except ValueError:
        raise HTTPException(401, "Invalid authorization header format")
    except Exception:
        raise HTTPException(401, "Invalid token")

router = APIRouter()

@router.get("/dashboard")
def doctor_dashboard():
    return {
        "message": "Doctor dashboard",
        "status": "connected"
    }

@router.get("/patients")
def doctor_patients(authorization: Optional[str] = Header(None)):
    """Get all patients (read-only view)"""
    # Require a valid token
    get_current_user(authorization)
    try:
        patients = list(patient_collection.find({}, {
            "_id": 0,
            "name": 1,
            "email": 1
        }))
        # Attach a small preview of predictions for each patient
        results = []
        for p in patients:
            email = p.get('email')
            preds = list(predictions_collection.find({"user_id": email}, {"_id": 0}).sort("timestamp", -1).limit(10))
            p['predictions'] = preds
            results.append(p)
        return {"patients": results, "count": len(results)}
    except Exception as e:
        return {"error": str(e), "patients": [], "count": 0}

@router.get("/patient/{patient_email}/history")
def patient_prediction_history(patient_email: str, authorization: Optional[str] = Header(None)):
    """Get prediction history for a specific patient"""
    # Require valid token
    get_current_user(authorization)
    try:
        predictions = list(predictions_collection.find(
            {"user_id": patient_email},
            {"_id": 0}
        ).sort("timestamp", -1).limit(100))
        return {"predictions": predictions, "count": len(predictions)}
    except Exception as e:
        return {"error": str(e), "predictions": [], "count": 0}

@router.get("/patient/{patient_email}/stats")
def patient_adherence_stats(patient_email: str, authorization: Optional[str] = Header(None)):
    """Get adherence statistics for a specific patient"""
    # Require valid token
    get_current_user(authorization)
    try:
        predictions = list(predictions_collection.find({"user_id": patient_email}))
        
        if not predictions:
            return {
                "patient_email": patient_email,
                "total_predictions": 0,
                "high_risk_count": 0,
                "low_risk_count": 0,
                "average_probability": 0,
                "risk_trend": []
            }
        
        high_risk = sum(1 for p in predictions if p.get("prediction") == 1)
        low_risk = sum(1 for p in predictions if p.get("prediction") == 0)
        avg_prob = sum(p.get("probability", 0) for p in predictions) / len(predictions)
        
        # Get trend (last 10 predictions)
        recent = sorted(predictions[-10:], key=lambda x: x.get("timestamp", ""))
        risk_trend = [p.get("prediction", 0) for p in recent]
        
        return {
            "patient_email": patient_email,
            "total_predictions": len(predictions),
            "high_risk_count": high_risk,
            "low_risk_count": low_risk,
            "average_probability": round(avg_prob, 3),
            "risk_trend": risk_trend,
            "last_prediction": predictions[-1] if predictions else None
        }
    except Exception as e:
        return {"error": str(e)}

@router.get("/all-predictions")
def all_predictions_summary(authorization: Optional[str] = Header(None)):
    # Require valid token
    get_current_user(authorization)
    
    
    try:
        all_predictions = list(predictions_collection.find({}, {"_id": 0}))
        
        high_risk = sum(1 for p in all_predictions if p.get("prediction") == 1)
        low_risk = sum(1 for p in all_predictions if p.get("prediction") == 0)
        
        input_types = {}
        for p in all_predictions:
            itype = p.get("input_type", "unknown")
            input_types[itype] = input_types.get(itype, 0) + 1
        
        return {
            "total_predictions": len(all_predictions),
            "high_risk_count": high_risk,
            "low_risk_count": low_risk,
            "input_types": input_types
        }
    except Exception as e:
        return {"error": str(e)}
