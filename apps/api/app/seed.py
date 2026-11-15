from sqlalchemy import select
from sqlalchemy.orm import Session
import hashlib

from app.models import (
    LearningPath,
    Module,
    ModuleLesson,
    ModulePrerequisite,
    ModuleQuiz,
    Command,
    Badge,
    Lab,
    LabFlag,
    PathModule,
    QuizOption,
    QuizQuestion,
)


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

    quiz_content = {
        "introduction-cybersecurite-automobile": [
            (
                "Quel est un objectif essentiel de la cybersécurité automobile ?",
                "Protéger l’intégrité, la disponibilité et la sécurité des échanges.",
                [
                    ("Protéger l’intégrité, la disponibilité et la sécurité des échanges.", True),
                    ("Augmenter uniquement la puissance du moteur.", False),
                    ("Supprimer tous les calculateurs.", False),
                ],
            ),
            (
                "Pourquoi utiliser un laboratoire simulé ?",
                "Il permet d’apprendre et d’expérimenter sans agir sur un véhicule réel.",
                [
                    ("Pour éviter toute validation.", False),
                    ("Pour expérimenter dans un environnement contrôlé et isolé.", True),
                    ("Pour contourner les règles de sécurité.", False),
                ],
            ),
        ],
        "architecture-vehicule-moderne": [
            (
                "Quel composant exécute généralement une fonction embarquée ?",
                "Un ECU est un calculateur électronique dédié à une ou plusieurs fonctions.",
                [
                    ("Un ECU.", True),
                    ("Un câble de recharge uniquement.", False),
                    ("Une documentation papier.", False),
                ],
            ),
        ],
        "bases-reseaux-can": [
            (
                "Que contient notamment une trame CAN ?",
                "Une trame CAN contient notamment un identifiant et des données.",
                [
                    ("Un identifiant et des données.", True),
                    ("Uniquement une adresse IP.", False),
                    ("Un fichier vidéo complet.", False),
                ],
            ),
        ],
    }

    for module in modules:
        if module.quiz or module.slug not in quiz_content:
            continue
        quiz = ModuleQuiz(module_id=module.id, passing_score=70)
        db.add(quiz)
        db.flush()
        for question_index, (text, explanation, options) in enumerate(
            quiz_content[module.slug], start=1
        ):
            question = QuizQuestion(
                quiz_id=quiz.id,
                text=text,
                explanation=explanation,
                order_index=question_index,
            )
            db.add(question)
            db.flush()
            db.add_all(
                [
                    QuizOption(
                        question_id=question.id,
                        text=option_text,
                        is_correct=is_correct,
                        order_index=option_index,
                    )
                    for option_index, (option_text, is_correct) in enumerate(
                        options, start=1
                    )
                ]
            )
    db.commit()
    seed_commands(db)


def seed_commands(db: Session) -> None:
    if db.scalar(select(Command).limit(1)):
        return

    commands = [
        Command(
            name="candump",
            category="Observation",
            syntax="candump <interface>",
            description="Observe les trames d’un bus CAN dans un environnement autorisé.",
            usage_example="candump vcan0",
            risk_level="observation",
            official_url="https://manpages.debian.org/testing/can-utils/candump.1.en.html",
            is_published=True,
        ),
        Command(
            name="cansend",
            category="Simulation",
            syntax="cansend <interface> <can_id>#<data>",
            description="Injecte une trame dans un bus de test virtuel. À utiliser uniquement dans le laboratoire isolé.",
            usage_example="cansend vcan0 123#DEADBEEF",
            risk_level="simulation",
            official_url="https://manpages.debian.org/testing/can-utils/cansend.1.en.html",
            is_published=True,
        ),
        Command(
            name="cangen",
            category="Simulation",
            syntax="cangen <interface>",
            description="Génère des trames de test sur une interface CAN virtuelle.",
            usage_example="cangen vcan0",
            risk_level="simulation",
            official_url="https://manpages.debian.org/testing/can-utils/cangen.1.en.html",
            is_published=True,
        ),
        Command(
            name="isotpsniffer",
            category="Diagnostic",
            syntax="isotpsniffer -s <source> -d <destination> <interface>",
            description="Observe des échanges ISO-TP dans un scénario de diagnostic autorisé.",
            usage_example="isotpsniffer -s 7e0 -d 7e8 vcan0",
            risk_level="diagnostic",
            official_url="https://github.com/linux-can/can-utils",
            is_published=True,
        ),
        Command(
            name="ip link",
            category="Configuration",
            syntax="ip link set <interface> up",
            description="Configure l’état d’une interface réseau de test.",
            usage_example="ip link set vcan0 up",
            risk_level="configuration",
            official_url="https://man7.org/linux/man-pages/man8/ip-link.8.html",
            is_published=True,
        ),
    ]
    db.add_all(commands)
    db.commit()


def seed_learning_levels(db: Session) -> None:
    levels = [
        (
            "intermediaire-can-uds",
            "Niveau intermédiaire · Réseaux et diagnostic",
            "Approfondir CAN, CAN-FD, ISO-TP et les bases du diagnostic UDS.",
            "intermediate",
            [
                (
                    "can-fd-et-arbitrage",
                    "CAN-FD et arbitrage",
                    "Comprendre les différences entre CAN classique et CAN-FD.",
                    45,
                ),
                (
                    "iso-tp-transport",
                    "Transport ISO-TP",
                    "Découvrir le transport de messages longs sur un réseau CAN.",
                    40,
                ),
                (
                    "introduction-uds",
                    "Introduction au diagnostic UDS",
                    "Identifier les services de diagnostic dans un scénario simulé.",
                    50,
                ),
            ],
        ),
        (
            "avance-tara-automobile",
            "Niveau avancé · Analyse et méthodologie",
            "Passer de l’observation à l’analyse de risques et à la défense.",
            "advanced",
            [
                (
                    "modelisation-menaces",
                    "Modélisation des menaces",
                    "Construire une première analyse de menace pour une fonction véhicule.",
                    55,
                ),
                (
                    "tara-et-cybersecurite",
                    "Méthodologie TARA",
                    "Évaluer les actifs, scénarios d’attaque et objectifs de sécurité.",
                    60,
                ),
                (
                    "securite-passerelles",
                    "Sécurité des passerelles",
                    "Analyser la segmentation et les contrôles entre réseaux embarqués.",
                    50,
                ),
            ],
        ),
        (
            "expert-ingenierie-cyber",
            "Niveau expert · Ingénierie et conformité",
            "Relier architecture, développement sécurisé, validation et conformité.",
            "expert",
            [
                (
                    "iso-sae-21434",
                    "ISO/SAE 21434",
                    "Situer les activités de cybersécurité dans le cycle de vie véhicule.",
                    70,
                ),
                (
                    "iso-26262-et-cyber",
                    "ISO 26262 et cybersécurité",
                    "Comprendre les interactions entre sûreté de fonctionnement et cyber.",
                    65,
                ),
                (
                    "validation-sil-hil",
                    "Validation SIL et HIL",
                    "Préparer une stratégie de validation sur banc virtuel et matériel.",
                    75,
                ),
            ],
        ),
    ]

    for path_slug, title, description, level, module_specs in levels:
        path = db.scalar(select(LearningPath).where(LearningPath.slug == path_slug))
        if not path:
            path = LearningPath(
                slug=path_slug,
                title=title,
                description=description,
                level=level,
                order_index={"intermediate": 2, "advanced": 3, "expert": 4}[level],
                is_published=True,
            )
            db.add(path)
            db.flush()

        for index, (module_slug, module_title, module_description, minutes) in enumerate(
            module_specs, start=1
        ):
            module = db.scalar(select(Module).where(Module.slug == module_slug))
            if not module:
                module = Module(
                    slug=module_slug,
                    title=module_title,
                    description=module_description,
                    level=level,
                    estimated_minutes=minutes,
                    is_published=True,
                )
                db.add(module)
                db.flush()
            relation = db.scalar(
                select(PathModule).where(
                    PathModule.path_id == path.id,
                    PathModule.module_id == module.id,
                )
            )
            if not relation:
                db.add(PathModule(path_id=path.id, module_id=module.id, order_index=index))
    db.commit()

    ordered_modules = list(
        db.scalars(
            select(Module)
            .join(PathModule)
            .join(LearningPath)
            .where(Module.is_published.is_(True), LearningPath.is_published.is_(True))
            .order_by(LearningPath.order_index, PathModule.order_index)
        ).all()
    )
    for previous, current in zip(ordered_modules, ordered_modules[1:]):
        existing_prerequisite = db.scalar(
            select(ModulePrerequisite).where(
                ModulePrerequisite.module_id == current.id,
                ModulePrerequisite.prerequisite_id == previous.id,
            )
        )
        if not existing_prerequisite:
            db.add(
                ModulePrerequisite(
                    module_id=current.id,
                    prerequisite_id=previous.id,
                )
            )
    db.commit()


def seed_labs(db: Session) -> None:
    if db.scalar(select(Lab).limit(1)):
        return

    lab = Lab(
        slug="observer-bus-can-virtuel",
        title="Observer un bus CAN virtuel",
        description="Analyse un flux de trames simulées et identifie le message associé à la vitesse du véhicule.",
        objectives="Utiliser l’observation, reconnaître un identifiant CAN et documenter une hypothèse sans injecter de trames.",
        difficulty="beginner",
        estimated_minutes=20,
        scenario_type="can_observation",
        is_published=True,
    )
    db.add(lab)
    db.flush()
    db.add(
        LabFlag(
            lab_id=lab.id,
            label="Identifiant du signal vitesse",
            value_hash=hashlib.sha256(b"CAN-OBS-180").hexdigest(),
            points=100,
        )
    )
    db.commit()


def seed_badges(db: Session) -> None:
    if db.scalar(select(Badge).limit(1)):
        return
    db.add_all(
        [
            Badge(
                slug="premier-pas",
                name="Premier pas",
                description="Valider ton premier module de formation.",
                icon="🚀",
                required_modules=1,
            ),
            Badge(
                slug="fondamentaux-solides",
                name="Fondamentaux solides",
                description="Valider les trois modules du niveau débutant.",
                icon="🛡️",
                required_modules=3,
            ),
            Badge(
                slug="parcours-complet",
                name="Parcours complet",
                description="Terminer l’ensemble de la roadmap AutoSec Academy.",
                icon="🏆",
                required_modules=12,
            ),
        ]
    )
    db.commit()
