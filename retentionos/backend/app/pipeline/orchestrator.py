"""Full pipeline orchestrator to coordinate services, agents, and WebSockets."""

import os
import json
import logging
import asyncio
from datetime import datetime
from pathlib import Path
from app.config import settings
from app.models.project import Project, ProjectStatus
from app.models.timeline import Timeline
from app.services.ffmpeg_service import FFmpegService
from app.services.whisper_service import WhisperService
from app.services.vision_service import VisionService
from app.services.asset_service import AssetService
from app.agents.scripter import VideoScripterAgent
from app.agents.artist import ArtistAgent
from app.agents.director import DirectorAgent
from app.pipeline.renderer import TimelineRenderer
from app.websocket.progress import connection_manager

logger = logging.getLogger(__name__)


class PipelineOrchestrator:
    """Manages full video processing pipeline lifecycle."""

    def __init__(self, project_id: str):
        self.project_id = project_id
        self.project_file = settings.project_dir / f"{project_id}.json"
        
        # Services
        self.ffmpeg_service = FFmpegService()
        self.whisper_service = WhisperService(self.ffmpeg_service)
        self.vision_service = VisionService(self.ffmpeg_service)
        self.asset_service = AssetService()
        
        # Agents
        self.scripter = VideoScripterAgent()
        self.artist = ArtistAgent(self.asset_service)
        self.director = DirectorAgent()
        
        # Render
        self.renderer = TimelineRenderer(self.ffmpeg_service)

    def _load_project(self) -> Project:
        """Load project config from disk."""
        if not self.project_file.exists():
            raise FileNotFoundError(f"Project configuration file not found: {self.project_file}")
        with open(self.project_file, "r") as f:
            data = json.load(f)
            return Project(**data)

    def _save_project(self, project: Project):
        """Save project state to disk."""
        project.updated_at = datetime.now()
        with open(self.project_file, "w") as f:
            json.dump(project.model_dump(mode='json'), f, indent=2)

    async def run(self):
        """Execute all steps in the RetentionOS editing pipeline."""
        project = self._load_project()
        
        try:
            # Check source video file exists
            source_video = project.video_file
            if not os.path.exists(source_video):
                raise FileNotFoundError(f"Source video file not found at {source_video}")

            # Step 1: Audio extraction & Whisper transcription
            logger.info("Starting Audio extraction and Whisper transcription...")
            project.status = ProjectStatus.PROCESSING
            self._save_project(project)
            await connection_manager.send_progress(self.project_id, "transcribing", 10.0, "Extracting audio and starting Whisper transcription...")
            
            # Run Whisper transcription (CPU-bound / Thread pool recommended, wrapping in executor)
            loop = asyncio.get_event_loop()
            transcript = await loop.run_in_executor(
                None, 
                self.whisper_service.transcribe_video, 
                source_video, 
                self.project_id
            )
            
            # Save transcript
            transcript_file = settings.project_dir / self.project_id / "transcript.json"
            transcript_file.parent.mkdir(parents=True, exist_ok=True)
            with open(transcript_file, "w") as f:
                json.dump(transcript.model_dump(), f, indent=2)
                
            await connection_manager.send_progress(self.project_id, "transcribing", 30.0, "Whisper transcription complete! Captured word-level timestamps.")

            # Step 2: Vision frame extraction & analysis
            logger.info("Starting Vision frame extraction and analysis...")
            project.status = ProjectStatus.ANALYZING
            self._save_project(project)
            await connection_manager.send_progress(self.project_id, "vision", 40.0, "Analyzing frames with Qwen2.5-VL...")
            
            vision_analysis = await self.vision_service.analyze_video(source_video, self.project_id, fps=0.5)
            
            # Save vision results
            vision_file = settings.project_dir / self.project_id / "vision.json"
            with open(vision_file, "w") as f:
                json.dump(vision_analysis.model_dump(), f, indent=2)
                
            await connection_manager.send_progress(self.project_id, "vision", 60.0, "Vision analysis complete! Identified objects, people, scenes.")

            # Step 3: Video Scripter Agent
            logger.info("Executing Scripter Agent...")
            project.status = ProjectStatus.EDITING
            self._save_project(project)
            await connection_manager.send_progress(self.project_id, "scripting", 70.0, "Scripter Agent analyzing context structure...")
            
            structure = await self.scripter.process(transcript.words, vision_analysis.frames, project.mode.value)
            
            # Save structure
            structure_file = settings.project_dir / self.project_id / "structure.json"
            with open(structure_file, "w") as f:
                json.dump(structure.model_dump(), f, indent=2)
                
            await connection_manager.send_progress(self.project_id, "scripting", 75.0, f"Detected structure: {structure.structure}. Spawned story sections.")

            # Step 4: Director Agent & Workers
            logger.info("Director Agent spawning worker units...")
            await connection_manager.send_progress(self.project_id, "editing", 80.0, "Director Agent spawning workers to apply retention rules...")
            
            timeline = self.director.execute(
                structure=structure,
                transcript=transcript.words,
                vision=vision_analysis.frames,
                artist=self.artist,
                project_id=self.project_id,
                mode=project.mode.value
            )
            
            # Save timeline
            timeline_file = settings.project_dir / self.project_id / "timeline.json"
            with open(timeline_file, "w") as f:
                json.dump(timeline.model_dump(), f, indent=2)
                
            await connection_manager.send_progress(self.project_id, "editing", 85.0, "Director merged segment edits into final multi-track timeline.")

            # Step 5: Render
            logger.info("TimelineRenderer rendering final output file...")
            project.status = ProjectStatus.RENDERING
            self._save_project(project)
            await connection_manager.send_progress(self.project_id, "rendering", 90.0, "FFmpeg rendering final output video with effects, graphics, and audio...")
            
            output_video_filename = f"render_{self.project_id}.mp4"
            output_path = settings.output_dir / output_video_filename
            
            render_success = await loop.run_in_executor(
                None,
                self.renderer.render,
                self.project_id,
                timeline,
                source_video,
                str(output_path)
            )
            
            if not render_success:
                raise Exception("FFmpeg renderer failed to render final timeline tracks.")

            # Finalize project status
            project.status = ProjectStatus.COMPLETE
            project.retention_score = timeline.retention_score
            project.duration = timeline.total_duration
            project.output_file = f"/outputs/{output_video_filename}"
            self._save_project(project)
            
            await connection_manager.send_progress(self.project_id, "complete", 100.0, "Processing complete! Retention edited video rendered successfully.", {
                "retention_score": timeline.retention_score,
                "output_file": project.output_file,
                "duration": timeline.total_duration
            })
            
            logger.info(f"Project {self.project_id} complete! Output saved to {output_path}")

        except Exception as e:
            logger.error(f"Error executing orchestrator on project {self.project_id}: {e}", exc_info=True)
            project.status = ProjectStatus.ERROR
            self._save_project(project)
            await connection_manager.send_progress(self.project_id, "error", 0.0, f"Error failed: {str(e)}")
        finally:
            await self.vision_service.close()
