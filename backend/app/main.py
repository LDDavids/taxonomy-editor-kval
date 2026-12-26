from pathlib import Path

from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles

from .admin_users import router as admin_users_router
from .auth import router as auth_router
from .owned_projects import router as owned_projects_router
from .projects import Project, publication_project, team_project
from .sharing import router as sharing_router
from .users import router as users_router

app = FastAPI(title="Project Explorer")
api = APIRouter()
api.include_router(auth_router)
api.include_router(admin_users_router)
api.include_router(users_router)
api.include_router(owned_projects_router)
api.include_router(sharing_router)


@api.get("/api/examples/{key}", response_model=Project, response_model_exclude_none=True)
def project_example(key: str) -> Project:
    if key == "team":
        return team_project()
    if key == "publications":
        return publication_project()
    raise HTTPException(status_code=404, detail="Unknown project example.")


@app.get("/", include_in_schema=False)
def home() -> RedirectResponse:
    return RedirectResponse("/Projects/")


# Vite uses the same base path in its production build and development proxy.
app.include_router(api)
app.include_router(api, prefix="/Projects", include_in_schema=False)
dist = Path(__file__).resolve().parents[1] / "dist"
if dist.is_dir():
    app.mount("/Projects", StaticFiles(directory=dist, html=True), name="frontend")
