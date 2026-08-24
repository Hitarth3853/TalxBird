from __future__ import annotations

import os
from typing import Any
import boto3
from botocore.exceptions import ClientError
from app.security.secrets_manager import SecretsManager

AWS_ACCESS_KEY_ID = SecretsManager.get_secret('AWS_ACCESS_KEY_ID', '')
AWS_SECRET_ACCESS_KEY = SecretsManager.get_secret('AWS_SECRET_ACCESS_KEY', '')
AWS_REGION = SecretsManager.get_secret('AWS_REGION', 'us-east-1')
AWS_S3_BUCKET = SecretsManager.get_secret('AWS_S3_BUCKET', '')
AWS_ENDPOINT_URL = SecretsManager.get_secret('AWS_ENDPOINT_URL', None)


def _s3_client():
    if not AWS_ACCESS_KEY_ID or not AWS_SECRET_ACCESS_KEY or not AWS_S3_BUCKET:
        raise RuntimeError('AWS_S3_BUCKET, AWS_ACCESS_KEY_ID, and AWS_SECRET_ACCESS_KEY must be configured')

    return boto3.client(
        's3',
        region_name=AWS_REGION,
        aws_access_key_id=AWS_ACCESS_KEY_ID,
        aws_secret_access_key=AWS_SECRET_ACCESS_KEY,
        endpoint_url=AWS_ENDPOINT_URL,
    )


def create_presigned_upload_url(key: str, content_type: str, expires_in: int = 3600) -> str:
    try:
        return _s3_client().generate_presigned_url(
            'put_object',
            Params={
                'Bucket': AWS_S3_BUCKET,
                'Key': key,
                'ContentType': content_type,
                'ACL': 'private',
            },
            ExpiresIn=expires_in,
        )
    except ClientError as exc:
        raise RuntimeError(str(exc))


def get_object_url(key: str) -> str:
    return f"https://{AWS_S3_BUCKET}.s3.{AWS_REGION}.amazonaws.com/{key}"
