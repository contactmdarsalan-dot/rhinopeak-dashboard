from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed

from apps.rhinokhata.domain.security import decode_jwt_access_token


class JWTAuthentication(BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.META.get("HTTP_AUTHORIZATION", "")
        if not auth_header.startswith("Bearer "):
            return None

        token = auth_header.split(" ", 1)[1]
        payload = decode_jwt_access_token(token)
        if payload is None:
            raise AuthenticationFailed("Invalid or expired token")

        User = type(
            "User",
            (),
            {
                "id": payload.get("sub", ""),
                "pk": payload.get("sub", ""),
                "email": payload.get("email", ""),
                "workspace_id": payload.get("workspace_id", ""),
                "is_authenticated": True,
            },
        )
        user = User()
        return (user, payload)
