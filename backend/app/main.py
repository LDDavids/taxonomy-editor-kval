import os
from pathlib import Path

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from .admin_users import router as admin_users_router
from .auth import router as auth_router
from .owned_projects import router as owned_projects_router
from .projects import Project, publication_project, team_project
from .sharing import router as sharing_router
from .users import router as users_router

app = FastAPI(title="Project Explorer")
app.include_router(auth_router)
app.include_router(admin_users_router)
app.include_router(users_router)
app.include_router(owned_projects_router)
app.include_router(sharing_router)


@app.get("/api/examples/{key}", response_model=Project, response_model_exclude_none=True)
async def project_example(key: str) -> Project:
    if key == "team":
        return team_project()
    if key != "publications":
        raise HTTPException(status_code=404, detail="Unknown project example.")

    legacy_url = os.environ.get("LEGACY_API_URL", "http://127.0.0.1:3000/api/data")
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.get(legacy_url)
            response.raise_for_status()
            return publication_project(response.json())
    except (httpx.HTTPError, ValueError, TypeError, KeyError, ValidationError) as error:
        raise HTTPException(status_code=502, detail="Could not load the publication project.") from error


# The classic Express app forwards /Projects here. Vite uses the same base path for its assets.
dist = Path(__file__).resolve().parents[1] / "dist"
if dist.is_dir():
    app.mount("/", StaticFiles(directory=dist, html=True), name="frontend")
