import logging
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from database import get_db
import schemas
from services.dashboard_service import get_dashboard_metrics

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/dashboard",
    tags=["dashboard"]
)

@router.get("/metrics", response_model=schemas.DashboardMetricsResponse)
def get_metrics_endpoint(db: Session = Depends(get_db)):
    try:
        return get_dashboard_metrics(db)
    except Exception as e:
        logger.error(f"Error fetching dashboard metrics: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))
