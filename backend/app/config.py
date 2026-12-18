from pydantic_settings import BaseSettings
from typing import Literal, Optional
from urllib.parse import quote_plus


class Settings(BaseSettings):
    APP_NAME: str = "Planejamento Estratégico Grupo Maxx"
    DATABASE_URL: str = "sqlite:///./grupo_maxx_local.db"

    # Parâmetros separados para PostgreSQL (evita falha quando a senha contém @, #, %, etc.)
    POSTGRES_HOST: Optional[str] = None
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: Optional[str] = None
    POSTGRES_USER: Optional[str] = None
    POSTGRES_PASSWORD: Optional[str] = None

    JWT_SECRET: str = "grupo-maxx-super-secret-change-in-production-2027"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_HOURS: int = 168  # 7 dias
    CORS_ORIGINS: str = "*"

    # Camada de IA plugável: none | ollama | gemini | openai
    AI_PROVIDER: Literal["none", "ollama", "gemini", "openai"] = "none"
    AI_MODEL: str = ""
    AI_API_KEY: str = ""
    OLLAMA_BASE_URL: str = "http://host.docker.internal:11434"

    @property
    def sqlalchemy_database_url(self) -> str:
        if self.POSTGRES_HOST and self.POSTGRES_USER and self.POSTGRES_DB:
            user = quote_plus(self.POSTGRES_USER)
            pwd = quote_plus(self.POSTGRES_PASSWORD or "")
            return f"postgresql://{user}:{pwd}@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        return self.DATABASE_URL

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
