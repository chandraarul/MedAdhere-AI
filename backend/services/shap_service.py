# shap_service.py

import shap
import joblib
import pandas as pd

def normalize_gender(value: str):
    if not value:
        return value
    v = value.strip().lower()
    if v in ["female", "f"]:
        return "F"
    if v in ["male", "m"]:
        return "M"
    return value


# Load model & encoders once
model = joblib.load("models/adherence_xgb.pkl")
le_gender = joblib.load("models/le_gender.pkl")
le_disease = joblib.load("models/le_disease.pkl")

# SHAP explainer
explainer = shap.TreeExplainer(model)

FEATURES = ['age', 'GENDER', 'DISEASE', 'TOTALCOST', 'observed_days']

def explain_prediction(data: dict):
    """
    data = { age, GENDER, DISEASE, TOTALCOST, observed_days }
    """
    df = pd.DataFrame([data])
    # Encode categorical features
    df['GENDER'] = df['GENDER'].apply(normalize_gender)
    df['GENDER'] = le_gender.transform(df['GENDER'])
    if df['DISEASE'].iloc[0] not in le_disease.classes_:
        df['DISEASE'] = le_disease.classes_[0]
    df['DISEASE'] = le_disease.transform(df['DISEASE'])


    df = df[FEATURES]

    shap_values = explainer.shap_values(df)
    
    # Original explanation list
    explanation_list = []
    for feature, value in zip(FEATURES, shap_values[0]):
        explanation_list.append({
            "feature": feature,
            "impact": float(value),
            "effect": "increases risk" if value < 0 else "reduces risk"
        })
    # Sort by absolute impact
    explanation_list.sort(key=lambda x: abs(x["impact"]), reverse=True)
    
    # === Wrap for frontend ===
    wrapped = {
        "features": [
            {
                "name": f["feature"],
                "value": f["effect"],  # frontend expects 'value'
                "impact": f["impact"]
            }
            for f in explanation_list
        ]
    }
    return wrapped
