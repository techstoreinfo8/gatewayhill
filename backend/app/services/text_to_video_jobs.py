
import threading
from uuid import uuid4
from datetime import datetime, timezone


_text_to_video_jobs = {}
_jobs_lock = threading.Lock()


def create_text_to_video_job(prompt: str) -> str:
    job_id = str(uuid4())

    job = {
        "job_id": job_id,
        "prompt": prompt,
        "status": "queued",
        "stage": "queued",
        "progress": 0,
        "provider": "demo",
        "output_filename": None,
        "error": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    with _jobs_lock:
        _text_to_video_jobs[job_id] = job

    return job_id


def update_text_to_video_job(job_id: str, updates: dict):
    with _jobs_lock:
        job = _text_to_video_jobs.get(job_id)

        if not job:
            return

        job.update(updates)
        job["updated_at"] = datetime.now(timezone.utc).isoformat()


def get_text_to_video_job(job_id: str):
    with _jobs_lock:
        job = _text_to_video_jobs.get(job_id)

        if job is None:
            return None

        return job.copy()
