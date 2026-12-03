"""Host-side relay for the private guest terminal channel."""

import asyncio
import base64
from dataclasses import dataclass, field
import json
from uuid import UUID


MAX_TERMINALS = 12
HISTORY_BYTES = 262_144


@dataclass
class TerminalHistory:
    output: bytearray = field(default_factory=bytearray)
    offset: int = 0
    changed: asyncio.Event = field(default_factory=asyncio.Event)
    exited: bool = False

    def append(self, data: bytes):
        self.output.extend(data)
        excess = len(self.output) - HISTORY_BYTES
        if excess > 0:
            del self.output[:excess]
            self.offset += excess
        self.changed.set()


class TerminalChannels:
    def __init__(self):
        self.histories: dict[UUID, TerminalHistory] = {}
        self.position: int | None = None
        self.position_revision = 0
        self.writer: asyncio.StreamWriter | None = None
        self.reader: asyncio.Task | None = None
        self.lock = asyncio.Lock()
        self.generation = 0

    async def send(self, channel, kind, **fields):
        if self.writer is None:
            raise ConnectionError("Canal des terminaux fermé")
        payload = {"type": kind, "terminal": str(channel), **fields}
        self.writer.write((json.dumps(payload) + "\n").encode())
        await self.writer.drain()

    def attach(self, reader, writer):
        self.writer = writer
        self.reader = asyncio.create_task(self.receive(reader))

    async def receive(self, reader):
        try:
            while line := await reader.readline():
                try:
                    message = json.loads(line)
                    kind = message["type"]
                    if kind == "dashboard":
                        position = message["position"]
                        if type(position) is int and 0 <= position < 10000:
                            self.position = position
                            self.position_revision += 1
                            for history in self.histories.values():
                                history.changed.set()
                        continue
                    history = self.histories.get(UUID(message["terminal"]))
                    if history is None:
                        continue
                    if kind == "output":
                        history.append(base64.b64decode(message["data"], validate=True))
                    elif kind == "exit":
                        history.exited = True
                        history.changed.set()
                except (KeyError, TypeError, ValueError, UnicodeError):
                    continue
        finally:
            if self.reader is asyncio.current_task():
                self.disconnect()

    def disconnect(self):
        self.generation += 1
        if self.reader is not None and self.reader is not asyncio.current_task():
            self.reader.cancel()
        self.reader = None
        if self.writer is not None:
            self.writer.close()
            self.writer = None
        for history in self.histories.values():
            history.changed.set()

    def close(self):
        self.disconnect()
        for history in self.histories.values():
            history.exited = True

    def snapshot(self):
        return {
            "position": self.position,
            "revision": self.position_revision,
            "shells": {
                str(channel): {"output": base64.b64encode(history.output).decode(), "exited": history.exited}
                for channel, history in self.histories.items()
            },
        }

    def restore(self, snapshot):
        shells = snapshot["shells"]
        if not isinstance(shells, dict) or len(shells) > MAX_TERMINALS:
            raise ValueError("Historique des terminaux invalide")
        for channel, state in shells.items():
            output = base64.b64decode(state["output"], validate=True)
            self.histories[UUID(channel)] = TerminalHistory(
                output=bytearray(output[-HISTORY_BYTES:]), exited=state["exited"] is True,
            )
        self.position = snapshot["position"]
        self.position_revision = snapshot["revision"]
