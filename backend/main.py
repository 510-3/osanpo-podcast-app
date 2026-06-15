import os
import uuid
import asyncio
from pathlib import Path
from datetime import datetime, timedelta

import aiofiles
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()

from tasks import celery_app, process_audio, generate_podcast, get_job, update_job, set_job

UPLOAD_DIR = os.environ.get("UPLOAD_DIR", "./uploads")
OUTPUT_DIR = os.environ.get("OUTPUT_DIR", "./outputs")
Path(UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
Path(OUTPUT_DIR).mkdir(parents=True, exist_ok=True)

app = FastAPI(title="おさんぽPodcast API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ALLOWED_EXTENSIONS = {".m4a", ".mp3", ".wav", ".aac", ".ogg"}
MAX_FILE_SIZE = 500 * 1024 * 1024  # 500MB


@app.post("/api/upload")
async def upload_audio(file: UploadFile = File(...)):
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(400, f"対応フォーマット: {', '.join(ALLOWED_EXTENSIONS)}")

    job_id = str(uuid.uuid4())
    save_path = str(Path(UPLOAD_DIR) / f"{job_id}{ext}")

    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(400, "ファイルサイズは500MB以下にしてください")

    async with aiofiles.open(save_path, "wb") as f:
        await f.write(content)

    set_job(job_id, {
        "status": "PENDING",
        "step": 0,
        "filename": file.filename,
        "created_at": datetime.utcnow().isoformat(),
    })

    process_audio.delay(job_id, save_path)
    return {"job_id": job_id}


@app.get("/api/jobs/{job_id}")
async def get_job_status(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "ジョブが見つかりません")
    return job


@app.get("/api/jobs/{job_id}/script")
async def get_script(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "ジョブが見つかりません")
    if "script" not in job:
        raise HTTPException(404, "台本がまだ生成されていません")
    return {"script": job["script"]}


class ScriptUpdate(BaseModel):
    script: list[dict]


@app.put("/api/jobs/{job_id}/script")
async def update_script(job_id: str, body: ScriptUpdate):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "ジョブが見つかりません")
    update_job(job_id, script=body.script)
    return {"ok": True}


@app.post("/api/jobs/{job_id}/generate-tts")
async def trigger_tts(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "ジョブが見つかりません")
    if job.get("status") not in ("AWAITING_REVIEW", "ERROR"):
        raise HTTPException(400, "台本の確認待ち状態でのみ実行できます")
    generate_podcast.delay(job_id)
    return {"ok": True}


@app.get("/api/jobs/{job_id}/download")
async def download_podcast(job_id: str):
    job = get_job(job_id)
    if not job:
        raise HTTPException(404, "ジョブが見つかりません")
    if job.get("status") != "DONE":
        raise HTTPException(400, "Podcastがまだ完成していません")

    output_path = job.get("output_path")
    if not output_path or not Path(output_path).exists():
        raise HTTPException(404, "ファイルが見つかりません")

    filename = f"podcast_{job_id[:8]}.mp3"
    return FileResponse(output_path, media_type="audio/mpeg", filename=filename)
