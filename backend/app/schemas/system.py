from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str


class ApiStatusResponse(BaseModel):
    service: str
    version: str
    environment: str
    status: str
    timestamp: str
    phase: str
    capabilities: dict[str, bool]
