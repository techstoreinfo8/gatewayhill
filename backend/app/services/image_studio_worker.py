
from app.services.image_studio_jobs import update_image_job
from app.services.image_studio_service import generate_demo_image


def process_image_job(
    job_id: str,
    prompt: str,
    style: str,
    aspect_ratio: str,
):
    try:
        update_image_job(
            job_id,
            {
                "status": "processing",
                "stage": "generating_demo_image",
                "progress": 30,
            },
        )

        result = generate_demo_image(
            prompt=prompt,
            style=style,
            aspect_ratio=aspect_ratio,
        )

        update_image_job(
            job_id,
            {
                "status": "completed",
                "stage": "completed",
                "progress": 100,
                "output_filename": result["filename"],
                "width": result["width"],
                "height": result["height"],
                "size_bytes": result["size_bytes"],
            },
        )

    except Exception as exc:
        update_image_job(
            job_id,
            {
                "status": "failed",
                "stage": "failed",
                "progress": 0,
                "error": str(exc),
            },
        )
