"""Project models for RetentionOS."""

from datetime import datetime
from enum import Enum
from typing import Optional

from pydantic import BaseModel


class ProjectMode(str, Enum):
    """Video project mode."""
    LONG = 'long'
    SHORT = 'short'


class ProjectStatus(str, Enum):
    """Project processing status."""
    UPLOADING = 'uploading'
    PROCESSING = 'processing'
    ANALYZING = 'analyzing'
    EDITING = 'editing'
    RENDERING = 'rendering'
    COMPLETE = 'complete'
    ERROR = 'error'


class Project(BaseModel):
    """Full project model."""
    id: str
    name: str
    mode: ProjectMode
    status: ProjectStatus
    video_file: str
    thumbnail: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    duration: Optional[float] = None
    retention_score: Optional[float] = None
    output_file: Optional[str] = None


class ProjectCreate(BaseModel):
    """Request model for creating a new project."""
    name: str
    mode: ProjectMode
