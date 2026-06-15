"""Director Agent responsible for mapping segments to workers and merging timelines."""

import logging
from typing import List, Dict, Type
from app.models.timeline import Timeline, TimelineSegment, VideoStructure
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent
from app.agents.workers.base_worker import BaseWorker
from app.agents.workers.hook_worker import HookWorker
from app.agents.workers.problem_worker import ProblemWorker
from app.agents.workers.attempts_worker import AttemptsWorker
from app.agents.workers.discovery_worker import DiscoveryWorker
from app.agents.workers.solution_worker import SolutionWorker
from app.agents.workers.result_worker import ResultWorker
from app.agents.workers.lesson_worker import LessonWorker

logger = logging.getLogger(__name__)


class DirectorAgent:
    """Director Agent that spawns worker editing units and merges their outputs."""

    def __init__(self):
        # Map segment types to appropriate Worker classes
        self.worker_map: Dict[str, Type[BaseWorker]] = {
            "Hook": HookWorker,
            "Problem": ProblemWorker,
            "Question": ProblemWorker,
            "Research": DiscoveryWorker,
            "Evidence": DiscoveryWorker,
            "Reveal": ResultWorker,
            "Verdict": LessonWorker,
            "Setup": ProblemWorker,
            "Attempt": AttemptsWorker,
            "Attempts": AttemptsWorker,
            "Result": ResultWorker,
            "Discovery": DiscoveryWorker,
            "Context": SolutionWorker,
            "Introduction": SolutionWorker,
            "Concept": SolutionWorker,
            "Main Content": SolutionWorker,
            "Climax": DiscoveryWorker,
            "Resolution": ResultWorker,
            "Summary": LessonWorker,
            "Outro": LessonWorker,
            "Lesson": LessonWorker,
            "Content": SolutionWorker,
            "Punchline": ResultWorker
        }

    def create_workers(self, structure: VideoStructure, mode: str) -> List[BaseWorker]:
        """Instantiate workers dynamically based on segment descriptions."""
        workers = []
        for segment in structure.segments:
            worker_class = self.worker_map.get(segment.type, SolutionWorker)
            workers.append(worker_class(
                start_time=segment.start,
                end_time=segment.end,
                mode=mode
            ))
        return workers

    def execute(self, structure: VideoStructure, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent, project_id: str, mode: str) -> Timeline:
        """Run all editing workers on their respective segments and merge into a final Timeline."""
        logger.info(f"Director executing editing pipeline for structure: {structure.structure}")
        workers = self.create_workers(structure, mode)
        segment_outputs = []

        for worker in workers:
            # Filter transcript words and vision frames to the worker's time window
            worker_words = [w for w in transcript if worker.start_time <= w.start < worker.end_time]
            worker_frames = [f for f in vision if worker.start_time <= f.timestamp < worker.end_time]
            
            logger.info(f"Spawning worker unit: {worker.segment_type} ({worker.start_time:.1f}s - {worker.end_time:.1f}s)")
            segment_segment = worker.process(worker_words, worker_frames, artist)
            segment_outputs.append(segment_segment)

        # Merge segment tracks
        timeline = self.merge_segments(segment_outputs, project_id)
        
        # Validate merged outputs
        is_valid = self.validate_timeline(timeline)
        if not is_valid:
            logger.warning("Timeline validation failed (gaps or overlaps detected). Adjusting endpoints.")
            self._correct_timeline_boundaries(timeline)
            
        return timeline

    def merge_segments(self, segment_outputs: List[TimelineSegment], project_id: str) -> Timeline:
        """Combine individual worker outputs and compute total duration/score."""
        total_duration = segment_outputs[-1].end_time if segment_outputs else 0.0
        
        # Calculate retention score based on editing intensity across all segments
        total_clips = sum(len(s.clips) for s in segment_outputs)
        total_sfx = sum(len(s.sfx) for s in segment_outputs)
        total_captions = sum(len(s.captions) for s in segment_outputs)
        
        # Baseline score centered around pacing
        pacing_factor = (total_clips + total_sfx) / max(total_duration, 1)
        base_score = 65.0 + min(pacing_factor * 10, 25.0)
        
        # Adjust based on Hook presence
        hook_present = any(s.segment_type == "Hook" for s in segment_outputs)
        retention_score = min(base_score + (10.0 if hook_present else 0.0), 100.0)

        return Timeline(
            project_id=project_id,
            segments=segment_outputs,
            total_duration=total_duration,
            retention_score=round(retention_score, 1)
        )

    def validate_timeline(self, timeline: Timeline) -> bool:
        """Ensure segments are contiguous with no significant gaps or overlaps."""
        if not timeline.segments:
            return True
            
        current_time = 0.0
        for segment in timeline.segments:
            # Small tolerance for floating point errors
            if abs(segment.start_time - current_time) > 0.05:
                return False
            current_time = segment.end_time
            
        return True

    def _correct_timeline_boundaries(self, timeline: Timeline):
        """Fix gaps or overlaps in timeline segments to ensure clean H.264 exports."""
        if not timeline.segments:
            return
            
        current_time = 0.0
        for segment in timeline.segments:
            segment.start_time = current_time
            # Keep duration same, push end_time
            duration = segment.end_time - segment.start_time
            segment.end_time = current_time + max(duration, 0.1)
            current_time = segment.end_time
            
        timeline.total_duration = current_time
