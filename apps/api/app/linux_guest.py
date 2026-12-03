"""Editor protocol for the isolated Ubuntu guest. Runs inside the VM only."""

import json
import os
from pathlib import Path
import resource
import signal
import subprocess
import tempfile
import tty


SOURCE = Path("/home/student/atelier.py")
MAX_SOURCE = 32_768
MAX_OUTPUT = 24_576


def run_source() -> dict:
    with tempfile.TemporaryFile() as log:
        def limit_output():
            resource.setrlimit(resource.RLIMIT_FSIZE, (MAX_OUTPUT, MAX_OUTPUT))

        process = subprocess.Popen(
            ["/usr/bin/python3", "-B", str(SOURCE)],
            stdin=subprocess.DEVNULL,
            stdout=log,
            stderr=subprocess.STDOUT,
            start_new_session=True,
            preexec_fn=limit_output,
        )
        timed_out = False
        try:
            process.wait(timeout=8)
        except subprocess.TimeoutExpired:
            timed_out = True
        finally:
            try:
                os.killpg(process.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            process.wait()
        log.seek(0)
        output = log.read(MAX_OUTPUT)
    return {
        "output": output.decode("utf-8", errors="replace"),
        "exitCode": 124 if timed_out else process.returncode,
        "timedOut": timed_out,
        "truncated": len(output) == MAX_OUTPUT,
    }


def execute(request: dict) -> dict:
    action = request.get("action")
    if action == "ping":
        return {"ready": True}
    if action == "read":
        with SOURCE.open("rb") as source_file:
            source = source_file.read(MAX_SOURCE + 1)
        if len(source) > MAX_SOURCE:
            return {"error": "Le fichier dépasse 32 Kio."}
        return {"source": source.decode("utf-8", errors="replace")}
    if action not in {"save", "run"} or not isinstance(request.get("source"), str):
        return {"error": "Action inconnue."}
    source = request["source"].encode("utf-8")
    if len(source) > MAX_SOURCE:
        return {"error": "Le fichier dépasse 32 Kio."}
    SOURCE.write_bytes(source)
    return run_source() if action == "run" else {"saved": True}


def main():
    fd = os.open("/dev/ttyS1", os.O_RDWR | os.O_NOCTTY)
    tty.setraw(fd, when=0)
    with os.fdopen(os.dup(fd), "rb") as reader, os.fdopen(fd, "wb") as writer:
        while line := reader.readline(262_144):
            request = None
            try:
                request = json.loads(line)
                response = execute(request)
            except (OSError, ValueError, AttributeError, TypeError):
                response = {"error": "Le fichier ou le processus Python est indisponible."}
            reply = {"id": request.get("id") if isinstance(request, dict) else None, **response}
            writer.write((json.dumps(reply, ensure_ascii=False) + "\n").encode("utf-8"))
            writer.flush()


if __name__ == "__main__":
    main()
