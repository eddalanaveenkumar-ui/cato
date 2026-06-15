"""WebSocket connection manager for real-time progress tracking."""

import json
import logging
from typing import Dict, List
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages active WebSocket connections for progress tracking."""
    
    def __init__(self):
        # Maps project_id to list of active WebSockets
        self.active_connections: Dict[str, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, project_id: str):
        """Register a new WebSocket connection."""
        await websocket.accept()
        if project_id not in self.active_connections:
            self.active_connections[project_id] = []
        self.active_connections[project_id].append(websocket)
        logger.info(f"WebSocket client connected to project {project_id}")

    def disconnect(self, websocket: WebSocket, project_id: str):
        """Unregister a WebSocket connection."""
        if project_id in self.active_connections:
            if websocket in self.active_connections[project_id]:
                self.active_connections[project_id].remove(websocket)
            if not self.active_connections[project_id]:
                del self.active_connections[project_id]
        logger.info(f"WebSocket client disconnected from project {project_id}")

    async def send_progress(self, project_id: str, stage: str, progress: float, message: str, data: dict = None):
        """Send a progress update to all active connections for a project."""
        if project_id not in self.active_connections:
            return

        payload = {
            "type": "stage_update",
            "stage": stage,
            "progress": progress,
            "message": message,
            "data": data or {}
        }
        
        dead_connections = []
        for connection in self.active_connections[project_id]:
            try:
                await connection.send_text(json.dumps(payload))
            except Exception as e:
                logger.warning(f"Error sending progress update: {e}")
                dead_connections.append(connection)
                
        # Clean up any dead connections
        for connection in dead_connections:
            self.disconnect(connection, project_id)


# Global connection manager instance
connection_manager = ConnectionManager()
