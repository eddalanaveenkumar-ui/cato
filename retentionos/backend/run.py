"""Server run script for starting the FastAPI application."""

import uvicorn
from app.config import settings

if __name__ == "__main__":
    print(f"Starting RetentionOS backend server on {settings.host}:{settings.port}...")
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug
    )
