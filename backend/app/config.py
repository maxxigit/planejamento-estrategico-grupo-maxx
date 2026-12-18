from pydantic_settings import BaseSettings
from typing import Literal


class Settings(BaseSettings):
    APP_NAME: str = "Planejamento Estratégico Grupo Maxx"
    DATABASE_URL: str = "sqlite:///./grupo_maxx_local.db"
    JWT_SECRET: str = "grupo-maxx-super-secret-change-in-production-2027"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 168  # 7 dias
    CORS_ORIGINS: str = "*"

    # Camada de IA plugável: none | ollama | gemini | openai
    AI_PROVIDER: Literal["none", "ollama", "gemini", "openai"] = "none"
    AI_MODEL: str = ""
    AI_API_KEY: str = ""
    OLLAMA_BASE_URL: str = "http://host.docker.internal:11434"

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
