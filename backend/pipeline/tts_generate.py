import os
from pathlib import Path
from openai import OpenAI

VOICE_MAP = {
    "SPEAKER_A": "nova",
    "SPEAKER_B": "onyx",
    "SPEAKER_C": "shimmer",
}
DEFAULT_VOICE = "nova"


def generate_tts(script: list[dict], output_dir: str) -> list[str]:
    """Generate TTS audio for each script line. Returns list of MP3 file paths."""
    client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])
    Path(output_dir).mkdir(parents=True, exist_ok=True)

    audio_paths = []
    for i, item in enumerate(script):
        voice = VOICE_MAP.get(item["speaker"], DEFAULT_VOICE)
        out_path = str(Path(output_dir) / f"line_{i:04d}.mp3")

        response = client.audio.speech.create(
            model="tts-1-hd",
            voice=voice,
            input=item["line"],
        )
        response.stream_to_file(out_path)
        audio_paths.append(out_path)

    return audio_paths
