import asyncio
from io import BytesIO
import json
from pathlib import Path
import tempfile
from unittest import TestCase
from uuid import uuid4

from pycdlib import PyCdlib
from starlette.requests import Request

from app.linux_lab import Runner, Session, authorized_session, create_seed, local_request, sessions


class LinuxLabTest(TestCase):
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
                self.assertIn("0,0,0", files["/home/student/mesures.csv"])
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
