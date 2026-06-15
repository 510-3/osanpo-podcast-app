import subprocess
from pathlib import Path
from pydub import AudioSegment


def mix_audio(audio_paths: list[str], output_path: str) -> str:
    """Concatenate audio clips with silence, normalize, export as MP3."""
    silence = AudioSegment.silent(duration=400)

    combined = AudioSegment.empty()
    for i, path in enumerate(audio_paths):
        clip = AudioSegment.from_mp3(path)
        combined += clip
        if i < len(audio_paths) - 1:
            combined += silence

    tmp_path = output_path.replace(".mp3", "_tmp.mp3")
    combined.export(tmp_path, format="mp3", bitrate="192k")

    cmd = [
        "ffmpeg", "-y",
        "-i", tmp_path,
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
        "-b:a", "192k",
        output_path
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    Path(tmp_path).unlink(missing_ok=True)

    if result.returncode != 0:
        raise RuntimeError(f"音声正規化エラー: {result.stderr}")

    return output_path
