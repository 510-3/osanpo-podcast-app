import os


def diarize(wav_path: str) -> list[dict]:
    """Speaker diarization. Returns list of {speaker, start, end}."""
    hf_token = os.environ.get("HUGGINGFACE_TOKEN")
    if hf_token:
        return _diarize_pyannote(wav_path, hf_token)
    return _diarize_fallback(wav_path)


def _diarize_pyannote(wav_path: str, hf_token: str) -> list[dict]:
    try:
        from pyannote.audio import Pipeline
        pipeline = Pipeline.from_pretrained(
            "pyannote/speaker-diarization-3.1",
            use_auth_token=hf_token
        )
        diarization = pipeline(wav_path)
        segments = []
        for turn, _, speaker in diarization.itertracks(yield_label=True):
            segments.append({
                "speaker": speaker,
                "start": turn.start,
                "end": turn.end
            })
        return _normalize_speakers(segments)
    except Exception as e:
        print(f"pyannote失敗、フォールバックに切り替え: {e}")
        return _diarize_fallback(wav_path)


def _diarize_fallback(wav_path: str) -> list[dict]:
    """Silence-based speaker segmentation with alternating A/B assignment."""
    from pydub import AudioSegment
    from pydub.silence import detect_nonsilent

    audio = AudioSegment.from_wav(wav_path)
    nonsilent = detect_nonsilent(audio, min_silence_len=1500, silence_thresh=-40)

    segments = []
    current_speaker = "SPEAKER_A"
    for i, (start_ms, end_ms) in enumerate(nonsilent):
        if i > 0:
            gap = (start_ms - nonsilent[i - 1][1]) / 1000
            if gap > 1.5:
                current_speaker = "SPEAKER_B" if current_speaker == "SPEAKER_A" else "SPEAKER_A"
        segments.append({
            "speaker": current_speaker,
            "start": start_ms / 1000,
            "end": end_ms / 1000
        })

    return segments if segments else [{"speaker": "SPEAKER_A", "start": 0, "end": len(audio) / 1000}]


def _normalize_speakers(segments: list[dict]) -> list[dict]:
    """Normalize speaker labels to SPEAKER_A, SPEAKER_B."""
    mapping = {}
    counter = 0
    labels = ["SPEAKER_A", "SPEAKER_B", "SPEAKER_C"]
    normalized = []
    for seg in segments:
        if seg["speaker"] not in mapping:
            mapping[seg["speaker"]] = labels[min(counter, len(labels) - 1)]
            counter += 1
        normalized.append({**seg, "speaker": mapping[seg["speaker"]]})
    return normalized


def merge_transcript_diarization(transcript: list[dict], diarization: list[dict]) -> list[dict]:
    """Assign each transcript segment to the speaker with maximum time overlap."""
    result = []
    for seg in transcript:
        best_speaker = "SPEAKER_A"
        best_overlap = 0.0
        for d in diarization:
            overlap = min(seg["end"], d["end"]) - max(seg["start"], d["start"])
            if overlap > best_overlap:
                best_overlap = overlap
                best_speaker = d["speaker"]
        result.append({
            "speaker": best_speaker,
            "text": seg["text"],
            "start": seg["start"],
            "end": seg["end"]
        })
    return result
