import re
import os
from openai import OpenAI

FILLER_PATTERN = re.compile(
    r'\b(えー+|あー+|えっと+|うー+ん|まあ+|なんか|あの+|ね+ー*|う+ん|そのー*|ちょっと待って|ふー+ん)\b',
    re.IGNORECASE
)

def transcribe(wav_path: str) -> list[dict]:
    """Transcribe audio using OpenAI Whisper API. Returns list of {text, start, end}."""
    client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

    with open(wav_path, "rb") as f:
        response = client.audio.transcriptions.create(
            model="whisper-1",
            file=f,
            language="ja",
            response_format="verbose_json",
            timestamp_granularities=["segment"]
        )

    segments = []
    for seg in response.segments:
        text = seg.text.strip()
        text = FILLER_PATTERN.sub("", text)
        text = re.sub(r'\s+', ' ', text).strip()
        if text:
            segments.append({
                "text": text,
                "start": seg.start,
                "end": seg.end
            })

    return segments
