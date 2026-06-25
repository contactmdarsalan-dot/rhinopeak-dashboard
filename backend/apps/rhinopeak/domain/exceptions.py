import uuid

from django.http import JsonResponse
from rest_framework.views import exception_handler


def custom_exception_handler(exc, context):
    response = exception_handler(exc, context)
    correlation_id = str(uuid.uuid4())

    if response is not None:
        data = dict(response.data) if hasattr(response.data, "items") else {"detail": str(response.data)}
        data["correlation_id"] = correlation_id
        status = response.status_code
    else:
        data = {"error": str(exc), "correlation_id": correlation_id}
        status = 500

    return JsonResponse(data, status=status)
