from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "postgresql://postgres:postgres@localhost:5432/medisense"
    secret_key: str = "change-me-in-production-use-openssl-rand"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 7
    openai_api_key: str = ""
    grok_api_key: str = ""
    grok_api_url: str = "https://api.grok.com/v1/chat/completions"
    grok_model: str = "grok-1"
    use_mock_ai: bool = False
    cors_origins: str = "http://localhost:5173"
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/1"
    smtp_host: str = ""
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from: str = "noreply@medisense.ai"
    google_client_id: str = ""
    google_client_secret: str = ""
    frontend_url: str = "http://localhost:5173"
    cloudinary_url: str = ""

    class Config:
        env_file = ".env"

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
