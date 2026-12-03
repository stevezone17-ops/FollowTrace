from fastapi import FastAPI

app = FastAPI(
    title="FollowTrace API",
    version="0.1.0",
    description="Privacy-first Instagram follower analytics API.",
)


@app.get("/health", tags=["Health"])
async def health_check() -> dict[str, str]:
    """Basic liveness probe."""
    return {"status": "ok"}
