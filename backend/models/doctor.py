from pydantic import BaseModel, EmailStr

class Doctor(BaseModel):
    name: str
    email: EmailStr
    password: str
    specialization: str
