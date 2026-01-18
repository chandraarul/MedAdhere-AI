from pymongo import MongoClient
import os

MONGO_URL = os.getenv("MONGO_URL", "mongodb://localhost:27017")

client = MongoClient(MONGO_URL)
db = client["pongal_db"]

patient_collection = db["patients"]
doctor_collection = db["doctors"]
prediction_collection = db["predictions"]
predictions_collection = prediction_collection  

uploads_collection = db["uploads"]