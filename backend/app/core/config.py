from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    SECRET_KEY: str = "dev-secret-key-minimum-32-characters-long-change-in-prod"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    DATABASE_URL: str = "sqlite:///./compliance_copilot.db"
    GEMINI_API_KEY: Optional[str] = "AIzaSyAqf01IqAD2jBayDKHzj6h6ntc_J1HSaC8"
    FULLY_COMPLIANT_THRESHOLD: float = 0.85
    PARTIALLY_COMPLIANT_THRESHOLD: float = 0.65
    MAX_FILE_SIZE_MB: int = 50
    UPLOAD_DIR: str = "./uploads"

    model_config = {"env_file": ".env", "extra": "ignore"}


settings = Settings()
