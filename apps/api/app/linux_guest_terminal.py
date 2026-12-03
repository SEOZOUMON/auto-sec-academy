"""Multiplex real Bash PTYs over the guest's private serial line."""

import base64
from dataclasses import dataclass, field
import errno
import fcntl
import json
import os
from pathlib import Path
import pty
import selectors
import stat
import struct
import termios
import tty
from uuid import UUID


DASHBOARD_POSITION = Path("/home/student/.autosec-tableau")
MAX_TERMINALS = 12
MAX_PENDING_INPUT = 65_536
MAX_PACKET = 65_536


@dataclass
class Shell:
    fd: int
    pending: bytearray = field(default_factory=bytearray)


def dashboard_position():
    try:
        fd = os.open(DASHBOARD_POSITION, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
        try:
            size = os.fstat(fd)
            if stat.S_ISREG(size.st_mode) and 1 <= size.st_size <= 8:
                value = os.read(fd, 8).strip()
                if value.isdigit():
                    return int(value), size.st_mtime_ns, size.st_ino
        finally:
            os.close(fd)
    except OSError:
        pass
    return None


class TerminalService:
    def __init__(self, serial, selector):
        self.serial = serial
        self.selector = selector
        self.shells = {}
        self.position = None

    def send(self, **packet):
        self.serial.write((json.dumps(packet, separators=(",", ":")) + "\n").encode())
        self.serial.flush()

    def resize(self, shell, cols, rows):
        if type(cols) is int and type(rows) is int and 20 <= cols <= 240 and 8 <= rows <= 80:
            fcntl.ioctl(shell.fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))

    def open(self, channel):
        if len(self.shells) >= MAX_TERMINALS:
            self.send(type="exit", terminal=channel)
            return
        pid, fd = pty.fork()
        if pid == 0:
            os.execve("/bin/bash", ["/bin/bash", "-i"], {**os.environ, "TERM": "xterm-256color"})
        os.set_blocking(fd, False)
        shell = Shell(fd)
        self.shells[channel] = shell
        self.resize(shell, 80, 18)
        self.selector.register(fd, selectors.EVENT_READ, channel)

    def close(self, channel):
        shell = self.shells.pop(channel)
        self.selector.unregister(shell.fd)
        os.close(shell.fd)
        self.send(type="exit", terminal=channel)

    def handle(self, message):
        action = message["type"]
        channel = str(UUID(message["terminal"]))
        if action == "open" and channel not in self.shells:
            self.open(channel)
        shell = self.shells.get(channel)
        if shell is None:
            return
        if action == "resize":
            self.resize(shell, message.get("cols"), message.get("rows"))
        elif action == "input" and isinstance(message.get("data"), str):
            data = message["data"].encode()
            if len(shell.pending) + len(data) <= MAX_PENDING_INPUT:
                shell.pending.extend(data)
                self.selector.modify(shell.fd, selectors.EVENT_READ | selectors.EVENT_WRITE, channel)
        elif action == "close":
            self.close(channel)

    def transfer(self, channel, mask):
        shell = self.shells[channel]
        try:
            if mask & selectors.EVENT_READ:
                data = os.read(shell.fd, 2048)
                if not data:
                    self.close(channel)
                    return
                self.send(type="output", terminal=channel, data=base64.b64encode(data).decode())
            if mask & selectors.EVENT_WRITE and shell.pending:
                del shell.pending[:os.write(shell.fd, shell.pending)]
                if not shell.pending:
                    self.selector.modify(shell.fd, selectors.EVENT_READ, channel)
        except BlockingIOError:
            pass
        except OSError as error:
            if error.errno not in (errno.EIO, errno.EPIPE):
                raise
            self.close(channel)

    def run(self):
        incoming = bytearray()
        self.selector.register(self.serial, selectors.EVENT_READ)
        while True:
            for key, mask in self.selector.select(timeout=0.4):
                if key.data is not None:
                    if key.data in self.shells:
                        self.transfer(key.data, mask)
                    continue
                chunk = os.read(key.fd, 4096)
                if not chunk:
                    return
                incoming.extend(chunk)
                while (end := incoming.find(b"\n")) >= 0:
                    packet = incoming[:end]
                    del incoming[:end + 1]
                    try:
                        self.handle(json.loads(packet))
                    except (KeyError, TypeError, ValueError):
                        continue
                if len(incoming) > MAX_PACKET:
                    incoming.clear()
            while True:
                try:
                    if os.waitpid(-1, os.WNOHANG)[0] == 0:
                        break
                except ChildProcessError:
                    break
            position = dashboard_position()
            if position is not None and position != self.position:
                self.position = position
                self.send(type="dashboard", position=position[0])


def main():
    fd = os.open("/dev/ttyS0", os.O_RDWR | os.O_NOCTTY)
    tty.setraw(fd, when=0)
    with os.fdopen(fd, "wb") as serial, selectors.DefaultSelector() as selector:
        TerminalService(serial, selector).run()


if __name__ == "__main__":
    main()
