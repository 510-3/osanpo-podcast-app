import subprocess
from pathlib import Path


def convert_to_wav(input_path: str, output_path: str) -> str:
    """Convert audio file to 16kHz mono WAV for processing."""
    cmd = [
        "ffmpeg", "-y",
        "-i", input_path,
        "-ar", "16000",
        "-ac", "1",
        "-c:a", "pcm_s16le",
        output_path
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"ffmpeg変換エラー: {result.stderr}")
    return output_path
