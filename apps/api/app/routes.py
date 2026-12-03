from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.auth import create_access_token, hash_password, require_account, require_course_member, require_session, verify_password
import hashlib
from app.models import (
    LearningPath,
    Badge,
    Command,
    Lab,
    LabAttempt,
    Module,
    ModulePrerequisite,
    ModuleQuiz,
    PathModule,
    ProgressStatus,
    QuizQuestion,
    User,
    UserBadge,
    UserProgress,
)
from app.schemas import (
    LearningPathResponse,
    AuthLogin,
    AuthRegister,
    AuthResponse,
    ModuleDetailResponse,
    CommandResponse,
    BadgeResponse,
    DashboardResponse,
    DashboardProgressResponse,
    LabFlagResult,
    LabFlagSubmission,
    LabResponse,
    QuizResponse,
    QuizResult,
    QuizSubmission,
    ProgressResponse,
    ProgressUpdate,
    UserCreate,
    UserResponse,
)

router = APIRouter(prefix="/api/v1")


def has_completed_prerequisites(module_id: int, user_id: int, db: Session) -> bool:
    prerequisite_ids = db.scalars(
        select(ModulePrerequisite.prerequisite_id).where(
            ModulePrerequisite.module_id == module_id
        )
    ).all()
    if not prerequisite_ids:
        return True
    completed_ids = set(
        db.scalars(
            select(UserProgress.module_id).where(
                UserProgress.user_id == user_id,
                UserProgress.module_id.in_(prerequisite_ids),
                UserProgress.status == ProgressStatus.COMPLETED,
            )
        ).all()
    )
    return set(prerequisite_ids).issubset(completed_ids)


def award_available_badges(user_id: int, db: Session) -> None:
    db.flush()
    total_completed = len(
        db.scalars(
            select(UserProgress.module_id).where(
                UserProgress.user_id == user_id,
                UserProgress.status == ProgressStatus.COMPLETED,
            )
        ).all()
    )
    badges = db.scalars(
        select(Badge).where(Badge.required_modules <= total_completed)
    ).all()
    for badge in badges:
        already_awarded = db.scalar(
            select(UserBadge).where(
                UserBadge.user_id == user_id,
                UserBadge.badge_id == badge.id,
            )
        )
        if not already_awarded:
            db.add(UserBadge(user_id=user_id, badge_id=badge.id))


@router.post("/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: AuthRegister, db: Session = Depends(get_db)) -> AuthResponse:
    existing_user = db.scalar(select(User).where(User.email == payload.email))
    if existing_user:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email déjà utilisé")

    user = User(
        email=payload.email,
        display_name=payload.display_name,
        language=payload.language,
        password_hash=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"access_token": create_access_token(user.id), "user": user}


@router.post("/auth/login", response_model=AuthResponse)
def login(payload: AuthLogin, db: Session = Depends(get_db)) -> AuthResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    if not user or not user.password_hash or not verify_password(
        payload.password, user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email ou mot de passe incorrect",
        )
    return {"access_token": create_access_token(user.id), "user": user}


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


@router.get("/paths", response_model=list[LearningPathResponse], dependencies=[Depends(require_course_member)])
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


@router.get("/commands", response_model=list[CommandResponse], dependencies=[Depends(require_course_member)])
def list_commands(
    category: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
) -> list[Command]:
    statement = select(Command).where(Command.is_published.is_(True)).order_by(Command.name)
    if category:
        statement = statement.where(Command.category == category)
    if search:
        pattern = f"%{search.strip()}%"
        statement = statement.where(
            Command.name.ilike(pattern)
            | Command.description.ilike(pattern)
            | Command.syntax.ilike(pattern)
            | Command.usage_example.ilike(pattern)
        )
    return db.scalars(statement).all()


@router.get("/labs", response_model=list[LabResponse], dependencies=[Depends(require_course_member)])
def list_labs(db: Session = Depends(get_db)) -> list[Lab]:
    return db.scalars(
        select(Lab)
        .where(Lab.is_published.is_(True))
        .order_by(Lab.id)
    ).all()


@router.get("/labs/{lab_id}", response_model=LabResponse, dependencies=[Depends(require_course_member)])
def get_lab(lab_id: int, db: Session = Depends(get_db)) -> Lab:
    lab = db.get(Lab, lab_id)
    if not lab or not lab.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Laboratoire introuvable")
    return lab


@router.post("/labs/{lab_id}/flags", response_model=LabFlagResult)
def submit_lab_flag(
    lab_id: int,
    payload: LabFlagSubmission,
    db: Session = Depends(get_db),
    session_user_id: int = Depends(require_session),
) -> LabFlagResult:
    if payload.user_id is not None and payload.user_id != session_user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Accès refusé")
    if not db.get(User, session_user_id):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session invalide")

    lab = db.scalar(
        select(Lab)
        .options(joinedload(Lab.flags))
        .where(Lab.id == lab_id, Lab.is_published.is_(True))
    )
    if not lab:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Laboratoire introuvable")
    submitted_hash = hashlib.sha256(payload.flag.strip().encode("utf-8")).hexdigest()
    matching_flag = next(
        (flag for flag in lab.flags if flag.value_hash == submitted_hash),
        None,
    )
    if not matching_flag:
        attempt = LabAttempt(
            user_id=session_user_id,
            lab_id=lab_id,
            submitted_flag=payload.flag.strip(),
            is_correct=False,
            points=0,
        )
        db.add(attempt)
        db.commit()
        db.refresh(attempt)
        return {
            "correct": False,
            "points": 0,
            "message": "Flag incorrect. Observe les trames et vérifie ton hypothèse.",
            "attempt_id": attempt.id,
        }
    attempt = LabAttempt(
        user_id=session_user_id,
        lab_id=lab_id,
        submitted_flag=payload.flag.strip(),
        is_correct=True,
        points=matching_flag.points,
    )
    db.add(attempt)
    db.commit()
    db.refresh(attempt)
    return {
        "correct": True,
        "points": matching_flag.points,
        "message": "Flag validé. Tu as identifié le signal attendu.",
        "attempt_id": attempt.id,
    }


@router.get("/modules/{module_id}", response_model=ModuleDetailResponse, dependencies=[Depends(require_course_member)])
def get_module(module_id: int, db: Session = Depends(get_db)) -> Module:
    module = db.scalar(
        select(Module)
        .options(joinedload(Module.lessons))
        .where(Module.id == module_id)
    )
    if not module or not module.is_published:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module introuvable")
    return module


@router.get("/modules/{module_id}/quiz", response_model=QuizResponse, dependencies=[Depends(require_course_member)])
def get_quiz(module_id: int, db: Session = Depends(get_db)):
    module = db.scalar(
        select(Module)
        .options(
            joinedload(Module.quiz)
            .joinedload(ModuleQuiz.questions)
            .joinedload(QuizQuestion.options)
        )
        .where(Module.id == module_id, Module.is_published.is_(True))
    )
    if not module or not module.quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz introuvable")
    return module.quiz


@router.post(
    "/users/{user_id}/modules/{module_id}/quiz/submit",
    response_model=QuizResult,
    dependencies=[Depends(require_account)],
)
def submit_quiz(
    user_id: int,
    module_id: int,
    payload: QuizSubmission,
    db: Session = Depends(get_db),
) -> QuizResult:
    if not db.get(User, user_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Utilisateur introuvable")
    module = db.scalar(
        select(Module)
        .options(
            joinedload(Module.quiz)
            .joinedload(ModuleQuiz.questions)
            .joinedload(QuizQuestion.options)
        )
        .where(Module.id == module_id, Module.is_published.is_(True))
    )
    if not module or not module.quiz:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz introuvable")
    if not has_completed_prerequisites(module_id, user_id, db):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Termine les modules précédents avant ce quiz",
        )

    results = []
    correct_answers = 0
    for question in module.quiz.questions:
        selected_option_id = payload.answers.get(question.id)
        correct_option = next((option for option in question.options if option.is_correct), None)
        is_correct = bool(correct_option and selected_option_id == correct_option.id)
        correct_answers += int(is_correct)
        results.append(
            {
                "question_id": question.id,
                "correct": is_correct,
                "explanation": question.explanation,
            }
        )

    score = round((correct_answers / len(module.quiz.questions)) * 100)
    passed = score >= module.quiz.passing_score
    if passed:
        progress = db.scalar(
            select(UserProgress).where(
                UserProgress.user_id == user_id,
                UserProgress.module_id == module_id,
            )
        )
        if progress is None:
            progress = UserProgress(user_id=user_id, module_id=module_id)
            db.add(progress)
        progress.status = ProgressStatus.COMPLETED
        progress.progress_percent = 100
        award_available_badges(user_id, db)
    db.commit()
    return {"score": score, "passed": passed, "results": results}


@router.put(
    "/users/{user_id}/progress/{module_id}",
    response_model=ProgressResponse,
    dependencies=[Depends(require_account)],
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
    if not has_completed_prerequisites(module_id, user_id, db):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Termine les modules précédents avant de continuer",
        )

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
    if payload.status == ProgressStatus.COMPLETED:
        award_available_badges(user_id, db)
    db.commit()
    db.refresh(progress)
    return progress


@router.get("/users/{user_id}/progress", response_model=list[ProgressResponse], dependencies=[Depends(require_account)])
def list_progress(user_id: int, db: Session = Depends(get_db)) -> list[UserProgress]:
    if not db.get(User, user_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Utilisateur introuvable")
    return db.scalars(
        select(UserProgress)
        .where(UserProgress.user_id == user_id)
        .order_by(UserProgress.updated_at.desc())
    ).all()


@router.get("/users/{user_id}/badges", response_model=list[BadgeResponse], dependencies=[Depends(require_account)])
def list_badges(user_id: int, db: Session = Depends(get_db)) -> list[dict]:
    if not db.get(User, user_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Utilisateur introuvable")
    awarded = db.scalars(
        select(UserBadge)
        .options(joinedload(UserBadge.badge))
        .where(UserBadge.user_id == user_id)
        .order_by(UserBadge.awarded_at)
    ).all()
    return [
        {
            "id": item.badge.id,
            "slug": item.badge.slug,
            "name": item.badge.name,
            "description": item.badge.description,
            "icon": item.badge.icon,
            "required_modules": item.badge.required_modules,
            "awarded_at": item.awarded_at,
        }
        for item in awarded
    ]


@router.get("/users/{user_id}/dashboard", response_model=DashboardResponse, dependencies=[Depends(require_account)])
def get_dashboard(user_id: int, db: Session = Depends(get_db)) -> dict:
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Utilisateur introuvable")

    total_modules = db.scalar(
        select(func.count(Module.id)).where(Module.is_published.is_(True))
    )
    if total_modules is None:
        total_modules = 0
    progress_items = db.scalars(
        select(UserProgress)
        .options(joinedload(UserProgress.module))
        .where(UserProgress.user_id == user_id)
        .order_by(UserProgress.updated_at.desc())
    ).all()
    completed_modules = sum(
        item.status == ProgressStatus.COMPLETED for item in progress_items
    )
    badges = db.scalars(
        select(UserBadge)
        .options(joinedload(UserBadge.badge))
        .where(UserBadge.user_id == user_id)
        .order_by(UserBadge.awarded_at)
    ).all()
    recent_progress = [
        {
            "module_id": item.module_id,
            "module_title": item.module.title,
            "module_level": item.module.level,
            "status": item.status,
            "progress_percent": item.progress_percent,
            "updated_at": item.updated_at,
        }
        for item in progress_items[:8]
    ]
    return {
        "user": user,
        "total_modules": total_modules,
        "completed_modules": completed_modules,
        "progress_percent": round((completed_modules / total_modules) * 100)
        if total_modules
        else 0,
        "badges": [
            {
                "id": item.badge.id,
                "slug": item.badge.slug,
                "name": item.badge.name,
                "description": item.badge.description,
                "icon": item.badge.icon,
                "required_modules": item.badge.required_modules,
                "awarded_at": item.awarded_at,
            }
            for item in badges
        ],
        "recent_progress": recent_progress,
        "completed_labs": len(
            {
                attempt.lab_id
                for attempt in db.scalars(
                    select(LabAttempt).where(
                        LabAttempt.user_id == user_id,
                        LabAttempt.is_correct.is_(True),
                    )
                ).all()
            }
        ),
        "total_lab_points": db.scalar(
            select(func.coalesce(func.sum(LabAttempt.points), 0)).where(
                LabAttempt.user_id == user_id,
                LabAttempt.is_correct.is_(True),
            )
        )
        or 0,
    }
