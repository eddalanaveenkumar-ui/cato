"""FastAPI router for asset management."""

import logging
from typing import Optional
from fastapi import APIRouter, Query
from app.services.asset_service import AssetService
from app.models.assets import AssetLibrary, AssetType

logger = logging.getLogger(__name__)
router = APIRouter(tags=["assets"])
asset_service = AssetService()


@router.get("/api/assets", response_model=AssetLibrary)
async def get_assets(
    type: Optional[AssetType] = Query(None),
    keyword: Optional[str] = Query(None),
    emotion: Optional[str] = Query(None)
):
    """Retrieve indexed editing assets optionally filtered by metadata filters."""
    try:
        keywords = [keyword] if keyword else []
        filtered_assets = asset_service.search(keywords, emotion, type)
        
        # If no specific filter parameters match, return full library
        if not type and not keyword and not emotion:
            return AssetLibrary(assets=asset_service.assets)
            
        return AssetLibrary(assets=filtered_assets)
    except Exception as e:
        logger.error(f"Error fetching assets list: {e}")
        return AssetLibrary(assets=[])
