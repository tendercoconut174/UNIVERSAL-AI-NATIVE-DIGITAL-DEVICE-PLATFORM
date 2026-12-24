from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import get_settings
from .routers import auth, blueprints, clone, device_link, instances, looks, meta, rehearsals

log = logging.getLogger("udp")


def _run_migrations() -> None:
    from pathlib import Path

    from alembic import command
    from alembic.config import Config

    cfg = Config(str(Path(__file__).resolve().parent.parent / "alembic.ini"))
    command.upgrade(cfg, "head")


@asynccontextmanager
async def lifespan(app: FastAPI):
    s = get_settings()
    if s.environment == "production" and s.jwt_secret == "dev-insecure-change-me":
        raise RuntimeError("Set JWT_SECRET to a long random value in production")
    if s.run_migrations_on_start:
        _run_migrations()
    from .seed import ensure_demo_user

    log.warning(ensure_demo_user())
    yield


def create_app() -> FastAPI:
    s = get_settings()
    app = FastAPI(
        title="Universal Digital Device Platform API",
        version="0.1.0",
        description="Rehearse a change on a throwaway copy of a device before making it for real. Also serves the device lab: blueprints, instances and the virtual device runtime.",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=s.cors_origin_list,
        allow_origin_regex=s.cors_origin_regex,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["Content-Disposition"],
    )
    for r in (meta.router, auth.router, blueprints.router, instances.router, device_link.router, clone.router, looks.router, rehearsals.router, rehearsals.device_router):
        app.include_router(r, prefix="/api")

    @app.get("/", include_in_schema=False)
    def root():
        return {"name": "Universal Digital Device Platform API", "docs": "/docs", "health": "/api/health"}

    return app


app = create_app()
