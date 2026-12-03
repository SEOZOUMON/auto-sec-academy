import asyncio
import base64
import csv
from io import BytesIO
import json
import os
from pathlib import Path
import tempfile
import time
from unittest import TestCase
from unittest.mock import AsyncMock, patch
from uuid import uuid4

import jwt
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pycdlib import PyCdlib
from starlette.requests import Request

from app.linux_lab import (
    Runner, Session, SessionPaused, authorized_session, create_seed, expired, local_request,
    remove, restore_saved_sessions, router, sessions,
)
from app.linux_terminal import HISTORY_BYTES, TerminalChannels, TerminalHistory


def make_profiles(folder: Path) -> Path:
    profiles = folder / "linuxLabProfiles.json"
    profiles.write_text(json.dumps({
        "2": {"columns": ["ligne", "vitesse_reference_kmh"], "rows": [["R02", 30]],
              "starter": "# Compare la référence de vitesse.\n"},
        "3": {"columns": ["ligne", "delai_ms"], "rows": [["R03, témoin", 15]],
              "starter": "# Analyse le journal des délais.\n"},
    }), encoding="utf-8")
    return profiles


class LinuxLabTest(TestCase):
    def test_saved_session_keeps_its_token_shells_and_files_after_api_restart(self):
        async def check():
            with tempfile.TemporaryDirectory() as folder:
                root = Path(folder).resolve()
                runner = Runner("test-vbox", root / "ubuntu.vdi", root)
                session = Session(uuid4(), "test-lease", runner, lab_id=2, registered=True)
                session.folder.mkdir()
                channel = uuid4()
                session.terminals.histories[channel] = TerminalHistory()
                session.terminals.histories[channel].append(b"terminal history")
                sessions[session.id] = session
                with (
                    patch.object(Runner, "configured", return_value=runner),
                    patch.object(Runner, "vbox", new_callable=AsyncMock, return_value='VMState="saved"') as vbox,
                ):
                    await session.suspend()
                    await session.suspend()
                    self.assertTrue(session.paused)
                    self.assertFalse(expired(session, time.monotonic() + 100_000))
                    self.assertNotIn("test-lease", session.saved_state_file.read_text(encoding="utf-8"))
                    with self.assertRaises(SessionPaused):
                        await session.exchange("read")
                    await remove(session, preserve_saved=True)
                    sessions.clear()
                    await restore_saved_sessions()
                    restored = authorized_session(session.id, "test-lease")
                    self.assertIsNotNone(restored)
                    self.assertIsNone(authorized_session(session.id, "different-lease"))
                    self.assertEqual(restored.terminals.histories[channel].output, b"terminal history")
                    self.assertFalse(restored.terminals.histories[channel].exited)
                    await restored.resume()
                    await restored.resume()
                    self.assertFalse(restored.paused)
                    self.assertFalse(restored.saved_state_file.exists())
                    self.assertEqual([call.args[0] for call in vbox.await_args_list], ["controlvm", "showvminfo", "startvm"])

        with patch.dict(sessions, clear=True):
            asyncio.run(check())

    def test_labs_boot_from_a_disk_that_has_not_been_seeded(self):
        with tempfile.TemporaryDirectory() as folder:
            local = Path(folder).resolve()
            cache = local / "AutoSecAcademy" / "linux"
            cache.mkdir(parents=True)
            prepared = cache / "autosec-ubuntu-ready.vdi"
            prepared.touch()
            executable = local / "VBoxManage"
            executable.touch()
            with (
                patch.object(Path, "home", return_value=local),
                patch.dict(os.environ, {
                    "LOCALAPPDATA": str(local), "AUTOSEC_LINUX_LAB_VBOX": str(executable),
                }, clear=True),
            ):
                for lab_id in (1, 2, 3):
                    self.assertIsNone(Runner.configured(lab_id))
                base = cache / "autosec-ubuntu-base.vdi"
                base.touch()
                for lab_id in (1, 2, 3):
                    self.assertEqual(Runner.configured(lab_id).image, base)

    def test_serial_relay_separates_terminal_output_and_keeps_a_bounded_history(self):
        async def check():
            channels = TerminalChannels()
            first, second = uuid4(), uuid4()
            channels.histories = {first: TerminalHistory(), second: TerminalHistory()}
            reader = asyncio.StreamReader()
            data = b"a" * HISTORY_BYTES + b"ready"
            channels.histories[first].append(data)
            self.assertEqual(channels.histories[first].offset, 5)
            for packet in (
                {"type": "output", "terminal": str(second), "data": base64.b64encode(b"separate").decode()},
                {"type": "dashboard", "position": 2},
                {"type": "exit", "terminal": str(first)},
            ):
                reader.feed_data((json.dumps(packet) + "\n").encode())
            reader.feed_eof()
            await channels.receive(reader)
            self.assertTrue(channels.histories[first].output.endswith(b"ready"))
            self.assertEqual(channels.histories[second].output, b"separate")
            self.assertEqual(channels.position, 2)
            self.assertTrue(channels.histories[first].exited)

        asyncio.run(check())

    def test_only_local_course_origin_is_allowed(self):
        def visitor(ip, origin):
            return Request({"type": "http", "client": (ip, 12345), "headers": [(b"origin", origin.encode())]})

        self.assertTrue(local_request(visitor("127.0.0.1", "http://localhost:3000")))
        self.assertFalse(local_request(visitor("127.0.0.1", "https://example.test")))
        self.assertFalse(local_request(visitor("192.0.2.1", "http://localhost:3000")))

    def test_tokens_and_workspace_paths_are_distinct(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder).resolve()
            runner = Runner("test-vbox", root / "base.vmdk", root)
            first = Session(uuid4(), "first-token", runner)
            second = Session(uuid4(), "second-token", runner)
            sessions[first.id] = first
            sessions[second.id] = second
            try:
                self.assertIsNone(authorized_session(first.id, second.token))
                self.assertIsNone(authorized_session(second.id, "é"))
                self.assertIs(authorized_session(first.id, first.token), first)
                first.closing = True
                self.assertIsNone(authorized_session(first.id, first.token))
                self.assertEqual(first.folder.parent, root)
                self.assertNotEqual(first.folder, second.folder)
                self.assertNotEqual(first.serial_path(1), second.serial_path(1))
            finally:
                sessions.pop(first.id)
                sessions.pop(second.id)

    def test_seed_has_unique_identity_and_synthetic_training_files(self):
        with tempfile.TemporaryDirectory() as folder:
            session_id = uuid4()
            path = Path(folder) / "seed.iso"
            create_seed(path, session_id)
            iso = PyCdlib()
            iso.open(str(path))
            try:
                metadata = BytesIO()
                iso.get_file_from_iso_fp(metadata, rr_path="/meta-data")
                self.assertEqual(json.loads(metadata.getvalue())["instance-id"], str(session_id))
                user_data = BytesIO()
                iso.get_file_from_iso_fp(user_data, rr_path="/user-data")
                config = json.loads(user_data.getvalue().split(b"\n", 1)[1])
                files = {item["path"]: item["content"] for item in config["write_files"]}
                self.assertFalse(config["package_update"])
                self.assertFalse(config["package_upgrade"])
                self.assertIn("apt-daily.timer", config["bootcmd"][0])
                self.assertIn('APT::Periodic::Enable "0";', files["/etc/apt/apt.conf.d/99autosec-manual"])
                self.assertIn("/usr/local/lib/autosec/terminal.py", files["/etc/systemd/system/autosec-terminal.service"])
                self.assertIn("0,0,0", files["/home/student/mesures.csv"])
                self.assertTrue(files["/home/student/mesures.csv"].startswith("temps_s,vitesse_kmh,rpm\n"))
                self.assertIn("49,2250", files["/home/student/mesures.csv"])
                self.assertIn('open("mesures.csv"', files["/home/student/atelier.py"])
                network = BytesIO()
                iso.get_file_from_iso_fp(network, rr_path="/network-config")
                lab_interface = json.loads(network.getvalue())["ethernets"]["lab0"]
                self.assertEqual(lab_interface["addresses"], ["192.0.2.10/24"])
                self.assertNotIn("routes", lab_interface)
                self.assertNotIn("nameservers", lab_interface)
            finally:
                iso.close()

    def test_each_profile_seeds_its_own_csv_and_python_file(self):
        with tempfile.TemporaryDirectory() as folder:
            directory = Path(folder)
            profiles = make_profiles(directory)
            expected = {
                2: (["ligne", "vitesse_reference_kmh"], ["R02", "30"], "référence de vitesse"),
                3: (["ligne", "delai_ms"], ["R03, témoin", "15"], "journal des délais"),
            }
            with patch("app.linux_lab.lab_profiles", profiles):
                for lab_id, (header, row, snippet) in expected.items():
                    with self.subTest(lab=lab_id):
                        path = directory / f"lab-{lab_id}.iso"
                        create_seed(path, uuid4(), lab_id)
                        iso = PyCdlib()
                        iso.open(str(path))
                        try:
                            user_data = BytesIO()
                            iso.get_file_from_iso_fp(user_data, rr_path="/user-data")
                            config = json.loads(user_data.getvalue().split(b"\n", 1)[1])
                            files = {entry["path"]: entry["content"] for entry in config["write_files"]}
                            self.assertEqual(list(csv.reader(files["/home/student/mesures.csv"].splitlines())), [header, row])
                            self.assertIn(snippet, files["/home/student/atelier.py"])
                        finally:
                            iso.close()

    def test_create_session_preserves_legacy_default_and_only_accepts_labs_1_to_3(self):
        app = FastAPI()
        app.include_router(router)

        @app.middleware("http")
        async def use_loopback(request, call_next):
            request.scope["client"] = ("127.0.0.1", 49152)
            return await call_next(request)

        prefix = "/api/v1/linux-lab/sessions"
        headers = {"Origin": "http://localhost:3000"}
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            runner = Runner("test-vbox", root / "base.vmdk", root)
            profiles = make_profiles(root)
            with (
                patch("app.linux_lab.lab_profiles", profiles),
                patch("app.auth.member_secret", "test-key-for-the-local-member-session"),
                patch.dict(sessions, clear=True),
                patch.object(Runner, "configured", return_value=runner),
                patch.object(Session, "start", new_callable=AsyncMock) as boot,
                patch("app.linux_lab.editor_operation", new_callable=AsyncMock, return_value={"source": "", "labId": 99}),
                TestClient(app) as client,
            ):
                self.assertEqual(client.post(prefix, headers=headers).status_code, 401)
                client.cookies.set("autosec-member", jwt.encode({
                    "sub": "first-member", "aud": "autosec-member", "exp": int(time.time()) + 120,
                }, "test-key-for-the-local-member-session", algorithm="HS256"))
                for value in (0, 4, True, 2.0, "2", None):
                    with self.subTest(disallowed=value):
                        response = client.post(prefix, headers=headers, json={"labId": value})
                        self.assertEqual(response.status_code, 422)
                boot.assert_not_awaited()
                for lab_id, params in ((1, {}), (2, {"json": {"labId": 2}}), (3, {"json": {"labId": 3}})):
                    with self.subTest(allowed=lab_id):
                        response = client.post(prefix, headers=headers, **params)
                        self.assertEqual(response.status_code, 201)
                        data = response.json()
                        self.assertEqual(data["labId"], lab_id)
                        path = f"{prefix}/{data['id']}"
                        authorization = {**headers, "Authorization": f"Bearer {data['token']}"}
                        contents = client.get(f"{path}/python", headers=authorization)
                        self.assertEqual(contents.status_code, 200)
                        self.assertEqual(contents.json(), {"source": "", "labId": lab_id})
                        owner_cookie = client.cookies.get("autosec-member")
                        client.cookies.set("autosec-member", jwt.encode({
                            "sub": "other-member", "aud": "autosec-member", "exp": int(time.time()) + 120,
                        }, "test-key-for-the-local-member-session", algorithm="HS256"))
                        self.assertEqual(client.get(f"{path}/python", headers=authorization).status_code, 404)
                        client.cookies.set("autosec-member", owner_cookie)
                        self.assertEqual(client.delete(path, headers=authorization).status_code, 200)
                self.assertEqual(boot.await_count, 3)

    def test_editor_ignores_early_terminal_echo(self):
        class EchoingSerial:
            def write(self, data):
                response = {"id": json.loads(data)["id"], "ready": True}
                self.pending = [data, json.dumps(response).encode() + b"\n"]

            async def drain(self):
                pass

            async def readline(self):
                return self.pending.pop(0)

        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder).resolve()
            session = Session(uuid4(), "test-token", Runner("test-vbox", root / "base.vdi", root))
            serial = EchoingSerial()
            session.editor = (serial, serial)
            self.assertTrue(asyncio.run(session.exchange("ping"))["ready"])
