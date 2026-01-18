from pydantic import BaseModel
from typing import Optional, Dict, Any
from datetime import datetime

class PredictionInput(BaseModel):
    age: int
    GENDER: str
    DISEASE: str
    TOTALCOST: float
    observed_days: int

class Prediction(BaseModel):
    user_id: str
    input_type: str  # "form", "csv", "pdf"
    features: Dict[str, Any]
    prediction: int
    probability: float
    temporal_prediction: Optional[Dict[str, Any]] = None
    explanation: Optional[list] = None
    timestamp: datetime
    filename: Optional[str] = None
