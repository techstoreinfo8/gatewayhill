
from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Integer, String, Float

from app.core.database import Base


class Video(Base):
    __tablename__ = "videos"

    id = Column(String(36), primary_key=True, index=True)
    original_filename = Column(String(255), nullable=False)
    saved_filename = Column(String(255), nullable=False, unique=True)
    file_path = Column(String(500), nullable=False)
    size_bytes = Column(Integer, nullable=False)
    status = Column(String(30), nullable=False, default="uploaded")

    duration_seconds = Column(Float, nullable=True)
    width = Column(Integer, nullable=True)
    height = Column(Integer, nullable=True)
    resolution = Column(String(30), nullable=True)
    frame_rate = Column(String(30), nullable=True)
    video_codec = Column(String(50), nullable=True)
    audio_codec = Column(String(50), nullable=True)
    format = Column(String(100), nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
