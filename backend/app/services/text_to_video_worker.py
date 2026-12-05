
from app.services.text_to_video_jobs import (
    update_text_to_video_job,
)
from app.services.text_to_video_service import generate_demo_video


def process_text_to_video_job(job_id: str, prompt: str):
    try:
        update_text_to_video_job(
            job_id,
            {
                "status": "processing",
                "stage": "generating_demo_video",
                "progress": 20,
            },
        )

        result = generate_demo_video(prompt)

        update_text_to_video_job(
            job_id,
            {
                "status": "completed",
                "stage": "completed",
                "progress": 100,
                "output_filename": result["filename"],
                "video_id": result["video_id"],
                "size_bytes": result["size_bytes"],
                "duration_seconds": result["duration_seconds"],
                "provider": result["provider"],
            },
        )

    except Exception as exc:
        update_text_to_video_job(
            job_id,
            {
                "status": "failed",
                "stage": "failed",
                "error": str(exc),
                "progress": 0,
            },
        )
