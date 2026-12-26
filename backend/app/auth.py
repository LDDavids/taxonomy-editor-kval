import os
import re
from dataclasses import dataclass
from functools import lru_cache
from typing import Annotated

import httpx
import jwt
from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

router = APIRouter(prefix="/api/auth", tags=["Authentication"])
bearer_token = HTTPBearer(auto_error=False)
TOKEN_CLOCK_TOLERANCE_SECONDS = 5


class Auth0Config(BaseModel):
    domain: str
    clientId: str
    audience: str

    @property
    def issuer(self) -> str:
        return f"https://{self.domain}/"


@dataclass(frozen=True)
class Auth0Identity:
    issuer: str
    subject: str


def auth0_config() -> Auth0Config | None:
    domain = os.environ.get("AUTH0_DOMAIN", "").strip()
    client_id = os.environ.get("AUTH0_CLIENT_ID", "").strip()
    audience = os.environ.get("AUTH0_AUDIENCE", "").strip()
    if not client_id or not audience or audience == client_id:
        return None
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.-]*\.[a-zA-Z0-9]+", domain):
        return None
    return Auth0Config(domain=domain.lower(), clientId=client_id, audience=audience)


@router.get("/config", response_model=Auth0Config | None)
def public_auth_config(response: Response) -> Auth0Config | None:
    # These are the public settings required by the Auth0 SPA SDK.
    response.headers["Cache-Control"] = "no-store"
    return auth0_config()


@lru_cache(maxsize=4)
def signing_keys(issuer: str) -> jwt.PyJWKClient:
    return jwt.PyJWKClient(issuer + ".well-known/jwks.json", timeout=5)


def verify_identity(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_token)],
) -> Auth0Identity:
    config = auth0_config()
    if config is None:
        raise HTTPException(status_code=503, detail="Auth0 sign-in is not configured.")

    unauthorized = HTTPException(
        status_code=401,
        detail="A valid user access token is required.",
        headers={"WWW-Authenticate": "Bearer", "Cache-Control": "no-store"},
    )
    if credentials is None:
        raise unauthorized

    token = credentials.credentials
    try:
        # Use the configured key source and algorithm, never key URLs from the token.
        if jwt.get_unverified_header(token).get("alg") != "RS256":
            raise unauthorized
        key = signing_keys(config.issuer).get_signing_key_from_jwt(token)
        claims = jwt.decode(
            token,
            key.key,
            algorithms=["RS256"],
            issuer=config.issuer,
            audience=config.audience,
            # Auth0 and the local server can differ by a few seconds just after sign-in.
            leeway=TOKEN_CLOCK_TOLERANCE_SECONDS,
            options={"require": ["iss", "aud", "sub", "exp"]},
        )
    except jwt.PyJWKClientConnectionError as error:
        raise HTTPException(status_code=503, detail="Auth0 signing keys are unavailable.") from error
    except jwt.PyJWTError as error:
        raise unauthorized from error

    subject = claims["sub"]
    # Auth0's default token profile uses azp. The RFC 9068 profile uses client_id.
    client_id = claims.get("azp") or claims.get("client_id")
    if (client_id != config.clientId or not subject.strip() or subject.endswith("@clients")
            or claims.get("gty") == "client-credentials"):
        raise unauthorized
    return Auth0Identity(issuer=config.issuer, subject=subject)


def read_account_email(identity: Auth0Identity, token: str) -> str | None:
    try:
        response = httpx.get(identity.issuer + "userinfo", headers={"Authorization": f"Bearer {token}"}, timeout=5)
        response.raise_for_status()
        profile = response.json()
    except (httpx.HTTPError, ValueError):
        return None

    # The administrator's email field only uses verified profile data.
    if (not isinstance(profile, dict) or profile.get("sub") != identity.subject
            or profile.get("email_verified") is not True):
        return None
    email = profile.get("email")
    if isinstance(email, str):
        return email.strip() or None
    return None
