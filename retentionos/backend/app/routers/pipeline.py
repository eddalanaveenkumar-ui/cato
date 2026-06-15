"""Pipeline execution endpoints for starting, stopping, and inspecting pipeline products."""

import logging
import json
from fastapi import APIRouter, BackgroundTasks, HTTPException
from app.config import settings
from app.pipeline.orchestrator import PipelineOrchestrator

logger = logging.getLogger(__name__)
router = APIRouter(tags=["pipeline"])


@router.post("/api/pipeline/{project_id}/start")
async def start_pipeline(project_id: str, background_tasks: BackgroundTasks):
    """Trigger background execution of the full pipeline orchestrator."""
    project_file = settings.project_dir / f"{project_id}.json"
    if not project_file.exists():
        raise HTTPException(status_code=404, detail="Project not found.")

    try:
        orchestrator = PipelineOrchestrator(project_id)
        background_tasks.add_task(orchestrator.run)
        logger.info(f"Asynchronous pipeline execution started for project {project_id}")
        return {"status": "started", "message": f"Processing started for project {project_id}."}
    except Exception as e:
        logger.error(f"Failed to start pipeline: {e}")
        raise HTTPException(status_code=500, detail=f"Could not start editing pipeline: {str(e)}")


@router.get("/api/pipeline/{project_id}/timeline")
async def get_timeline(project_id: str):
    """Retrieve timeline structure if generated."""
    timeline_file = settings.project_dir / project_id / "timeline.json"
    if not timeline_file.exists():
        raise HTTPException(status_code=404, detail="Timeline has not been generated for this project yet.")
        
    try:
        with open(timeline_file, "r") as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Error loading timeline for {project_id}: {e}")
        raise HTTPException(status_code=500, detail="Failed to read timeline file.")


@router.get("/api/pipeline/{project_id}/transcript")
async def get_transcript(project_id: str):
    """Retrieve transcription words list if generated."""
    transcript_file = settings.project_dir / project_id / "transcript.json"
    if not transcript_file.exists():
        raise HTTPException(status_code=404, detail="Transcript has not been generated yet.")
        
    try:
        with open(transcript_file, "r") as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Error loading transcript: {e}")
        raise HTTPException(status_code=500, detail="Failed to read transcript data.")


@router.get("/api/pipeline/{project_id}/vision")
async def get_vision(project_id: str):
    """Retrieve vision frames list if generated."""
    vision_file = settings.project_dir / project_id / "vision.json"
    if not vision_file.exists():
        raise HTTPException(status_code=404, detail="Vision analysis data has not been generated yet.")
        
    try:
        with open(vision_file, "r") as f:
            return json.load(f)
    except Exception as e:
        logger.error(f"Error loading vision: {e}")
        raise HTTPException(status_code=500, detail="Failed to read vision analysis file.")
