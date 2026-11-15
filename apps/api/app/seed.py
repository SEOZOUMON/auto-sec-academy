from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import LearningPath, Module, PathModule


def seed_initial_content(db: Session) -> None:
    existing_path = db.scalar(
        select(LearningPath).where(LearningPath.slug == "fondamentaux-embarques")
    )
    if existing_path:
        return

    path = LearningPath(
        slug="fondamentaux-embarques",
        title="Fondamentaux des systèmes embarqués",
        description="Comprendre les composants, les ECU et les réseaux d’un véhicule.",
        level="beginner",
        order_index=1,
        is_published=True,
    )
    modules = [
        Module(
            slug="introduction-cybersecurite-automobile",
            title="Introduction à la cybersécurité automobile",
            description="Découvrir les enjeux, les acteurs et le vocabulaire du domaine.",
            level="beginner",
            estimated_minutes=25,
            is_published=True,
        ),
        Module(
            slug="architecture-vehicule-moderne",
            title="Architecture d’un véhicule moderne",
            description="Identifier les ECU, les passerelles et les réseaux embarqués.",
            level="beginner",
            estimated_minutes=35,
            is_published=True,
        ),
        Module(
            slug="bases-reseaux-can",
            title="Bases des réseaux CAN",
            description="Lire une trame CAN et comprendre les échanges sur un bus simulé.",
            level="beginner",
            estimated_minutes=40,
            is_published=True,
        ),
    ]
    db.add(path)
    db.add_all(modules)
    db.flush()
    db.add_all(
        [
            PathModule(path_id=path.id, module_id=module.id, order_index=index)
            for index, module in enumerate(modules, start=1)
        ]
    )
    db.commit()
