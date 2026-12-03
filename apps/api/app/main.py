from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import (
    Base,
    SessionLocal,
    apply_local_compatibility_migrations,
    engine,
)
from app.linux_lab import router as linux_lab_router, workspace_runtime
from app.routes import router
from app.seed import (
    seed_badges,
    seed_commands,
    seed_initial_content,
    seed_labs,
    seed_learning_levels,
    seed_level_content,
)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(bind=engine)
    apply_local_compatibility_migrations()
    with SessionLocal() as db:
        seed_initial_content(db)
        seed_commands(db)
        seed_learning_levels(db)
        seed_level_content(db)
        seed_labs(db)
        seed_badges(db)
    async with workspace_runtime():
        yield

app = FastAPI(
    title="AutoSec Academy API",
    description="API de la plateforme éducative de cybersécurité automobile.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(linux_lab_router)


@app.get("/health", tags=["system"])
def health_check() -> dict[str, str]:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}


@app.get("/api/v1", tags=["system"])
def api_info() -> dict[str, str]:
    return {
        "name": "AutoSec Academy API",
        "version": "0.1.0",
        "language": "fr",
    }
