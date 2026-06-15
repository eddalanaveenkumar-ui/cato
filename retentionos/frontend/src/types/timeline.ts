export interface TimelineClip {
  id: string;
  type: 'video' | 'broll' | 'meme' | 'graphic';
  start: number;
  end: number;
  timeline_start: number;
  timeline_end: number;
  source: string;
  label: string;
}

export interface TimelineCaption {
  id: string;
  text: string;
  start: number;
  end: number;
  highlight_words: string[];
  style: string;
}

export interface TimelineSFX {
  id: string;
  name: string;
  start: number;
  duration: number;
  volume: number;
}

export interface TimelineTransition {
  id: string;
  type: 'cut' | 'fade' | 'zoom' | 'whip_pan' | 'flash' | 'blur';
  start: number;
  duration: number;
}

export interface TimelineSegment {
  segment_type: string;
  start_time: number;
  end_time: number;
  clips: TimelineClip[];
  captions: TimelineCaption[];
  sfx: TimelineSFX[];
  transitions: TimelineTransition[];
}

export interface Timeline {
  project_id: string;
  segments: TimelineSegment[];
  total_duration: number;
  retention_score: number;
}
