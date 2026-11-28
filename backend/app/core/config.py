import os
from typing import List
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    PROJECT_NAME: str = "AI-Native CRM"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True

    # Database
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "postgresql+psycopg://crm_user:crm_password_dev_secure@localhost:5432/crm_db"
    )
    # SQLite fallback for offline unit tests
    TEST_DATABASE_URL: str = "sqlite:///./test_crm.db"

    # Supabase Configuration
    SUPABASE_URL: str = ""
    SUPABASE_ANON_KEY: str = ""
    SUPABASE_SERVICE_ROLE_KEY: str = ""

    # Security & JWT
    JWT_SECRET: str = "super_secret_jwt_key_replace_in_production_min_32_chars"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440
    COOKIE_NAME: str = "ai_crm_token"
    COOKIE_SECURE: bool = False
    COOKIE_SAMESITE: str = "lax"
    ADMIN_INVITE_CODE: str = os.getenv("ADMIN_INVITE_CODE", "CRM-ADMIN")

    # Google Gemini & ADK
    GOOGLE_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.1-flash-lite"
    GEMINI_FALLBACK_MODEL: str = "gemini-flash-lite-latest"
    EMBEDDING_MODEL: str = "gemini-embedding-001"
    EMBEDDING_DIM: int = 768

    # Mock Mode for Deterministic CI & Offline Testing
    MOCK_LLM: bool = False
    ALLOW_FAKE_EMBEDDINGS: bool = False

    @property
    def has_valid_gemini_key(self) -> bool:
        return bool(
            not self.MOCK_LLM
            and self.GOOGLE_API_KEY
            and not self.GOOGLE_API_KEY.startswith("your_")
            and self.GOOGLE_API_KEY != "placeholder"
            and len(self.GOOGLE_API_KEY.strip()) > 10
        )

    # Model Context Protocol
    MCP_SERVER_URL: str = "http://localhost:8001"
    MCP_SERVICE_TOKEN: str = "crm-internal-service-token-dev-secret"

    # Observability (Arize Phoenix)
    PHOENIX_COLLECTOR_ENDPOINT: str = "http://localhost:6006/v1/traces"
    ENABLE_TRACING: bool = False

    # File Uploads
    UPLOADS_DIR: str = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../uploads"))
    MAX_UPLOAD_SIZE_MB: int = 10

    # CORS
    CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:8000",
        "http://127.0.0.1:8000"
    ]
    CORS_ORIGIN_REGEX: str = r"^https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$"

    model_config = SettingsConfigDict(
        env_file=[".env", "../.env", "../../.env"],
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @model_validator(mode="after")
    def validate_jwt_secret_strength(self) -> "Settings":
        """Enforce a non-placeholder, >=32-char JWT_SECRET in production."""
        placeholder = "super_secret_jwt_key_replace_in_production_min_32_chars"
        if self.ENVIRONMENT.lower() == "production":
            if not self.JWT_SECRET or self.JWT_SECRET == placeholder or len(self.JWT_SECRET) < 32:
                raise ValueError(
                    "JWT_SECRET must be replaced with a random >=32-character secret in production."
                )
        return self


settings = Settings()
