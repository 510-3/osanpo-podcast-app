import os
import json
import uuid
import shutil
from pathlib import Path
from celery import Celery
import redis

from pipeline.convert import convert_to_wav
from pipeline.transcribe import transcribe
from pipeline.diarize import diarize, merge_transcript_diarization
from pipeline.script_rewrite import rewrite_script
from pipeline.tts_generate import generate_tts
from pipeline.mix_audio import mix_audio

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
UPLOAD_DIR = os.environ.get("UPLOAD_DIR", "./uploads")
OUTPUT_DIR = os.environ.get("OUTPUT_DIR", "./outputs")

celery_app = Celery("osanpo", broker=REDIS_URL, backend=REDIS_URL)
redis_client = redis.from_url(REDIS_URL)

JOB_TTL = 86400  # 24 hours


def set_job(job_id: str, data: dict):
    redis_client.setex(f"job:{job_id}", JOB_TTL, json.dumps(data, ensure_ascii=False))


def get_job(job_id: str) -> dict | None:
    raw = redis_client.get(f"job:{job_id}")
    return json.loads(raw) if raw else None


def update_job(job_id: str, **kwargs):
    job = get_job(job_id) or {}
    job.update(kwargs)
    set_job(job_id, job)


@celery_app.task(bind=True)
def process_audio(self, job_id: str, input_path: str):
    work_dir = str(Path(OUTPUT_DIR) / job_id)
    Path(work_dir).mkdir(parents=True, exist_ok=True)
    try:
        update_job(job_id, status="CONVERTING", step=1)
        wav_path = str(Path(work_dir) / "audio.wav")
        convert_to_wav(input_path, wav_path)

        update_job(job_id, status="TRANSCRIBING", step=2)
        transcript = transcribe(wav_path)

        update_job(job_id, status="DIARIZING", step=3)
        diarization = diarize(wav_path)
        labeled = merge_transcript_diarization(transcript, diarization)

        update_job(job_id, status="SCRIPTING", step=4)
        script = rewrite_script(labeled)

        update_job(job_id, status="AWAITING_REVIEW", step=5, script=script)

    except Exception as e:
        update_job(job_id, status="ERROR", error=str(e))
        raise


@celery_app.task(bind=True)
def generate_podcast(self, job_id: str):
    work_dir = str(Path(OUTPUT_DIR) / job_id)
    try:
        job = get_job(job_id)
        if not job or "script" not in job:
            raise ValueError("台本が見つかりません")

        script = job["script"]

        update_job(job_id, status="GENERATING_TTS", step=6)
        tts_dir = str(Path(work_dir) / "tts")
        audio_paths = generate_tts(script, tts_dir)

        update_job(job_id, status="MIXING", step=7)
        output_path = str(Path(work_dir) / "podcast.mp3")
        mix_audio(audio_paths, output_path)

        shutil.rmtree(tts_dir, ignore_errors=True)
        update_job(job_id, status="DONE", step=8, output_path=output_path)

    except Exception as e:
        update_job(job_id, status="ERROR", error=str(e))
        raise
