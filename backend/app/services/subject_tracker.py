
import subprocess
from pathlib import Path
import time
from datetime import datetime, timezone




_model = None


def get_yolo_model():

    global _model

    if _model is None:
        from ultralytics import YOLO
        _model = YOLO("yolo11n.pt")

    return _model


def create_subject_tracked_video(
    input_path: str,
    output_path: str,
    progress_callback=None,
) -> dict:
    import cv2
    source = Path(input_path).resolve()
    destination = Path(output_path).resolve()
    processing_started_at = datetime.now(timezone.utc)
    processing_start_time = time.perf_counter()

    if not source.is_file():
        raise FileNotFoundError("Original video file not found.")

    destination.parent.mkdir(parents=True, exist_ok=True)

    cap = cv2.VideoCapture(str(source))

    if not cap.isOpened():
        raise RuntimeError("Unable to open original video.")

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))

    if width <= 0 or height <= 0 or fps <= 0:
        cap.release()
        raise RuntimeError("Invalid video dimensions or frame rate.")

    crop_width = int(height * 9 / 16)

    if crop_width > width:
        cap.release()
        raise ValueError("Video is too narrow for vertical reframing.")

    temp_video = destination.with_name(
        f"{destination.stem}_silent.avi"
    )

    writer = cv2.VideoWriter(
        str(temp_video),
        cv2.VideoWriter_fourcc(*"MJPG"),
        fps,
        (1080, 1920),
    )

    if not writer.isOpened():
        cap.release()
        raise RuntimeError("Unable to create temporary video.")

    model = get_yolo_model()

    current_center = width / 2
    target_center = width / 2
    selected_track_id = None
    detected_frames = 0
    frame_index = 0

    detection_interval = 3
    detection_confidence = 0.25
    smoothing_factor = 0.2

    try:
        while True:
            success, frame = cap.read()

            if not success:
                break

                       # Reset detections for every frame.
            boxes = None

            # Run AI detection only at the configured interval.
            should_detect = frame_index % detection_interval == 0

            if should_detect:
                results = model.track(
                    frame,
                    persist=True,
                    classes=[0],
                    conf=detection_confidence,
                    tracker="bytetrack.yaml",
                    verbose=False,
                )

                boxes = results[0].boxes

                if boxes is not None and len(boxes) > 0:
                    best_box = None

                    # Continue following the selected person.
                    if boxes.id is not None and selected_track_id is not None:
                        for box, track_id in zip(
                            boxes, boxes.id.tolist()
                        ):
                            if int(track_id) == selected_track_id:
                                best_box = box
                                break

                    # Select the largest person if the target is not selected.
                    if best_box is None:
                        best_box = max(
                            boxes,
                            key=lambda box: float(
                                (box.xyxy[0][2] - box.xyxy[0][0])
                                * (box.xyxy[0][3] - box.xyxy[0][1])
                            ),
                        )

                        if boxes.id is not None and best_box.id is not None:
                            selected_track_id = int(
                                best_box.id[0].item()
                            )

                    x1, y1, x2, y2 = best_box.xyxy[0].tolist()
                    target_center = (x1 + x2) / 2
                    detected_frames += 1

            # Smooth movement on every frame.
            current_center = (
                (1 - smoothing_factor) * current_center
                + smoothing_factor * target_center
            )

            left = int(current_center - crop_width / 2)
            left = max(0, min(left, width - crop_width))

            cropped = frame[:, left:left + crop_width]

            vertical_frame = cv2.resize(
                cropped,
                (1080, 1920),
                interpolation=cv2.INTER_AREA,
            )

            writer.write(vertical_frame)
            frame_index += 1

                       # Report actual frame processing progress (5% to 85%).
            if progress_callback is not None:
                progress = min(
                    5 + int((frame_index / total_frames) * 80),
                    85,
                )

                progress_callback({
                    "stage": "processing",
                    "progress": progress,
                    "processed_frames": frame_index,
                    "total_frames": total_frames,
                    "detected_frames": detected_frames,
                })

    except Exception:
        cap.release()
        writer.release()
        temp_video.unlink(missing_ok=True)
        raise

    finally:
        cap.release()
        writer.release()

    if not temp_video.is_file() or temp_video.stat().st_size == 0:
        temp_video.unlink(missing_ok=True)
        raise RuntimeError("Subject tracking did not produce a video.")

    # Combine the processed video with the original audio.
    command = [
        "ffmpeg",
        "-y",
        "-i", str(temp_video),
        "-i", str(source),
        "-map", "0:v:0",
        "-map", "1:a?",
        "-c:v", "libx264",
        "-preset", "ultrafast",
        "-threads", "1",
        "-crf", "23",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-shortest",
        "-movflags", "+faststart",
        str(destination),
    ]

    try:
        if progress_callback is not None:
            progress_callback({
                "stage": "merging_audio",
                "progress": 85,
                "processed_frames": total_frames,
                "total_frames": total_frames,
                "detected_frames": detected_frames,
            })

        subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=1200,
            check=True,
        )

        if progress_callback is not None:
            progress_callback({
                "stage": "finalizing",
                "progress": 95,
                "processed_frames": total_frames,
                "total_frames": total_frames,
                "detected_frames": detected_frames,
            })

        if not destination.is_file() or destination.stat().st_size == 0:
            raise RuntimeError("FFmpeg did not create the final video.")

        processing_completed_at = datetime.now(timezone.utc)

        processing_time_seconds = round(
            time.perf_counter() - processing_start_time,
            2,
        )
        return {
            "file_path": str(destination),
            "width": 1080,
            "height": 1920,
            "resolution": "1080x1920",
            "size_bytes": destination.stat().st_size,
            "detected_frames": detected_frames,
            "total_frames": total_frames,
             "processing_started_at": processing_started_at.isoformat(),
            "processing_completed_at": processing_completed_at.isoformat(),
            "processing_time_seconds": processing_time_seconds,
        }

    except subprocess.CalledProcessError as exc:
        destination.unlink(missing_ok=True)
        raise RuntimeError(
            f"FFmpeg processing failed: {exc.stderr[-2000:]}"
        ) from exc

    finally:
        temp_video.unlink(missing_ok=True)
