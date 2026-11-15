from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import LearningPath, Module, ModuleLesson, PathModule


def seed_initial_content(db: Session) -> None:
    existing_path = db.scalar(
        select(LearningPath).where(LearningPath.slug == "fondamentaux-embarques")
    )
    if not existing_path:
        existing_path = LearningPath(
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
        db.add(existing_path)
        db.add_all(modules)
        db.flush()
        db.add_all(
            [
                PathModule(path_id=existing_path.id, module_id=module.id, order_index=index)
                for index, module in enumerate(modules, start=1)
            ]
        )
    else:
        modules = list(
            db.scalars(
                select(Module)
                .join(PathModule)
                .where(PathModule.path_id == existing_path.id)
                .order_by(PathModule.order_index)
            ).all()
        )

    lesson_content = {
        "introduction-cybersecurite-automobile": [
            (
                "Pourquoi protéger les véhicules ?",
                "Un véhicule moderne échange des données entre de nombreux calculateurs. "
                "La cybersécurité vise à préserver la sécurité, la disponibilité et "
                "l’intégrité de ces échanges.",
            ),
            (
                "Les objectifs du parcours",
                "Tu apprendras à identifier les surfaces d’attaque, comprendre les "
                "protocoles embarqués et raisonner avec une méthodologie défensive.",
            ),
        ],
        "architecture-vehicule-moderne": [
            (
                "Les calculateurs ECU",
                "Un ECU est un système embarqué qui exécute une fonction du véhicule. "
                "Les passerelles contrôlent les échanges entre plusieurs réseaux.",
            ),
            (
                "Les zones de confiance",
                "La segmentation des réseaux et le contrôle des messages réduisent "
                "l’impact potentiel d’un composant compromis.",
            ),
        ],
        "bases-reseaux-can": [
            (
                "Une trame CAN",
                "Une trame CAN contient notamment un identifiant et des données. "
                "L’identifiant sert à l’arbitrage et représente la priorité du message.",
            ),
            (
                "Lire sans agir",
                "Dans un environnement de formation, l’observation des trames doit "
                "précéder toute expérimentation. Les exercices de cette plateforme "
                "utilisent uniquement un bus virtuel isolé.",
            ),
        ],
    }

    for module in modules:
        if not module.lessons and module.slug in lesson_content:
            db.add_all(
                [
                    ModuleLesson(
                        module_id=module.id,
                        title=title,
                        content=content,
                        order_index=index,
                    )
                    for index, (title, content) in enumerate(
                        lesson_content[module.slug], start=1
                    )
                ]
            )
    db.commit()
