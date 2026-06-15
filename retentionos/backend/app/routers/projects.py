"""FastAPI project routers for list, get, and delete operations."""

import os
import json
import logging
from typing import List
from fastapi import APIRouter, HTTPException
from app.config import settings
from app.models.project import Project

logger = logging.getLogger(__name__)
router = APIRouter(tags=["projects"])


@router.get("/api/projects", response_model=List[Project])
async def get_projects():
    """List all projects."""
    projects = []
    try:
        # Scan projects dir for JSON configuration files
        files = settings.project_dir.glob("*.json")
        for f in files:
            try:
                with open(f, "r") as pf:
                    data = json.load(pf)
                    projects.append(Project(**data))
            except Exception as pe:
                logger.warning(f"Error reading project file {f}: {pe}")
        # Sort by creation date descending
        projects.sort(key=lambda x: x.created_at, reverse=True)
        return projects
    except Exception as e:
        logger.error(f"Failed to fetch projects list: {e}")
        raise HTTPException(status_code=500, detail="Internal server error fetching projects.")


@router.get("/api/projects/{project_id}", response_model=Project)
async def get_project(project_id: str):
    """Retrieve single project by ID."""
    project_file = settings.project_dir / f"{project_id}.json"
    if not project_file.exists():
        raise HTTPException(status_code=404, detail="Project not found.")
        
    try:
        with open(project_file, "r") as f:
            data = json.load(f)
            return Project(**data)
    except Exception as e:
        logger.error(f"Error loading project {project_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not read project data.")


@router.delete("/api/projects/{project_id}")
async def delete_project(project_id: str):
    """Delete a project and its assets."""
    project_file = settings.project_dir / f"{project_id}.json"
    if not project_file.exists():
        raise HTTPException(status_code=404, detail="Project not found.")
        
    try:
        # Remove metadata JSON
        project_file.unlink()
        
        # Remove project workspace directory
        project_workspace = settings.project_dir / project_id
        if project_workspace.exists():
            import shutil
            shutil.rmtree(project_workspace)
            
        # Remove upload assets directory if exists
        upload_workspace = settings.upload_dir / project_id
        if upload_workspace.exists():
            import shutil
            shutil.rmtree(upload_workspace)
            
        logger.info(f"Deleted project {project_id} completely.")
        return {"status": "success", "message": f"Project {project_id} deleted."}
    except Exception as e:
        logger.error(f"Error deleting project {project_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to delete project files.")
