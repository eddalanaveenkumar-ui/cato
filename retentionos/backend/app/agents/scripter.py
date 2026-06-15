"""Video Scripter Agent for narrative structure classification and segment detection."""

import logging
import httpx
from typing import List
from app.config import settings
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.models.timeline import VideoStructure, VideoStructureSegment

logger = logging.getLogger(__name__)


class VideoScripterAgent:
    """Agent responsible for narrative understanding, structure classification, and story segmentation."""

    def __init__(self):
        self.ollama_url = f"{settings.ollama_base_url}/api/generate"
        self.model = settings.ollama_model

    def build_context(self, transcript: List[TranscriptWord], vision: List[VisionFrame]) -> str:
        """Combine audio transcript and visual details into a text timeline log."""
        log_lines = []
        words_by_sec = {}
        
        # Group words by rounded timestamp for cleaner logs
        for w in transcript:
            sec = int(w.start)
            if sec not in words_by_sec:
                words_by_sec[sec] = []
            words_by_sec[sec].append(w.word)
            
        # Group frames by timestamp
        frames_by_sec = {int(f.timestamp): f for f in vision}
        
        all_seconds = sorted(list(set(list(words_by_sec.keys()) + list(frames_by_sec.keys()))))
        
        for sec in all_seconds:
            words = " ".join(words_by_sec.get(sec, []))
            frame = frames_by_sec.get(sec)
            visual_info = ""
            if frame:
                visual_info = f"[Visual: {frame.scene}, Activity: {frame.activity}, Objects: {', '.join(frame.objects[:3])}]"
            
            log_line = f"[{sec:02d}s] "
            if words:
                log_line += f'Audio: "{words}" '
            if visual_info:
                log_line += visual_info
            log_lines.append(log_line)
            
        return "\n".join(log_lines)

    async def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], mode: str) -> VideoStructure:
        """Main entry point to understand video, classify structure, and output segmented script."""
        context = self.build_context(transcript, vision)
        total_duration = transcript[-1].end if transcript else 30.0

        structures = [
            "Classic Creator", "Fast YouTube", "Documentary", "Challenge", "Transformation",
            "Educational", "Startup Story", "Mistake Story", "Mystery", "Case Study",
            "Product Review", "Comparison", "Storytime", "News", "Motivation",
            "Viral Shorts", "Meme", "Investigation"
        ]

        # Try query Ollama
        try:
            prompt = (
                f"You are the Video Scripter Agent. Analyze this video log:\n\n{context}\n\n"
                f"1. Classify it into one of these structures: {', '.join(structures)}.\n"
                f"2. Break down the video into timestamps corresponding to segments.\n"
                f"Format your output as a JSON block with exactly this schema:\n"
                "{\n"
                '  "title": "A catchy high-retention title",\n'
                '  "structure": "Selected Structure Name",\n'
                '  "segments": [\n'
                '    {"type": "Hook", "start": 0.0, "end": 8.0},\n'
                '    {"type": "Problem", "start": 8.0, "end": 15.0},\n'
                '    {"type": "Attempts", "start": 15.0, "end": 22.0},\n'
                '    {"type": "Solution", "start": 22.0, "end": 28.0},\n'
                '    {"type": "Result", "start": 28.0, "end": 30.0}\n'
                "  ]\n"
                "}\n"
                f"Note: The video total duration is {total_duration:.1f} seconds. Make sure your segments cover [0, {total_duration:.1f}] completely with no gaps.\n"
                "Return ONLY the raw JSON block without markdown formatting."
            )
            
            async with httpx.AsyncClient(timeout=30.0) as client:
                payload = {
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json"
                }
                response = await client.post(self.ollama_url, json=payload)
                if response.status_code == 200:
                    import json
                    data = response.json()
                    response_text = data.get("response", "{}")
                    parsed = json.loads(response_text)
                    
                    segments = [
                        VideoStructureSegment(
                            type=s.get("type", "Solution"),
                            start=float(s.get("start", 0.0)),
                            end=float(s.get("end", total_duration))
                        ) for s in parsed.get("segments", [])
                    ]
                    
                    # Ensure segments cover full timeline
                    if segments:
                        segments[0].start = 0.0
                        segments[-1].end = total_duration
                        
                    return VideoStructure(
                        title=parsed.get("title", "High Retention Masterpiece"),
                        structure=parsed.get("structure", "Classic Creator"),
                        segments=segments
                    )
        except Exception as e:
            logger.warning(f"Ollama script detection failed or not running: {e}. Using heuristic scripter.")

        # Heuristic fallback structure if LLM is offline
        return self._generate_heuristic_structure(transcript, total_duration, mode)

    def _generate_heuristic_structure(self, transcript: List[TranscriptWord], total_duration: float, mode: str) -> VideoStructure:
        """Create structured narrative sections based on video length and mode."""
        logger.info(f"Generating heuristic video script structure (mode: {mode})...")
        
        # Look for keywords in transcript to guess structure
        full_text = " ".join([w.word.lower() for w in transcript])
        
        # Decide structure type
        structure = "Classic Creator"
        if "challenge" in full_text or "try" in full_text:
            structure = "Challenge"
        elif "learn" in full_text or "how to" in full_text or "tutorial" in full_text:
            structure = "Educational"
        elif "investigate" in full_text or "secret" in full_text or "truth" in full_text:
            structure = "Investigation"
        elif mode == "short":
            structure = "Viral Shorts"

        segments = []
        if mode == "short":
            # Short Form: Fast pace, short segments
            segments = [
                VideoStructureSegment(type="Hook", start=0.0, end=min(4.0, total_duration * 0.2)),
                VideoStructureSegment(type="Problem", start=min(4.0, total_duration * 0.2), end=total_duration * 0.5),
                VideoStructureSegment(type="Solution", start=total_duration * 0.5, end=total_duration * 0.85),
                VideoStructureSegment(type="Result", start=total_duration * 0.85, end=total_duration)
            ]
        else:
            # Long Form: Deeper narrative structure
            segments = [
                VideoStructureSegment(type="Hook", start=0.0, end=min(12.0, total_duration * 0.15)),
                VideoStructureSegment(type="Problem", start=min(12.0, total_duration * 0.15), end=total_duration * 0.35),
                VideoStructureSegment(type="Attempts", start=total_duration * 0.35, end=total_duration * 0.6),
                VideoStructureSegment(type="Solution", start=total_duration * 0.6, end=total_duration * 0.85),
                VideoStructureSegment(type="Result", start=total_duration * 0.85, end=total_duration)
            ]

        # Guard against zero or negative duration
        if not segments or total_duration <= 0:
            segments = [VideoStructureSegment(type="Solution", start=0.0, end=max(total_duration, 5.0))]
        else:
            # Adjust endpoints to match exactly
            segments[0].start = 0.0
            for i in range(len(segments) - 1):
                segments[i+1].start = segments[i].end
            segments[-1].end = total_duration

        title = "The Secret to Viral Growth" if mode == "short" else "I Rebuilt An Entire Video Editing Suite From Scratch"
        return VideoStructure(
            title=title,
            structure=structure,
            segments=segments
        )
