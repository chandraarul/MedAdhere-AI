from pydantic import BaseModel, EmailStr

class Patient(BaseModel):
    name: str
    email: EmailStr
    password: str
