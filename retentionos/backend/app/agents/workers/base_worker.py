"""Base worker containing shared editing rules and timeline generation logic."""

import logging
from abc import ABC, abstractmethod
from typing import List
from app.models.timeline import (
    TimelineClip, TimelineCaption, TimelineSFX, TimelineTransition, TimelineSegment
)
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.agents.artist import ArtistAgent

logger = logging.getLogger(__name__)


class BaseWorker(ABC):
    """Abstract base worker enforcing high-retention editing rules on segments."""

    def __init__(self, segment_type: str, start_time: float, end_time: float, mode: str):
        self.segment_type = segment_type
        self.start_time = start_time
        self.end_time = end_time
        self.mode = mode
        self.duration = end_time - start_time

    @abstractmethod
    def process(self, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        """Each worker must implement this to return its populated timeline segment."""
        pass

    def apply_visual_change_rule(self, base_clips: List[TimelineClip]) -> List[TimelineClip]:
        """Rule: Ensure a visual change (crop, zoom, cut) occurs every 2-5 seconds."""
        adjusted_clips = []
        for clip in base_clips:
            clip_dur = clip.timeline_end - clip.timeline_start
            
            # If visual stays the same for more than 4 seconds, split it and apply simulated zoom
            if clip_dur > 4.0:
                current_t = clip.timeline_start
                step = 3.0 # Zoom change frequency
                zoom_in = True
                
                while current_t < clip.timeline_end:
                    step_end = min(current_t + step, clip.timeline_end)
                    label = f"{clip.label} (Zoom In)" if zoom_in else f"{clip.label} (Zoom Out)"
                    
                    adjusted_clips.append(TimelineClip(
                        id=f"{clip.id}_split_{current_t:.2f}",
                        type=clip.type,
                        start=clip.start + (current_t - clip.timeline_start),
                        end=clip.start + (step_end - clip.timeline_start),
                        timeline_start=current_t,
                        timeline_end=step_end,
                        source=clip.source,
                        label=label
                    ))
                    current_t = step_end
                    zoom_in = not zoom_in
            else:
                adjusted_clips.append(clip)
                
        return adjusted_clips

    def apply_caption_rule(self, words: List[TranscriptWord]) -> List[TimelineCaption]:
        """Rule: Captions must be max 4 words per line. Highlight numbers/emotions."""
        captions = []
        if not words:
            return captions

        # Group words into short caption sentences (max 4 words)
        chunk_size = 3 if self.mode == 'short' else 4
        words_chunks = [words[i:i + chunk_size] for i in range(0, len(words), chunk_size)]
        
        highlight_keywords = ["money", "cash", "growth", "revenue", "fail", "success", "ai", "free", "warning", "reveal", "secret", "bug", "crash", "danger", "oops"]

        for idx, chunk in enumerate(words_chunks):
            text = " ".join([w.word for w in chunk])
            start = chunk[0].start
            end = chunk[-1].end
            
            # Find words to highlight
            highlights = []
            for w in chunk:
                # Highlight if it contains numbers or money symbols or is in keywords list
                word_clean = w.word.strip(".,!?$%()").lower()
                if (any(c.isdigit() for c in word_clean) or 
                    any(sym in word_clean for sym in ["$", "€", "£", "%"]) or 
                    word_clean in highlight_keywords):
                    highlights.append(w.word)

            captions.append(TimelineCaption(
                id=f"cap_{idx}_{start:.2f}",
                text=text,
                start=start,
                end=end,
                highlight_words=highlights,
                style="hook" if self.segment_type == "Hook" else "default"
            ))

        return captions

    def apply_transition_rule(self, start: float, end: float) -> List[TimelineTransition]:
        """Rule: Default to hard cut. Apply transition at topic segment boundaries."""
        transitions = []
        # Put whip_pan or zoom transition at the very beginning of the segment
        transitions.append(TimelineTransition(
            id=f"trans_{start:.2f}",
            type="zoom" if self.segment_type in ["Hook", "Result", "Reveal"] else "whip_pan",
            start=start,
            duration=0.5
        ))
        return transitions

    def apply_mini_hook(self, start: float, end: float, words: List[TranscriptWord]) -> List[TimelineCaption]:
        """Rule: Every 20-40 seconds, insert pattern captions like 'Here's the crazy part...'"""
        mini_hooks = []
        duration = end - start
        
        if duration > 25.0:
            hook_text = "Here's the crazy part..."
            hook_time = start + (duration * 0.6) # 60% through the segment
            
            mini_hooks.append(TimelineCaption(
                id=f"minihook_{hook_time:.2f}",
                text=hook_text,
                start=hook_time,
                end=hook_time + 2.0,
                highlight_words=["crazy", "part"],
                style="highlight"
            ))
            
        return mini_hooks

    def build_base_segment(self, video_path: str, transcript: List[TranscriptWord], vision: List[VisionFrame], artist: ArtistAgent) -> TimelineSegment:
        """Helper to orchestrate standard visual, audio, caption rules on a segment."""
        # 1. Base video clip
        base_clip = TimelineClip(
            id=f"base_{self.segment_type}_{self.start_time:.2f}",
            type="video",
            start=self.start_time,
            end=self.end_time,
            timeline_start=self.start_time,
            timeline_end=self.end_time,
            source=video_path,
            label=f"{self.segment_type} (Base Video)"
        )
        
        # 2. Apply Visual Change Rule (crop/zoom/splits)
        clips = self.apply_visual_change_rule([base_clip])
        
        # 3. Apply B-roll placement rule
        broll_clips = artist.place_broll(self.start_time, self.end_time, transcript, vision)
        clips.extend(broll_clips)
        
        # 4. Memes reaction placement
        meme_clips = artist.place_memes(self.start_time, self.end_time, transcript, self.mode)
        clips.extend(meme_clips)
        
        # Sort clips by timeline start time
        clips.sort(key=lambda x: x.timeline_start)
        
        # 5. Captions placement
        captions = self.apply_caption_rule(transcript)
        
        # 6. Mini hooks captions
        minihooks = self.apply_mini_hook(self.start_time, self.end_time, transcript)
        captions.extend(minihooks)
        captions.sort(key=lambda x: x.start)
        
        # 7. SFX placement
        sfx = artist.place_sfx(self.start_time, self.end_time, self.segment_type)
        
        # 8. Transitions
        transitions = self.apply_transition_rule(self.start_time, self.end_time)
        
        return TimelineSegment(
            segment_type=self.segment_type,
            start_time=self.start_time,
            end_time=self.end_time,
            clips=clips,
            captions=captions,
            sfx=sfx,
            transitions=transitions
        )
