"""Local Linux workspaces. The API connects to private VM serial devices only."""

import asyncio
from contextlib import asynccontextmanager, suppress
import csv
from dataclasses import dataclass, field
from hashlib import sha256
from io import BytesIO, StringIO
import json
import logging
import os
from pathlib import Path
import secrets
import shutil
import subprocess
import time
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request, WebSocket, WebSocketDisconnect, WebSocketException
from pydantic import BaseModel, Field
from pycdlib import PyCdlib
from starlette.requests import HTTPConnection

from app.auth import web_member
from app.linux_terminal import MAX_TERMINALS, TerminalChannels, TerminalHistory


def require_linux_member(connection: HTTPConnection):
    member = web_member(connection)
    if not member:
        if connection.scope["type"] == "websocket":
            raise WebSocketException(code=1008)
        raise HTTPException(401, "Connecte-toi pour utiliser l’atelier Linux.")
    connection.state.member = member


router = APIRouter(prefix="/api/v1/linux-lab", tags=["linux-lab"], dependencies=[Depends(require_linux_member)])
log = logging.getLogger(__name__)
origin = "http://localhost:3000"
loopback = {"127.0.0.1", "::1"}
max_sessions = 2
idle_seconds = 900
max_age_seconds = 5400
console_limit = 32768
rpc_limit = 262144
module_dir = Path(__file__).resolve().parent
lab_data = module_dir.parents[1] / "web" / "data" / "linuxLabTelemetry.json"
lab_profiles = lab_data.with_name("linuxLabProfiles.json")


class RunnerUnavailable(Exception):
    pass


class SessionPaused(Exception):
    pass


@dataclass(frozen=True)
class Runner:
    executable: str
    image: Path
    work_root: Path

    @classmethod
    def configured(cls, lab_id: int = 1):
        local_data = os.environ.get("LOCALAPPDATA")
        cache = (Path(local_data) if local_data else Path.home() / ".local" / "share") / "AutoSecAcademy" / "linux"
        base = cache / "autosec-ubuntu-base.vdi"
        image = Path(os.environ.get("AUTOSEC_LINUX_LAB_IMAGE", base))
        windows_vbox = Path(os.environ.get("ProgramFiles", r"C:\Program Files")) / "Oracle" / "VirtualBox" / "VBoxManage.exe"
        path = os.environ.get("AUTOSEC_LINUX_LAB_VBOX") or shutil.which("VBoxManage")
        if not path and os.name == "nt":
            path = windows_vbox
        exercise_data = lab_data if lab_id == 1 else lab_profiles
        if not path or not image.is_file() or not Path(path).is_file() or not exercise_data.is_file():
            return None
        root = Path(os.environ.get("AUTOSEC_LINUX_LAB_WORKDIR", image.parent / "sessions")).resolve()
        return cls(str(Path(path).resolve()), image.resolve(), root)

    async def vbox(self, *args: str, timeout: int = 75):
        options = {"creationflags": subprocess.CREATE_NO_WINDOW} if os.name == "nt" else {}
        process = await asyncio.create_subprocess_exec(
            self.executable, *args,
            stdin=asyncio.subprocess.DEVNULL,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
            **options,
        )
        try:
            out, error = await asyncio.wait_for(process.communicate(), timeout)
        except (TimeoutError, asyncio.CancelledError):
            process.kill()
            await process.wait()
            raise
        if process.returncode:
            log.warning("VBoxManage %s: %s", args[0], error.decode(errors="replace").strip()[:750])
            raise RunnerUnavailable(args[0])
        return out.decode(errors="replace")


starter = '''import csv

with open("mesures.csv", newline="", encoding="utf-8") as fichier:
    mesures = list(csv.DictReader(fichier))

vitesse_max = max(int(mesure["vitesse_kmh"]) for mesure in mesures)
print(f"{len(mesures)} mesures analysées")
print(f"Vitesse maximale : {vitesse_max} km/h")
'''


def session_mac(session_id: UUID):
    return "02" + session_id.hex[:10]


def guest_exercise_files(lab_id: int) -> tuple[str, str]:
    csv_content = StringIO(newline="")
    writer = csv.writer(csv_content, lineterminator="\n")
    if lab_id == 1:
        samples = json.loads(lab_data.read_text(encoding="utf-8"))
        writer.writerow(("temps_s", "vitesse_kmh", "rpm"))
        writer.writerows((sample["time"], sample["speed"], sample["rpm"]) for sample in samples)
        return csv_content.getvalue(), starter

    profile = json.loads(lab_profiles.read_text(encoding="utf-8"))[str(lab_id)]
    writer.writerow(profile["columns"])
    writer.writerows(profile["rows"])
    return csv_content.getvalue(), profile["starter"]


def create_seed(destination: Path, session_id: UUID, lab_id: int = 1):
    csv_file, python_file = guest_exercise_files(lab_id)
    service = """[Unit]
Description=AutoSec Academy Python editor
[Service]
User=student
Group=student
SupplementaryGroups=dialout
WorkingDirectory=/home/student
ExecStart=/usr/bin/python3 -I -B /usr/local/lib/autosec/editor.py
Restart=on-failure
[Install]
WantedBy=multi-user.target
"""
    terminals = """[Unit]
Description=AutoSec Academy Bash terminals
Conflicts=serial-getty@ttyS0.service
Before=autosec-python.service
[Service]
User=student
Group=student
SupplementaryGroups=dialout
WorkingDirectory=/home/student
ExecStart=/usr/bin/python3 -I -B /usr/local/lib/autosec/terminal.py
Restart=on-failure
[Install]
WantedBy=multi-user.target
"""
    files = [
        {"path": "/usr/local/lib/autosec/editor.py", "content": (module_dir / "linux_guest.py").read_text(encoding="utf-8")},
        {"path": "/usr/local/lib/autosec/terminal.py", "content": (module_dir / "linux_guest_terminal.py").read_text(encoding="utf-8")},
        {"path": "/usr/local/bin/autosec-tableau", "permissions": "0755",
         "content": (module_dir / "linux_guest_dashboard.py").read_text(encoding="utf-8")},
        {"path": "/usr/local/lib/autosec/setup.sh", "content": (module_dir / "linux_guest_setup.sh").read_text(encoding="utf-8")},
        {"path": "/etc/systemd/system/autosec-python.service", "content": service},
        {"path": "/etc/systemd/system/autosec-terminal.service", "content": terminals},
        {"path": "/etc/apt/apt.conf.d/99autosec-manual", "content": 'APT::Periodic::Enable "0";\n'},
        {"path": "/home/student/mesures.csv", "content": csv_file, "owner": "student:student", "defer": True},
        {"path": "/home/student/atelier.py", "content": python_file, "owner": "student:student", "defer": True},
    ]
    cloud_config = {
        "users": [{"name": "student", "shell": "/bin/bash", "groups": "dialout", "lock_passwd": True,
                   "sudo": "ALL=(ALL) NOPASSWD:ALL"}],
        "disable_root": True,
        "ssh_pwauth": False,
        "package_update": False,
        "package_upgrade": False,
        "bootcmd": [["systemctl", "mask", "--now", "apt-daily.timer", "apt-daily-upgrade.timer"]],
        "write_files": files,
        "runcmd": [["/bin/bash", "/usr/local/lib/autosec/setup.sh"]],
    }
    iso = PyCdlib()
    iso.new(interchange_level=3, vol_ident="CIDATA", rock_ridge="1.09", joliet=3)
    mac = session_mac(session_id)
    network = {"version": 2, "ethernets": {"lab0": {
        "match": {"macaddress": ":".join(mac[i:i + 2] for i in range(0, len(mac), 2))},
        "set-name": "lab0", "addresses": ["192.0.2.10/24"], "optional": True,
    }}}
    seed_files = {
        "user-data": "#cloud-config\n" + json.dumps(cloud_config, ensure_ascii=False),
        "meta-data": json.dumps({"instance-id": str(session_id), "local-hostname": "autosec-lab"}),
        "network-config": json.dumps(network),
    }
    for name, contents in seed_files.items():
        payload = contents.encode("utf-8")
        iso.add_fp(BytesIO(payload), len(payload), f"/{name.replace('-', '').upper()};1",
                   rr_name=name, joliet_path=f"/{name}")
    try:
        iso.write(str(destination))
    finally:
        iso.close()


async def open_serial(path: str):
    deadline = time.monotonic() + 105
    while time.monotonic() < deadline:
        try:
            if os.name != "nt":
                return await asyncio.open_unix_connection(path, limit=rpc_limit)
            loop = asyncio.get_running_loop()
            reader = asyncio.StreamReader(limit=rpc_limit)
            protocol = asyncio.StreamReaderProtocol(reader)
            transport, _ = await loop.create_pipe_connection(lambda: protocol, path)
            return reader, asyncio.StreamWriter(transport, protocol, reader, loop)
        except OSError:
            await asyncio.sleep(0.3)
    raise RunnerUnavailable("serial")


@dataclass
class Session:
    id: UUID
    token: str
    runner: Runner
    lab_id: int = field(default=1, kw_only=True)
    owner: str | None = field(default=None, kw_only=True)
    created: float = field(default_factory=time.monotonic)
    touched: float = field(default_factory=time.monotonic)
    boot: asyncio.Task | None = None
    registered: bool = False
    owns_folder: bool = False
    closing: bool = False
    paused_at: float | None = None
    token_digest: str | None = None
    lifecycle_lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    terminals: TerminalChannels = field(default_factory=TerminalChannels)
    editor_lock: asyncio.Lock = field(default_factory=asyncio.Lock)
    editor: tuple | None = None

    @property
    def name(self):
        return f"AutoSec-Lab-{self.id.hex}"

    @property
    def folder(self):
        return self.runner.work_root / self.name

    @property
    def paused(self):
        return self.paused_at is not None

    @property
    def saved_state_file(self):
        return self.folder / "resume.json"

    def digest(self):
        return self.token_digest or sha256(self.token.encode()).hexdigest()

    def serial_path(self, channel: int):
        if os.name == "nt":
            return f"\\\\.\\pipe\\{self.name}-{channel}"
        return str(self.folder / f"serial{channel}")

    async def start(self):
        self.folder.mkdir(parents=True, exist_ok=False)
        self.owns_folder = True
        seed = self.folder / "seed.iso"
        disk = self.folder / "ubuntu.vdi"
        await asyncio.to_thread(create_seed, seed, self.id, self.lab_id)
        await self.runner.vbox("createvm", "--name", self.name, "--ostype", "Ubuntu_64",
                               "--basefolder", str(self.folder), "--register")
        self.registered = True
        await self.runner.vbox(
            "modifyvm", self.name, "--firmware", "efi", "--cpus", "1", "--memory", "1024",
            "--nic1", "intnet", "--intnet1", self.name, "--macaddress1", session_mac(self.id),
            "--usb", "off", "--clipboard-mode", "disabled",
            "--drag-and-drop", "disabled", "--boot1", "disk", "--boot2", "none",
            "--uart1", "0x3f8", "4", "--uart-mode1", "server", self.serial_path(1),
            "--uart2", "0x2f8", "3", "--uart-mode2", "server", self.serial_path(2),
        )
        await self.runner.vbox("clonemedium", "disk", str(self.runner.image), str(disk), "--format", "VDI", timeout=110)
        await self.runner.vbox("storagectl", self.name, "--name", "SATA", "--add", "sata", "--controller", "IntelAhci")
        await self.runner.vbox("storageattach", self.name, "--storagectl", "SATA", "--port", "0",
                               "--device", "0", "--type", "hdd", "--medium", str(disk))
        await self.runner.vbox("storageattach", self.name, "--storagectl", "SATA", "--port", "1",
                               "--device", "0", "--type", "dvddrive", "--medium", str(seed))
        await self.runner.vbox("startvm", self.name, "--type", "headless")

    async def wait(self):
        if self.boot:
            await asyncio.shield(self.boot)

    def disconnect_editor(self):
        if self.editor:
            self.editor[1].close()
            self.editor = None

    def record_pause(self, now):
        state = {
            "version": 1, "lab": self.lab_id, "tokenDigest": self.digest(),
            "owner": self.owner,
            "activeSeconds": max(0, now - self.created), "terminals": self.terminals.snapshot(),
        }
        pending = self.saved_state_file.with_suffix(".pending")
        pending.write_text(json.dumps(state), encoding="utf-8")
        pending.replace(self.saved_state_file)

    async def suspend(self):
        async with self.lifecycle_lock:
            if self.closing:
                raise RunnerUnavailable("closing")
            if self.paused:
                return
            await self.wait()
            async with self.terminals.lock, self.editor_lock:
                now = time.monotonic()
                await asyncio.to_thread(self.record_pause, now)
                self.terminals.disconnect()
                self.disconnect_editor()
                try:
                    await self.runner.vbox("controlvm", self.name, "savestate", timeout=120)
                except (OSError, TimeoutError, RunnerUnavailable):
                    # A timeout can arrive after VirtualBox has committed the state.
                    state = await self.runner.vbox("showvminfo", self.name, "--machinereadable", timeout=15)
                    if 'VMState="saved"' not in state:
                        self.saved_state_file.unlink(missing_ok=True)
                        raise
                self.paused_at = now

    async def resume(self):
        async with self.lifecycle_lock:
            if self.closing:
                raise RunnerUnavailable("closing")
            if self.paused_at is None:
                return
            await self.runner.vbox("startvm", self.name, "--type", "headless")
            now = time.monotonic()
            self.created += now - self.paused_at
            self.paused_at = None
            self.touched = now
            try:
                self.saved_state_file.unlink(missing_ok=True)
            except OSError as error:
                log.warning("Métadonnées de pause Ubuntu : %s", error)

    async def destroy(self):
        if self.boot:
            with suppress(Exception, asyncio.CancelledError):
                await asyncio.shield(self.boot)
        self.terminals.close()
        self.disconnect_editor()
        if self.registered:
            configuration = await self.runner.vbox("showvminfo", self.name, "--machinereadable", timeout=15)
            if 'VMState="running"' in configuration or 'VMState="paused"' in configuration:
                await self.runner.vbox("controlvm", self.name, "poweroff", timeout=20)
            await self.runner.vbox("unregistervm", self.name, "--delete", timeout=35)
            self.registered = False
        if self.owns_folder and self.folder.exists() and self.folder.resolve().parent == self.runner.work_root:
            for attempt in range(10):
                try:
                    await asyncio.to_thread(shutil.rmtree, self.folder)
                    break
                except PermissionError:
                    if attempt == 9:
                        raise
                    await asyncio.sleep(0.5)
            self.owns_folder = False

    async def exchange(self, action: str, source=None):
        await self.wait()
        async with self.editor_lock:
            if self.paused:
                raise SessionPaused()
            if self.editor is None:
                self.editor = await open_serial(self.serial_path(2))
            reader, writer = self.editor
            request_id = uuid4().hex
            payload = {"id": request_id, "action": action, "source": source}
            deadline = time.monotonic() + (330 if action == "ping" else 18)
            while time.monotonic() < deadline:
                writer.write((json.dumps(payload, ensure_ascii=False) + "\n").encode("utf-8"))
                await writer.drain()
                try:
                    interval = 3 if action == "ping" else 12
                    while line := await asyncio.wait_for(reader.readline(), min(interval, max(0.1, deadline - time.monotonic()))):
                        result = json.loads(line)
                        if isinstance(result, dict) and result.get("id") == request_id and "action" not in result:
                            return result
                    break
                except (UnicodeError, json.JSONDecodeError):
                    continue
                except TimeoutError:
                    if action != "ping":
                        break
            raise RunnerUnavailable("editor")


sessions: dict[UUID, Session] = {}
manager_lock = asyncio.Lock()


def expired(session: Session, now: float):
    return not session.paused and (now - session.touched > idle_seconds or now - session.created > max_age_seconds)


async def remove(session: Session, *, preserve_saved=False, only_expired=False):
    async with session.lifecycle_lock:
        if (preserve_saved and session.paused) or (only_expired and not expired(session, time.monotonic())):
            return
        session.closing = True
        try:
            await session.destroy()
        except BaseException:
            session.closing = False
            raise
        sessions.pop(session.id, None)


async def restore_saved_sessions():
    runner = Runner.configured()
    if runner is None:
        return
    for manifest in runner.work_root.glob("AutoSec-Lab-*/resume.json"):
        if len(sessions) >= max_sessions:
            break
        try:
            session_id = UUID(manifest.parent.name.removeprefix("AutoSec-Lab-"))
            if manifest.is_symlink() or manifest.stat().st_size > 5_000_000:
                continue
            if manifest.parent.resolve() != runner.work_root / f"AutoSec-Lab-{session_id.hex}":
                continue
            state = json.loads(manifest.read_text(encoding="utf-8"))
            digest, lab = state["tokenDigest"], state["lab"]
            if state["version"] != 1 or len(digest) != 64 or len(bytes.fromhex(digest)) != 32 or type(lab) is not int or lab not in (1, 2, 3):
                continue
            now = time.monotonic()
            runtime = max(0, min(max_age_seconds, float(state["activeSeconds"])))
            session = Session(session_id, "", runner, lab_id=lab, owner=state.get("owner"), created=now - runtime,
                              registered=True, owns_folder=True, paused_at=now, token_digest=digest)
            session.terminals.restore(state["terminals"])
            vm = await runner.vbox("showvminfo", session.name, "--machinereadable", timeout=15)
            if 'VMState="saved"' in vm:
                sessions[session_id] = session
        except (OSError, ValueError, TypeError, KeyError, TimeoutError, RunnerUnavailable) as error:
            log.warning("État Ubuntu en pause ignoré : %s", error)


async def reap():
    while True:
        await asyncio.sleep(20)
        now = time.monotonic()
        async with manager_lock:
            inactive = [s for s in sessions.values() if expired(s, now)]
            await asyncio.gather(*(remove(s, only_expired=True) for s in inactive), return_exceptions=True)


@asynccontextmanager
async def workspace_runtime():
    await restore_saved_sessions()
    task = asyncio.create_task(reap())
    try:
        yield
    finally:
        task.cancel()
        with suppress(asyncio.CancelledError):
            await task
        await asyncio.gather(*(remove(s, preserve_saved=True) for s in list(sessions.values())), return_exceptions=True)


def local_request(request):
    return request.client and request.client.host in loopback and request.headers.get("origin") == origin


def require_local(request: Request):
    if not local_request(request):
        raise HTTPException(403, "Cet atelier s’utilise depuis AutoSec Academy en local.")


def authorized_session(session_id: UUID, token: str, member: str | None = None):
    session = sessions.get(session_id)
    if not session or session.closing or len(token) > 128 or not secrets.compare_digest(session.digest(), sha256(token.encode()).hexdigest()):
        return None
    if session.owner is not None and session.owner != member:
        return None
    if member is not None and session.owner is None:
        session.owner = member
    session.touched = time.monotonic()
    return session


def require_session(request: Request, session_id: UUID, authorization: str):
    require_local(request)
    session = authorized_session(session_id, authorization.removeprefix("Bearer "), request.state.member) if authorization.startswith("Bearer ") else None
    if not session:
        raise HTTPException(404, "Cette session Linux est introuvable ou a expiré.")
    return session


class PythonSource(BaseModel):
    source: str = Field(max_length=32768)


class SessionRequest(BaseModel):
    labId: int = Field(default=1, strict=True, ge=1, le=3)


@router.get("/status")
async def status(request: Request, labId: int = Query(default=1, ge=1, le=3)):
    require_local(request)
    return {
        "available": Runner.configured(labId) is not None,
        "terminalVersion": 2, "terminalLimit": MAX_TERMINALS, "suspendSupported": True,
    }


@router.post("/sessions", status_code=201)
async def start(request: Request, body: SessionRequest | None = None):
    require_local(request)
    lab_id = body.labId if body is not None else 1
    runner = Runner.configured(lab_id)
    if runner is None:
        raise HTTPException(503, "Le moteur Ubuntu local est indisponible.")
    async with manager_lock:
        if len(sessions) >= max_sessions:
            raise HTTPException(429, "Les deux places Linux locales sont occupées, y compris les sessions en pause.")
        session = Session(uuid4(), secrets.token_urlsafe(32), runner, lab_id=lab_id, owner=request.state.member)
        sessions[session.id] = session
        session.boot = asyncio.create_task(session.start())
    return {"id": session.id, "token": session.token, "labId": session.lab_id}


@router.get("/sessions/{session_id}/state")
async def session_state(request: Request, session_id: UUID, authorization: str = Header(default="")):
    session = require_session(request, session_id, authorization)
    return {"paused": session.paused, "labId": session.lab_id}


@router.post("/sessions/{session_id}/power/{action}")
async def set_power(request: Request, session_id: UUID, action: Literal["pause", "resume"], authorization: str = Header(default="")):
    session = require_session(request, session_id, authorization)
    try:
        if action == "pause":
            await session.suspend()
        else:
            await session.resume()
    except (OSError, TimeoutError, RunnerUnavailable) as error:
        log.warning("Pause ou reprise de la session Ubuntu : %s", error)
        raise HTTPException(503, "La pause ou la reprise d’Ubuntu a échoué. Réessaie.") from error
    return {"paused": session.paused, "labId": session.lab_id}


@router.delete("/sessions/{session_id}")
async def end(request: Request, session_id: UUID, authorization: str = Header(default="")):
    async with manager_lock:
        session = require_session(request, session_id, authorization)
        try:
            await remove(session)
        except (OSError, TimeoutError, RunnerUnavailable) as error:
            log.warning("Nettoyage de la session Ubuntu : %s", error)
            raise HTTPException(503, "La session n’a pas pu être fermée. Réessaie.") from error
    return {"closed": True}


async def editor_operation(session: Session, action: str, source=None):
    if source is not None and len(source.encode("utf-8")) > 32768:
        raise HTTPException(422, "Le fichier dépasse 32 Kio.")
    try:
        response = await session.exchange(action, source)
    except SessionPaused as error:
        raise HTTPException(409, "La session Ubuntu est en pause.") from error
    except (OSError, TimeoutError, RunnerUnavailable, ValueError) as error:
        log.warning("Atelier Linux : %s", error)
        raise HTTPException(503, "Ubuntu ou l’éditeur Python est indisponible. Réinitialise la session.") from error
    if "error" in response:
        raise HTTPException(422, "Le fichier ou le programme Python est indisponible dans cette session.")
    response.pop("id", None)
    return response


@router.get("/sessions/{session_id}/python")
async def python_read(request: Request, session_id: UUID, authorization: str = Header(default="")):
    session = require_session(request, session_id, authorization)
    await editor_operation(session, "ping")
    contents = await editor_operation(session, "read")
    return {**contents, "labId": session.lab_id}


@router.put("/sessions/{session_id}/python")
async def python_save(request: Request, session_id: UUID, body: PythonSource, authorization: str = Header(default="")):
    return await editor_operation(require_session(request, session_id, authorization), "save", body.source)


@router.post("/sessions/{session_id}/python/run")
async def python_run(request: Request, session_id: UUID, body: PythonSource, authorization: str = Header(default="")):
    return await editor_operation(require_session(request, session_id, authorization), "run", body.source)


@router.delete("/sessions/{session_id}/terminals/{channel}")
async def close_terminal(request: Request, session_id: UUID, channel: UUID, authorization: str = Header(default="")):
    session = require_session(request, session_id, authorization)
    channels = session.terminals
    async with channels.lock:
        if session.paused:
            raise HTTPException(409, "La session Ubuntu est en pause.")
        history = channels.histories.get(channel)
        if history and not history.exited:
            try:
                await channels.send(channel, "close")
            except OSError as error:
                raise HTTPException(503, "La fermeture du terminal a échoué. Réessaie.") from error
        if history:
            history.exited = True
            history.changed.set()
            channels.histories.pop(channel)
    return {"closed": True}


@router.websocket("/sessions/{session_id}/terminals/{channel}")
async def terminal(websocket: WebSocket, session_id: UUID, channel: UUID):
    if not local_request(websocket):
        await websocket.close(1008)
        return
    await websocket.accept()
    tasks = []
    try:
        token = await asyncio.wait_for(websocket.receive_text(), timeout=4)
        session = authorized_session(session_id, token, websocket.state.member)
        if not session or session.paused:
            await websocket.close(1008)
            return
        channels = session.terminals
        async with channels.lock:
            if session.paused or session.closing:
                await websocket.close(1008)
                return
            history = channels.histories.get(channel)
            if channels.writer is None and (history is None or not history.exited):
                await session.exchange("ping")
                if session.closing:
                    await websocket.close(1008)
                    return
                channels.attach(*await open_serial(session.serial_path(1)))
            if history is None:
                if len(channels.histories) >= MAX_TERMINALS:
                    await websocket.close(1008)
                    return
                history = TerminalHistory()
                channels.histories[channel] = history
                try:
                    await channels.send(channel, "open")
                except OSError:
                    channels.histories.pop(channel, None)
                    raise
            generation = channels.generation

        async def input_from_browser():
            while True:
                raw = await websocket.receive_text()
                if len(raw.encode("utf-8")) > console_limit:
                    continue
                message = json.loads(raw)
                if not isinstance(message, dict) or history.exited:
                    return
                if (
                    message.get("type") == "input" and isinstance(message.get("data"), str)
                    and len(message["data"].encode("utf-8")) <= 4_096
                ):
                    session.touched = time.monotonic()
                    await channels.send(channel, "input", data=message["data"])
                elif message.get("type") == "resize":
                    cols, rows = message.get("cols"), message.get("rows")
                    if type(cols) is int and type(rows) is int and 20 <= cols <= 240 and 8 <= rows <= 80:
                        await channels.send(channel, "resize", cols=cols, rows=rows)

        async def output_to_browser():
            cursor = history.offset
            revision = -1
            await websocket.send_json({"type": "connected"})
            while channels.generation == generation:
                history.changed.clear()
                if revision != channels.position_revision:
                    revision = channels.position_revision
                    if channels.position is not None:
                        await websocket.send_json({"type": "dashboard", "position": channels.position, "revision": revision})
                start = max(0, cursor - history.offset)
                output = bytes(history.output[start:])
                cursor = history.offset + len(history.output)
                if output:
                    await websocket.send_bytes(output)
                if history.exited:
                    await websocket.send_json({"type": "exit"})
                    return
                await history.changed.wait()

        tasks = [asyncio.create_task(input_from_browser()), asyncio.create_task(output_to_browser())]
        await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
    except (TimeoutError, OSError, RunnerUnavailable, WebSocketDisconnect, ValueError) as error:
        if not isinstance(error, WebSocketDisconnect):
            log.warning("Terminal Ubuntu : %s", error)
    finally:
        for task in tasks:
            task.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
        with suppress(RuntimeError, WebSocketDisconnect):
            await websocket.close()
