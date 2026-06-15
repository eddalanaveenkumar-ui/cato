"""Main FastAPI application entrypoint for RetentionOS."""

import os
import logging
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import settings
from app.routers.upload import router as upload_router
from app.routers.projects import router as projects_router
from app.routers.pipeline import router as pipeline_router
from app.routers.assets import router as assets_router
from app.websocket.progress import connection_manager

# Configure logging format
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="RetentionOS API",
    description="Backend API for AI-Powered Video Retention Editor",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all for local dev
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register endpoints routers
app.include_router(upload_router)
app.include_router(projects_router)
app.include_router(pipeline_router)
app.include_router(assets_router)

# Mount project workspaces and output renders directory statically
app.mount("/uploads", StaticFiles(directory=str(settings.project_dir)), name="uploads")
app.mount("/outputs", StaticFiles(directory=str(settings.output_dir)), name="outputs")


@app.get("/api/health")
async def health_check():
    """Verify application health and availability."""
    return {
        "status": "healthy",
        "app": settings.app_name,
        "directories": {
            "uploads": os.path.exists(settings.upload_dir),
            "projects": os.path.exists(settings.project_dir),
            "outputs": os.path.exists(settings.output_dir)
        }
    }


@app.websocket("/ws/pipeline/{project_id}")
async def websocket_progress_endpoint(websocket: WebSocket, project_id: str):
    """WebSocket endpoint to monitor pipeline progress updates."""
    await connection_manager.connect(websocket, project_id)
    try:
        while True:
            # Keep connection alive by waiting for text
            data = await websocket.receive_text()
            logger.debug(f"Received websocket ping: {data}")
    except WebSocketDisconnect:
        connection_manager.disconnect(websocket, project_id)
    except Exception as e:
        logger.warning(f"Error on WebSocket connection {project_id}: {e}")
        connection_manager.disconnect(websocket, project_id)
