
import threading
from uuid import uuid4
from datetime import datetime, timezone


_image_studio_jobs = {}
_jobs_lock = threading.Lock()


def create_image_job(
    prompt: str,
    style: str,
    aspect_ratio: str,
) -> str:
    job_id = str(uuid4())

    now = datetime.now(timezone.utc).isoformat()

    job = {
        "job_id": job_id,
        "prompt": prompt,
        "style": style,
        "aspect_ratio": aspect_ratio,
        "status": "queued",
        "stage": "queued",
        "progress": 0,
        "provider": "demo",
        "output_filename": None,
        "error": None,
        "created_at": now,
        "updated_at": now,
    }

    with _jobs_lock:
        _image_studio_jobs[job_id] = job

    return job_id


def update_image_job(job_id: str, updates: dict):
    with _jobs_lock:
        job = _image_studio_jobs.get(job_id)

        if not job:
            return

        job.update(updates)
        job["updated_at"] = datetime.now(timezone.utc).isoformat()


def get_image_job(job_id: str):
    with _jobs_lock:
        job = _image_studio_jobs.get(job_id)

        if job is None:
            return None

        return job.copy()
