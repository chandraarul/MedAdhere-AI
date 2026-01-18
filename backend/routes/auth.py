from fastapi import APIRouter, HTTPException
from backend.database.mongodb import patient_collection, doctor_collection
from backend.services.auth_service import *
from backend.models.patient import Patient
from backend.models.doctor import Doctor

router = APIRouter()

@router.post("/patient/register")
def register_patient(data: Patient):
    if patient_collection.find_one({"email": data.email}):
        raise HTTPException(400, "Patient exists")

    patient_collection.insert_one({
        "name": data.name,
        "email": data.email,
        "password": hash_password(data.password),
        "role": "patient"
    })
    return {"msg": "Patient registered"}

@router.post("/patient/login")
def patient_login(data: dict):
    user = patient_collection.find_one({"email": data["email"]})
    if not user or not verify_password(data["password"], user["password"]):
        raise HTTPException(401, "Invalid credentials")

    token = create_token(user["email"], "patient")
    return {"token": token, "role": "patient", "name": user["name"]}

@router.post("/doctor/register")
def register_doctor(data: Doctor):
    if doctor_collection.find_one({"email": data.email}):
        raise HTTPException(400, "Doctor exists")

    doctor_collection.insert_one({
        "name": data.name,
        "email": data.email,
        "password": hash_password(data.password),
        "specialization": data.specialization,
        "role": "doctor"
    })
    return {"msg": "Doctor registered"}

@router.post("/doctor/login")
def doctor_login(data: dict):
    user = doctor_collection.find_one({"email": data["email"]})
    if not user or not verify_password(data["password"], user["password"]):
        raise HTTPException(401, "Invalid credentials")

    token = create_token(user["email"], "doctor")
    return {"token": token, "role": "doctor", "name": user["name"]}
