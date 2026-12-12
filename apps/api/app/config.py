from __future__ import annotations

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/udp"
    jwt_secret: str = "dev-insecure-change-me"
    access_token_minutes: int = 60 * 24 * 7
    # Comma separated list of allowed browser origins, e.g. https://my-app.vercel.app
    cors_origins: str = "http://localhost:3000"
    # Optional regex for extra origins, e.g. Vercel preview deployments
    cors_origin_regex: str | None = None
    # Number of demo thermostat instances created in every new workspace
    demo_instance_count: int = 5
    # If both are set, `python -m app.seed` (and startup) ensures this account exists
    demo_user_email: str | None = None
    demo_user_password: str | None = None
    run_migrations_on_start: bool = False
    environment: str = "development"

    @field_validator("database_url")
    @classmethod
    def _normalise_db_url(cls, v: str) -> str:
        # Render/Railway hand out postgres:// or postgresql:// URLs; use psycopg 3.
        if v.startswith("postgres://"):
            v = "postgresql://" + v[len("postgres://") :]
        if v.startswith("postgresql://"):
            v = "postgresql+psycopg://" + v[len("postgresql://") :]
        return v

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
