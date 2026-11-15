from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import LearningPath, Module, PathModule, User, UserProgress
from app.schemas import (
    LearningPathResponse,
    ModuleDetailResponse,
    ProgressResponse,
    ProgressUpdate,
    UserCreate,
    UserResponse,
)

router = APIRouter(prefix="/api/v1")


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(payload: UserCreate, db: Session = Depends(get_db)) -> User:
    existing_user = db.scalar(select(User).where(User.email == payload.email))
    if existing_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email déjà utilisé")

    user = User(**payload.model_dump())
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.get("/paths", response_model=list[LearningPathResponse])
def list_learning_paths(db: Session = Depends(get_db)) -> list[dict]:
    statement = (
        select(LearningPath)
        .options(joinedload(LearningPath.modules).joinedload(PathModule.module))
        .where(LearningPath.is_published.is_(True))
        .order_by(LearningPath.order_index)
    )
    paths = db.scalars(statement).unique().all()
    return [
        {
            "id": path.id,
            "slug": path.slug,
            "title": path.title,
            "description": path.description,
            "level": path.level,
            "order_index": path.order_index,
            "modules": [path_module.module for path_module in path.modules],
        }
        for path in paths
    ]


@router.get("/modules/{module_id}", response_model=ModuleDetailResponse)
def get_module(module_id: int, db: Session = Depends(get_db)) -> Module:
    module = db.scalar(
        select(Module)
        .options(joinedload(Module.lessons))
        .where(Module.id == module_id)
    )
    if not module or not module.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module introuvable")
    return module


@router.put(
    "/users/{user_id}/progress/{module_id}",
    response_model=ProgressResponse,
)
def update_progress(
    user_id: int,
    module_id: int,
    payload: ProgressUpdate,
    db: Session = Depends(get_db),
) -> UserProgress:
    if not db.get(User, user_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Utilisateur introuvable")
    if not db.get(Module, module_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module introuvable")

    progress = db.scalar(
        select(UserProgress).where(
            UserProgress.user_id == user_id,
            UserProgress.module_id == module_id,
        )
    )
    if progress is None:
        progress = UserProgress(user_id=user_id, module_id=module_id)
        db.add(progress)

    progress.status = payload.status
    progress.progress_percent = payload.progress_percent
    db.commit()
    db.refresh(progress)
    return progress


@router.get("/users/{user_id}/progress", response_model=list[ProgressResponse])
def list_progress(user_id: int, db: Session = Depends(get_db)) -> list[UserProgress]:
    if not db.get(User, user_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Utilisateur introuvable")
    return db.scalars(
        select(UserProgress)
        .where(UserProgress.user_id == user_id)
        .order_by(UserProgress.updated_at.desc())
    ).all()
