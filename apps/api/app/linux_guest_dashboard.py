#!/usr/bin/python3

import argparse
import csv
from pathlib import Path
from tempfile import NamedTemporaryFile
import time


MEASUREMENTS = Path("/home/student/mesures.csv")
POSITION = Path("/home/student/.autosec-tableau")


def set_position(position: int):
    with NamedTemporaryFile(mode="w", dir=POSITION.parent, delete=False, encoding="ascii") as file:
        file.write(str(position))
    try:
        Path(file.name).replace(POSITION)
    finally:
        Path(file.name).unlink(missing_ok=True)


def show_measurement(row):
    speed = row.get("vitesse_kmh") or row["vitesse_affichee_kmh"]
    values = [f"{row['temps_s']} s", f"{speed} km/h", f"{row['rpm']} tr/min"]
    if "vitesse_reference_kmh" in row:
        values.append(f"référence {row['vitesse_reference_kmh']} km/h")
    if "retard_ms" in row:
        values.append(f"retard {row['retard_ms']} ms")
    print("  |  ".join(values), flush=True)


def follow(rows):
    shown = None
    while True:
        try:
            position = int(POSITION.read_text(encoding="ascii"))
        except (FileNotFoundError, ValueError):
            position = 0
        if 0 <= position < len(rows) and position != shown:
            show_measurement(rows[position])
            shown = position
        time.sleep(0.25)


def main():
    parser = argparse.ArgumentParser(description="Pilote les mesures synthétiques du combiné AutoSec, hors ligne.")
    parser.add_argument("position", type=int, nargs="?", help="indice de la mesure, à partir de 0")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--lecture", action="store_true", help="rejouer la série dans le combiné web")
    modes.add_argument("--suivre", action="store_true", help="afficher les mesures dans un second terminal")
    args = parser.parse_args()
    if args.position is not None and (args.lecture or args.suivre):
        parser.error("choisis une position ou un mode de lecture")
    try:
        with MEASUREMENTS.open(newline="", encoding="utf-8") as file:
            rows = list(csv.DictReader(file))
            if not rows or not {"temps_s", "rpm"}.issubset(rows[0]) or not {"vitesse_kmh", "vitesse_affichee_kmh"}.intersection(rows[0]):
                parser.error("le fichier mesures.csv ne contient aucune série de mesures valide")
    except (OSError, csv.Error, UnicodeError) as error:
        parser.error(f"le fichier mesures.csv est indisponible ({error})")
    try:
        if args.suivre:
            follow(rows)
        elif args.lecture:
            for index, row in enumerate(rows):
                if index > 0:
                    time.sleep(1)
                set_position(index)
                show_measurement(row)
        elif args.position is None:
            for index, row in enumerate(rows):
                print(f"{index} : {row['temps_s']} s")
        else:
            if not 0 <= args.position < len(rows):
                parser.error(f"choisis une position entre 0 et {len(rows) - 1}")
            set_position(args.position)
            seconds = rows[args.position]["temps_s"]
            print(f"Tableau de bord positionné sur la mesure {args.position} ({seconds} s).")
    except KeyboardInterrupt:
        print()


if __name__ == "__main__":
    main()
