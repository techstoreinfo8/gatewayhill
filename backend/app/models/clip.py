from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String

from app.core.database import Base


class Clip(Base):
    __tablename__ = "clips"

    id = Column(String(36), primary_key=True, index=True)

    video_id = Column(
        String(36),
        ForeignKey("videos.id"),
        nullable=False,
        index=True,
    )

    filename = Column(String(255), nullable=False)
    file_path = Column(String(500), nullable=False)

    start_seconds = Column(Float, nullable=False)
    end_seconds = Column(Float, nullable=False)
    duration_seconds = Column(Float, nullable=False)

    size_bytes = Column(Integer, nullable=False)

    status = Column(String(30), nullable=False, default="completed")

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )