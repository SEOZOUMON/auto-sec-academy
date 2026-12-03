#!/usr/bin/python3

import argparse
import csv
from pathlib import Path
from tempfile import NamedTemporaryFile


def main():
    parser = argparse.ArgumentParser(description="Sélectionne une mesure synthétique du tableau de bord.")
    parser.add_argument("position", type=int, nargs="?", help="indice de la mesure, à partir de 0")
    args = parser.parse_args()
    with Path("/home/student/mesures.csv").open(newline="", encoding="utf-8") as file:
        reader = csv.DictReader(file)
        times = [row["temps_s"] for row in reader]
    if args.position is None:
        for position, seconds in enumerate(times):
            print(f"{position} : {seconds} s")
        return
    if not 0 <= args.position < len(times):
        parser.error(f"choisis une position entre 0 et {len(times) - 1}")
    target = Path("/home/student/.autosec-tableau")
    with NamedTemporaryFile(mode="w", dir=target.parent, delete=False, encoding="ascii") as file:
        file.write(str(args.position))
    Path(file.name).replace(target)
    print(f"Tableau de bord positionné sur la mesure {args.position} ({times[args.position]} s).")


if __name__ == "__main__":
    main()
