from pydantic import BaseModel, Field, model_validator


class ClipCreateRequest(BaseModel):
    video_id: str = Field(min_length=36, max_length=36)
    start_seconds: float = Field(ge=0)
    end_seconds: float = Field(gt=0)
    remove_start_seconds: float | None = Field(default=None, ge=0)
    remove_end_seconds: float | None = Field(default=None, gt=0)

    @model_validator(mode="after")
    def validate_clip_range(self):
        if self.end_seconds <= self.start_seconds:
            raise ValueError(
                "End time must be greater than start time."
            )

        if (self.remove_start_seconds is None) != (
            self.remove_end_seconds is None
        ):
            raise ValueError(
                "Both removal start and end times must be provided."
            )

        if self.remove_start_seconds is not None:
            if self.remove_end_seconds <= self.remove_start_seconds:
                raise ValueError(
                    "Removal end time must be greater than removal start time."
                )

            if (
                self.remove_start_seconds < self.start_seconds
                or self.remove_end_seconds > self.end_seconds
            ):
                raise ValueError(
                    "Removal range must be inside the selected video range."
                )

        return self