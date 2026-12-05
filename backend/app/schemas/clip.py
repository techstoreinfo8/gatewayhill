from pydantic import BaseModel, Field, model_validator


class ClipCreateRequest(BaseModel):
    video_id: str = Field(min_length=36, max_length=36)
    start_seconds: float = Field(ge=0)
    end_seconds: float = Field(gt=0)

    @model_validator(mode="after")
    def validate_clip_range(self):
        if self.end_seconds <= self.start_seconds:
            raise ValueError(
                "End time must be greater than start time."
            )

        return self