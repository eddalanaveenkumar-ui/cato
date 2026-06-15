"""FastAPI upload router for handling source video ingest."""

import os
import uuid
import logging
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, Form, HTTPException
from app.config import settings
from app.models.project import Project, ProjectMode, ProjectStatus
from app.services.ffmpeg_service import FFmpegService

logger = logging.getLogger(__name__)
router = APIRouter(tags=["upload"])
ffmpeg_service = FFmpegService()

ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".avi", ".mkv", ".webm"}
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


@router.post("/api/upload")
async def upload_file(
    file: UploadFile = File(...),
    name: str = Form(...),
    mode: str = Form(...)  # 'long' or 'short'
):
    """Upload raw media and initialize a new project."""
    try:
        # Validate mode
        try:
            proj_mode = ProjectMode(mode)
        except ValueError:
            raise HTTPException(status_code=400, detail="Invalid project mode. Must be 'long' or 'short'")

        # Validate file extension
        ext = os.path.splitext(file.filename)[1].lower()
        is_video = ext in ALLOWED_VIDEO_EXTENSIONS
        is_image = ext in ALLOWED_IMAGE_EXTENSIONS
        
        if not (is_video or is_image):
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported file type. Videos must be: {ALLOWED_VIDEO_EXTENSIONS}, Images: {ALLOWED_IMAGE_EXTENSIONS}"
            )

        # Generate unique project ID
        project_id = str(uuid.uuid4())
        
        # Output paths
        project_dir = settings.project_dir / project_id
        project_dir.mkdir(parents=True, exist_ok=True)
        
        # Save source file
        filename = f"source{ext}"
        saved_file_path = project_dir / filename
        
        with open(saved_file_path, "wb") as buffer:
            shutil_contents = await file.read()
            buffer.write(shutil_contents)
            
        logger.info(f"File saved to {saved_file_path}")

        # Extract metadata and create project thumbnail if it is a video
        thumbnail_url = None
        duration = None
        
        if is_video:
            video_info = ffmpeg_service.get_video_info(str(saved_file_path))
            duration = video_info.get("duration", 0.0)
            
            # Generate thumbnail frame at 1s mark
            thumb_filename = "thumbnail.jpg"
            thumb_path = project_dir / thumb_filename
            success = ffmpeg_service.generate_thumbnail(str(saved_file_path), str(thumb_path), timestamp=1.0)
            if success:
                # Accessible statically via project folder mount
                thumbnail_url = f"/uploads/{project_id}/{thumb_filename}"
                # Move thumbnail file to the accessible upload directory
                public_dir = settings.upload_dir / project_id
                public_dir.mkdir(parents=True, exist_ok=True)
                import shutil
                shutil.copy(str(thumb_path), str(public_dir / thumb_filename))

        # Create project model
        project = Project(
            id=project_id,
            name=name,
            mode=proj_mode,
            status=ProjectStatus.UPLOADING,
            video_file=str(saved_file_path),
            thumbnail=thumbnail_url,
            created_at=datetime.now(),
            updated_at=datetime.now(),
            duration=duration
        )

        # Save project JSON to projects/
        project_file = settings.project_dir / f"{project_id}.json"
        with open(project_file, "w") as f:
            import json
            json.dump(project.model_dump(mode='json'), f, indent=2)

        logger.info(f"Project {project_id} initialized successfully.")
        return project

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error handling upload: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Failed to process upload: {str(e)}")
