
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.ai_assistant_service import generate_ai_content


router = APIRouter(
    prefix="/api/ai-assistant",
    tags=["AI Assistant"],
)


SUPPORTED_TASKS = {
    "content_ideas",
    "video_script",
    "image_prompt",
    "video_prompt",
    "captions_hashtags",
    "content_improvement",
}


class AIAssistantRequest(BaseModel):
    task: str = Field(min_length=1)
    user_input: str = Field(min_length=1, max_length=10000)
    platform: str = Field(default="general", max_length=100)
    tone: str = Field(default="professional", max_length=100)


@router.post("/generate")
def create_ai_content(request: AIAssistantRequest):

    if request.task not in SUPPORTED_TASKS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported task. Choose from: {', '.join(sorted(SUPPORTED_TASKS))}",
        )

    try:
        result = generate_ai_content(
            task=request.task,
            user_input=request.user_input,
            platform=request.platform,
            tone=request.tone,
        )

        return {
            "success": True,
            "message": "AI content generated successfully.",
            "result": result,
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Unable to generate AI content.",
        ) from exc
