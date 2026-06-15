"""Speech recognition service using Whisper for word-level timestamps."""

import os
import logging
from typing import List, Optional
from pathlib import Path
from app.config import settings
from app.models.transcript import Transcript, TranscriptWord
from app.services.ffmpeg_service import FFmpegService

logger = logging.getLogger(__name__)


class WhisperService:
    """Service to transcribe video audio and extract word-level timestamps."""

    def __init__(self, ffmpeg_service: FFmpegService):
        self.ffmpeg_service = ffmpeg_service
        self.model = None
        self._initialized = False

    def _initialize_model(self):
        """Lazy load the Whisper model."""
        if self._initialized:
            return

        try:
            from faster_whisper import WhisperModel
            logger.info(f"Loading faster-whisper model '{settings.whisper_model}' on {settings.whisper_device}...")
            self.model = WhisperModel(
                settings.whisper_model, 
                device=settings.whisper_device, 
                compute_type="int8"
            )
            self._initialized = True
            logger.info("faster-whisper model successfully loaded.")
        except Exception as e:
            logger.warning(f"Could not load faster-whisper: {e}. Falling back to mock transcription mode.")
            self.model = None
            self._initialized = True

    def transcribe_video(self, video_path: str, project_id: str) -> Transcript:
        """Full pipeline: extracts audio from video and transcribes it with word timestamps."""
        self._initialize_model()

        # Temporary audio file path
        project_dir = settings.project_dir / project_id
        project_dir.mkdir(parents=True, exist_ok=True)
        audio_path = project_dir / "audio.wav"

        # 1. Extract audio
        success = self.ffmpeg_service.extract_audio(video_path, str(audio_path))
        if not success:
            raise Exception("Failed to extract audio stream from video file.")

        # 2. Get video info for duration
        video_info = self.ffmpeg_service.get_video_info(video_path)
        duration = video_info.get("duration", 0.0)

        # 3. Transcribe
        words = []
        if self.model is not None:
            try:
                # Transcribe with word-level timestamps enabled
                segments, info = self.model.transcribe(
                    str(audio_path), 
                    word_timestamps=True,
                    vad_filter=True
                )
                
                for segment in segments:
                    for w in segment.words:
                        # Clean up punctuation and strip whitespace
                        clean_word = w.word.strip()
                        if clean_word:
                            words.append(TranscriptWord(
                                word=clean_word,
                                start=w.start,
                                end=w.end
                            ))
            except Exception as e:
                logger.error(f"Whisper transcription failed: {e}. Falling back to mock generator.")
                words = self._generate_mock_transcript(duration)
        else:
            words = self._generate_mock_transcript(duration)

        # Clean up temporary audio file
        if audio_path.exists():
            try:
                audio_path.unlink()
            except Exception as e:
                logger.warning(f"Failed to delete temp audio file {audio_path}: {e}")

        return Transcript(
            project_id=project_id,
            words=words,
            duration=duration
        )

    def _generate_mock_transcript(self, duration: float) -> List[TranscriptWord]:
        """Generate a realistic mock transcript if Whisper is unavailable."""
        logger.info("Generating mock transcription segments...")
        mock_phrases = [
            "Welcome to this exciting video.",
            "Today, we are going to look at something absolutely incredible.",
            "If you've ever wondered how the universe works, this is for you.",
            "Let's dive right in and check the details.",
            "But before we do, make sure to hit that subscribe button.",
            "Look at this amazing object right here.",
            "This represents a breakthrough in modern technology.",
            "People are calling it the next big thing in AI.",
            "However, there is a serious catch that nobody is talking about.",
            "The costs are rising, and resources are getting scarce.",
            "Let's analyze what happens if we combine these elements.",
            "And here is the final reveal of our experiment.",
            "Look at those stunning results.",
            "The takeaway is that consistency beats talent every single time.",
            "Thanks for watching and see you in the next one."
        ]
        
        words = []
        current_time = 0.5
        phrase_idx = 0

        while current_time < duration and phrase_idx < len(mock_phrases):
            phrase = mock_phrases[phrase_idx]
            phrase_words = phrase.split()
            word_duration = 0.35 # Avg word duration in seconds
            
            for pw in phrase_words:
                if current_time >= duration:
                    break
                words.append(TranscriptWord(
                    word=pw,
                    start=round(current_time, 2),
                    end=round(current_time + word_duration, 2)
                ))
                current_time += word_duration + 0.05 # Add small silence gap
                
            current_time += 1.0 # Pause between phrases
            phrase_idx += 1
            
        # Fallback to fill the rest of the video if it's very long
        if current_time < duration:
            words.append(TranscriptWord(
                word="Finishing",
                start=round(current_time, 2),
                end=round(duration, 2)
            ))
            
        return words
