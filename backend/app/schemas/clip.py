
from typing import Literal

from pydantic import BaseModel, Field, model_validator


class CaptionWord(BaseModel):
    start: float = Field(ge=0)
    end: float = Field(gt=0)
    text: str = Field(min_length=1, max_length=100)


class CaptionSegment(BaseModel):
    start: float = Field(ge=0)
    end: float = Field(gt=0)
    text: str = Field(min_length=1, max_length=1000)
    words: list[CaptionWord] = Field(default_factory=list, max_length=200)


class TextOverlay(BaseModel):
    text: str = Field(min_length=1, max_length=300)
    start: float = Field(ge=0)
    end: float = Field(gt=0)
    font_size: int = Field(default=36, ge=18, le=100)
    color: str = Field(
        default="#FFFFFF",
        pattern=r"^#[0-9A-Fa-f]{6}$",
    )
    position: Literal["top", "center", "bottom"] = "bottom"


class ClipCreateRequest(BaseModel):
    video_id: str = Field(min_length=36, max_length=36)
    start_seconds: float = Field(ge=0)
    end_seconds: float = Field(gt=0)
    remove_start_seconds: float | None = Field(default=None, ge=0)
    remove_end_seconds: float | None = Field(default=None, gt=0)

    # Optional animated caption export settings
    captions: list[CaptionSegment] | None = Field(
        default=None,
        max_length=1000,
    )
    caption_font_size: int = Field(default=28, ge=18, le=48)
    caption_color: str = Field(
        default="#FFFFFF",
        pattern=r"^#[0-9A-Fa-f]{6}$",
    )

    # Optional custom text overlays
    text_overlays: list[TextOverlay] = Field(
        default_factory=list,
        max_length=50,
    )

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

        for overlay in self.text_overlays:
            if overlay.end <= overlay.start:
                raise ValueError(
                    "Text overlay end time must be greater than start time."
                )

        return self
