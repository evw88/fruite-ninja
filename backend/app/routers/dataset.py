from fastapi import APIRouter, Query, HTTPException
from typing import List, Optional
from backend.app.schemas.dataset import (
    DatasetImportRequest,
    LocalDatasetImportRequest,
    DatasetSummaryResponse,
    DatasetPreviewItem,
    ValidationReportResponse
)
from backend.app.services.dataset_service import dataset_service

router = APIRouter(prefix="/dataset", tags=["Dataset"])

@router.post("/import")
def import_dataset(req: DatasetImportRequest):
    res = dataset_service.import_kaggle_dataset(req.dataset_slug)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res

@router.post("/import-local")
def import_local_dataset(req: LocalDatasetImportRequest):
    res = dataset_service.import_local_folder(req.source_folder)
    if not res.get("success"):
        raise HTTPException(status_code=400, detail=res.get("message"))
    return res

@router.get("/summary", response_model=DatasetSummaryResponse)
def get_summary():
    return dataset_service.get_summary()

@router.get("/preview", response_model=List[DatasetPreviewItem])
def get_preview(
    page: int = Query(1, ge=1),
    page_size: int = Query(24, ge=1, le=100),
    split: str = Query("train"),
    filter_bomb: bool = Query(False)
):
    return dataset_service.get_preview(page, page_size, split, filter_bomb)

@router.post("/validate", response_model=ValidationReportResponse)
def validate_dataset():
    return dataset_service.validate_dataset()
