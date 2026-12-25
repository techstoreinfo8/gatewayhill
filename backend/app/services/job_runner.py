from concurrent.futures import ThreadPoolExecutor
from threading import Lock


# Sequential generation jobs.
_executor = ThreadPoolExecutor(
    max_workers=1,
    thread_name_prefix="gatewayhill-job",
)

# Prevent simultaneous FFmpeg clip exports.
clip_processing_lock = Lock()


def submit_job(function, *args, **kwargs):
    return _executor.submit(function, *args, **kwargs)