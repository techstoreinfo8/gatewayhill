import os
from functools import lru_cache

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError


@lru_cache(maxsize=1)
def get_s3_client():
    endpoint = os.getenv("SUPABASE_S3_ENDPOINT")
    region = os.getenv("SUPABASE_S3_REGION")
    access_key = os.getenv("SUPABASE_S3_ACCESS_KEY_ID")
    secret_key = os.getenv("SUPABASE_S3_SECRET_ACCESS_KEY")

    missing = [
        name
        for name, value in {
            "SUPABASE_S3_ENDPOINT": endpoint,
            "SUPABASE_S3_REGION": region,
            "SUPABASE_S3_ACCESS_KEY_ID": access_key,
            "SUPABASE_S3_SECRET_ACCESS_KEY": secret_key,
        }.items()
        if not value
    ]

    if missing:
        raise RuntimeError(
            "Missing Supabase storage configuration: "
            + ", ".join(missing)
        )

    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        region_name=region,
        aws_access_key_id=access_key,
        aws_secret_access_key=secret_key,
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"},
        ),
    )


def get_bucket():
    bucket = os.getenv("SUPABASE_BUCKET")

    if not bucket:
        raise RuntimeError("SUPABASE_BUCKET is not configured.")

    return bucket


def upload_file(local_path, object_key, content_type):
    get_s3_client().upload_file(
        str(local_path),
        get_bucket(),
        object_key,
        ExtraArgs={"ContentType": content_type},
    )


def download_file(object_key, local_path):
    get_s3_client().download_file(
        get_bucket(),
        object_key,
        str(local_path),
    )


def create_presigned_url(
    object_key,
    expires_in=3600,
    download_filename=None,
):
    params = {
        "Bucket": get_bucket(),
        "Key": object_key,
    }

    if download_filename:
        params["ResponseContentDisposition"] = (
            f'attachment; filename="{download_filename}"'
        )

    return get_s3_client().generate_presigned_url(
        "get_object",
        Params=params,
        ExpiresIn=expires_in,
    )


def delete_file(object_key):
    get_s3_client().delete_object(
        Bucket=get_bucket(),
        Key=object_key,
    )