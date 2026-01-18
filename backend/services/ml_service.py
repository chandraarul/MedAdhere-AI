import joblib
import pandas as pd

# ADD THIS FUNCTION AT TOP
def normalize_gender(g):
    if not g:
        return "F"
    g = g.strip().lower()
    if g in ["female", "f", "woman", "girl"]:
        return "F"
    if g in ["male", "m", "man", "boy"]:
        return "M"
    return "F"


# Load model & encoders ONCE
model = joblib.load("models/adherence_xgb.pkl")
le_gender = joblib.load("models/le_gender.pkl")
le_disease = joblib.load("models/le_disease.pkl")

def predict_adherence(data: dict):
    df = pd.DataFrame([data])

    # 🔴 FIX HERE
    df["GENDER"] = df["GENDER"].apply(normalize_gender)

    df["GENDER"] = le_gender.transform(df["GENDER"])
    df["DISEASE"] = le_disease.transform(df["DISEASE"])

    pred = model.predict(df)[0]
    prob = model.predict_proba(df)[0][1]

    return {
        "prediction": int(pred),
        "probability": float(prob)
    }
