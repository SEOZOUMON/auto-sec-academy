from fastapi import FastAPI

app = FastAPI(
    title="AutoSec Academy API",
    description="API de la plateforme éducative de cybersécurité automobile.",
    version="0.1.0",
)


@app.get("/health", tags=["system"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/v1", tags=["system"])
def api_info() -> dict[str, str]:
    return {
        "name": "AutoSec Academy API",
        "version": "0.1.0",
        "language": "fr",
    }
