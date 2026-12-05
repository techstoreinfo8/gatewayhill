import threading
from uuid import uuid4
from datetime import datetime, timezone


_tracking_jobs = {}
_jobs_lock = threading.Lock()


def create_tracking_job(video_id: str) -> str:
    job_id = str(uuid4())

    job = {
        "job_id": job_id,
        "video_id": video_id,
        "status": "queued",
        "stage": "queued",
        "progress": 0,
        "processed_frames": 0,
        "total_frames": 0,
        "detected_frames": 0,
        "output_filename": None,
        "error": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "updated_at": datetime.now(timezone.utc).isoformat(),
    }

    with _jobs_lock:
        _tracking_jobs[job_id] = job

    return job_id


def update_tracking_job(job_id: str, updates: dict):
    with _jobs_lock:
        job = _tracking_jobs.get(job_id)

        if not job:
            return

        job.update(updates)
        job["updated_at"] = datetime.now(timezone.utc).isoformat()


def get_tracking_job(job_id: str):
    with _jobs_lock:
        job = _tracking_jobs.get(job_id)

        if job is None:
            return None

        return job.copy()