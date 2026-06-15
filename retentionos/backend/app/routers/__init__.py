"""FastAPI routers pack for RetentionOS."""
from .upload import router as upload_router
from .projects import router as projects_router
from .pipeline import router as pipeline_router
from .assets import router as assets_router
