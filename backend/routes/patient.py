from fastapi import APIRouter, Depends, HTTPException, Header
from backend.database.mongodb import patient_collection, predictions_collection
from backend.config import SECRET_KEY
from jose import jwt
from typing import Optional

router = APIRouter()

def get_current_user(authorization: Optional[str] = Header(None)):
    """Extract user from Authorization header Bearer token"""
    if not authorization:
        raise HTTPException(401, "Authorization header required")
    try:
        scheme, token = authorization.split()
        if scheme.lower() != "bearer":
            raise HTTPException(401, "Invalid authentication scheme")
        payload = jwt.decode(token, SECRET_KEY, algorithms=["HS256"])
        user_email = payload.get("sub")
        if not user_email:
            raise HTTPException(401, "Invalid token payload")
        return user_email
    except ValueError:
        raise HTTPException(401, "Invalid authorization header format")
    except Exception:
        raise HTTPException(401, "Invalid token")

@router.get("/dashboard")
def patient_dashboard():
    return {
        "message": "Patient dashboard",
        "status": "connected"
    }

@router.get("/profile")
def patient_profile(authorization: Optional[str] = Header(None)):
    """Get patient profile"""
    try:
        user_email = get_current_user(authorization)
        user = patient_collection.find_one({"email": user_email})
        if user:
            return {
                "name": user.get("name"),
                "email": user.get("email")
            }
        return {"error": "User not found"}
    except:
        return {"error": "Unauthorized"}

@router.get("/history")
def patient_history(authorization: Optional[str] = Header(None)):
    """Get patient's prediction history"""
    try:
        user_email = get_current_user(authorization)
        predictions = list(predictions_collection.find(
            {"user_id": user_email},
            {"_id": 0}
        ).sort("timestamp", -1))
        return {"predictions": predictions, "count": len(predictions)}
    except Exception as e:
        return {"error": str(e), "predictions": [], "count": 0}

@router.get("/stats")
def patient_stats(authorization: Optional[str] = Header(None)):
    """Get patient's prediction statistics"""
    try:
        user_email = get_current_user(authorization)
        predictions = list(predictions_collection.find({"user_id": user_email}))
        
        if not predictions:
            return {
                "total_predictions": 0,
                "high_risk_count": 0,
                "low_risk_count": 0,
                "average_probability": 0,
                "input_types": {}
            }
        
        high_risk = sum(1 for p in predictions if p.get("prediction") == 1)
        low_risk = sum(1 for p in predictions if p.get("prediction") == 0)
        avg_prob = sum(p.get("probability", 0) for p in predictions) / len(predictions)
        
        input_types = {}
        for p in predictions:
            itype = p.get("input_type", "unknown")
            input_types[itype] = input_types.get(itype, 0) + 1
        
        return {
            "total_predictions": len(predictions),
            "high_risk_count": high_risk,
            "low_risk_count": low_risk,
            "average_probability": round(avg_prob, 3),
            "input_types": input_types
        }
    except Exception as e:
        return {"error": str(e)}

