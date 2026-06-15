"""Artist Agent responsible for searching, ranking, and placing stock assets on the timeline."""

import logging
from typing import List, Optional
from app.models.assets import Asset, AssetType
from app.models.timeline import TimelineClip, TimelineSFX
from app.models.transcript import TranscriptWord
from app.models.vision import VisionFrame
from app.services.asset_service import AssetService

logger = logging.getLogger(__name__)


class ArtistAgent:
    """Agent in charge of searching, scoring, and matching visual/audio assets with story segments."""

    def __init__(self, asset_service: AssetService):
        self.asset_service = asset_service

    def search_assets(self, keywords: List[str], emotion: str, asset_type: AssetType, count: int = 3) -> List[Asset]:
        """Search and rank assets based on keyword matches and emotional tones."""
        candidates = self.asset_service.search(keywords, emotion, asset_type)
        if not candidates and keywords:
            # Try searching with just emotion if keywords return nothing
            candidates = self.asset_service.search([], emotion, asset_type)
        if not candidates:
            # Return general assets of that type
            candidates = [a for a in self.asset_service.assets if a.type == asset_type]
            
        # Score candidates
        scored_candidates = []
        for asset in candidates:
            score = self.score_asset(asset, keywords, emotion)
            scored_candidates.append((asset, score))
            
        scored_candidates.sort(key=lambda x: x[1], reverse=True)
        return [item[0] for item in scored_candidates[:count]]

    def score_asset(self, asset: Asset, context_keywords: List[str], target_emotion: str) -> float:
        """Score asset matching parameters: context (40%), emotion (30%), intensity (20%), relevance (10%)."""
        # 1. Context Match (40%)
        kw_overlap = sum(1 for kw in context_keywords if kw.lower() in [ak.lower() for ak in asset.keywords])
        context_score = min(kw_overlap / max(len(context_keywords), 1), 1.0) * 40.0
        
        # 2. Emotion Match (30%)
        emotion_score = 30.0 if asset.emotion.lower() == target_emotion.lower() else 0.0
        
        # 3. Retention Impact (intensity) (20%)
        retention_score = (asset.intensity / 10.0) * 20.0
        
        # 4. General score
        relevance_score = 10.0
        
        return context_score + emotion_score + retention_score + relevance_score

    def place_broll(self, segment_start: float, segment_end: float, words: List[TranscriptWord], vision_frames: List[VisionFrame]) -> List[TimelineClip]:
        """Place B-Roll clips automatically matching speech topics or visual scenes."""
        clips = []
        duration = segment_end - segment_start
        if duration <= 0:
            return clips
            
        # Determine keywords from transcripts/frames
        keywords = []
        if words:
            keywords += [w.word.lower() for w in words[:15]]
        if vision_frames:
            for vf in vision_frames:
                keywords += [obj.lower() for obj in vf.objects]
                
        # Filter stopwords
        stopwords = {"the", "and", "a", "of", "to", "in", "is", "that", "this", "it", "for", "on", "with", "as", "at"}
        keywords = [kw for kw in keywords if kw not in stopwords and len(kw) > 2]
        
        # Match assets
        candidates = self.search_assets(keywords, "excited", AssetType.B_ROLL)
        if not candidates:
            return clips
            
        # Place B-roll every 3-8 seconds
        current_time = segment_start + 1.0
        broll_idx = 0
        
        while current_time < (segment_end - 1.0):
            asset = candidates[broll_idx % len(candidates)]
            broll_duration = min(asset.duration, 4.0, segment_end - current_time)
            
            if broll_duration < 1.0:
                break
                
            clips.append(TimelineClip(
                id=f"broll_{current_time:.2f}",
                type="broll",
                start=0.0,
                end=broll_duration,
                timeline_start=current_time,
                timeline_end=current_time + broll_duration,
                source=asset.filepath,
                label=asset.name
            ))
            
            current_time += broll_duration + 5.0  # Insert B-Roll spacing (every ~8 seconds)
            broll_idx += 1
            
        return clips

    def place_sfx(self, segment_start: float, segment_end: float, segment_type: str) -> List[TimelineSFX]:
        """Place sound effects to emphasize segment changes or hook attention."""
        sfx_list = []
        duration = segment_end - segment_start
        if duration <= 0:
            return sfx_list
            
        # 1. Whoosh transition sound at segment boundary start
        sfx_list.append(TimelineSFX(
            id=f"sfx_whoosh_{segment_start:.2f}",
            name="Whoosh Transition",
            start=segment_start,
            duration=1.0,
            volume=0.4
        ))
        
        # 2. Add riser/impact depending on segment type
        if segment_type == "Hook":
            sfx_list.append(TimelineSFX(
                id=f"sfx_riser_{segment_start:.2f}",
                name="Tension Riser",
                start=segment_start + 1.0,
                duration=min(5.0, duration - 1.0),
                volume=0.5
            ))
            sfx_list.append(TimelineSFX(
                id=f"sfx_impact_{segment_end:.2f}",
                name="Hook Impact",
                start=max(segment_start, segment_end - 1.0),
                duration=1.5,
                volume=0.7
            ))
        elif segment_type in ["Problem", "Question"]:
            sfx_list.append(TimelineSFX(
                id=f"sfx_tension_{segment_start:.2f}",
                name="Deep Boom",
                start=segment_start + 2.0,
                duration=2.0,
                volume=0.6
            ))
        elif segment_type in ["Result", "Reveal"]:
            sfx_list.append(TimelineSFX(
                id=f"sfx_victory_{segment_start:.2f}",
                name="Chime Victory",
                start=segment_start + 0.5,
                duration=2.0,
                volume=0.8
            ))
            
        return sfx_list

    def place_memes(self, segment_start: float, segment_end: float, words: List[TranscriptWord], mode: str) -> List[TimelineClip]:
        """Detect failure/confusion moments and place matching reaction memes."""
        clips = []
        duration = segment_end - segment_start
        if duration <= 0:
            return clips
            
        # Scan words for emotional prompts
        full_text = " ".join([w.word.lower() for w in words])
        
        meme_type = None
        meme_time = segment_start + (duration / 2.0)
        
        if any(w in full_text for w in ["fail", "error", "bug", "wrong", "broke", "crash", "mistake"]):
            meme_type = "fail"
        elif any(w in full_text for w in ["what", "why", "how", "confuse", "lost", "stuck"]):
            meme_type = "confusion"
        elif any(w in full_text for w in ["victory", "success", "yes", "win", "amazing", "finally"]):
            meme_type = "success"
            
        if meme_type:
            keywords = ["failure"] if meme_type == "fail" else (["confusion"] if meme_type == "confusion" else ["success"])
            candidates = self.search_assets(keywords, "sad" if meme_type == "fail" else ("confused" if meme_type == "confusion" else "excited"), AssetType.MEME)
            
            if candidates:
                asset = candidates[0]
                meme_duration = min(asset.duration, 3.0, segment_end - meme_time)
                if meme_duration >= 1.0:
                    clips.append(TimelineClip(
                        id=f"meme_{meme_time:.2f}",
                        type="meme",
                        start=0.0,
                        end=meme_duration,
                        timeline_start=meme_time,
                        timeline_end=meme_time + meme_duration,
                        source=asset.filepath,
                        label=asset.name
                    ))
                    
        return clips
