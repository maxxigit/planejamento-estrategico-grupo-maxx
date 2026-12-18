from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=180)
    company_name: str = Field(..., min_length=2, max_length=200)
    second_company_name: str = ""
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)
    plan_year: int = 2027


class LoginRequest(BaseModel):
    email: str
    password: str


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]
    default_company_id: Optional[int] = None
    default_plan_id: Optional[int] = None


class CompanyCreateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    cnpj: str = ""
    business_model: str = "Serviços B2B"
    is_group_member: bool = True
    plan_year: int = 2027


class PlanCreateRequest(BaseModel):
    company_id: int
    plan_year: int = 2027


class StageSaveRequest(BaseModel):
    data: Dict[str, Any]
    mark_completed: bool = False


class AiQuestionRequest(BaseModel):
    plan_id: int
    stage: Optional[int] = None
    question: str = Field(..., min_length=2, max_length=2000)


class AiCritiqueRequest(BaseModel):
    plan_id: int
