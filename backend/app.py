from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routes import auth, patient, doctor, prediction

app = FastAPI(title="Medication Adherence API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routes
app.include_router(auth.router, prefix="/auth", tags=["Auth"])
app.include_router(patient.router, prefix="/patient", tags=["Patient"])
app.include_router(doctor.router, prefix="/doctor", tags=["Doctor"])
app.include_router(prediction.router, prefix="/predict", tags=["Prediction"])

@app.get("/")
def root():
    return {"status": "Backend running"}
