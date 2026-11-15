from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.database import (
    Base,
    SessionLocal,
    apply_local_compatibility_migrations,
    engine,
)
from app import models
from app.routes import router
from app.seed import seed_initial_content

app = FastAPI(
    title="AutoSec Academy API",
    description="API de la plateforme éducative de cybersécurité automobile.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
apply_local_compatibility_migrations()
with SessionLocal() as db:
    seed_initial_content(db)
    from app.seed import (
        seed_badges,
        seed_commands,
        seed_labs,
        seed_learning_levels,
        seed_level_content,
    )

    seed_commands(db)
    seed_learning_levels(db)
    seed_level_content(db)
    seed_labs(db)
    seed_badges(db)

app.include_router(router)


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
