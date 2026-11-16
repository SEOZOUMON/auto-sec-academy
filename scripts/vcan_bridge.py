#!/usr/bin/env python3
"""Small dependency-free WebSocket bridge for a Linux SocketCAN interface."""

import base64
import hashlib
import json
import socket
import struct
import sys
import threading


HOST = "127.0.0.1"
PORT = 8765
CAN_FRAME = "=IB3x8s"


def ws_frame(payload):
    data = payload.encode("utf-8")
    length = len(data)
    if length < 126:
        header = bytes([0x81, length])
    elif length < 65536:
        header = bytes([0x81, 126]) + struct.pack("!H", length)
    else:
        header = bytes([0x81, 127]) + struct.pack("!Q", length)
    return header + data


def read_ws_frame(conn):
    header = conn.recv(2)
    if len(header) != 2:
        return None
    masked = bool(header[1] & 0x80)
    length = header[1] & 0x7F
    if length == 126:
        length = struct.unpack("!H", conn.recv(2))[0]
    elif length == 127:
        length = struct.unpack("!Q", conn.recv(8))[0]
    mask = conn.recv(4) if masked else b""
    payload = bytearray()
    while len(payload) < length:
        chunk = conn.recv(length - len(payload))
        if not chunk:
            return None
        payload.extend(chunk)
    if masked:
        payload = bytearray(value ^ mask[index % 4] for index, value in enumerate(payload))
    return bytes(payload).decode("utf-8")


def handshake(conn):
    request = b""
    while b"\r\n\r\n" not in request:
        chunk = conn.recv(4096)
        if not chunk:
            return False
        request += chunk
    key = next((line.split(":", 1)[1].strip() for line in request.decode(errors="ignore").split("\r\n") if line.lower().startswith("sec-websocket-key:")), None)
    if not key:
        return False
    accept = base64.b64encode(hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode()).digest()).decode()
    response = "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n" % accept
    conn.sendall(response.encode())
    return True


def main(interface="vcan0"):
    can_socket = socket.socket(socket.PF_CAN, socket.SOCK_RAW, socket.CAN_RAW)
    can_socket.bind((interface,))
    clients = []
    lock = threading.Lock()

    def broadcast(message):
        packet = ws_frame(json.dumps(message))
        with lock:
            for client in clients[:]:
                try:
                    client.sendall(packet)
                except OSError:
                    clients.remove(client)

    def receive_can():
        while True:
            can_id, length, data = struct.unpack(CAN_FRAME, can_socket.recv(16))
            broadcast({"id": f"{can_id & 0x1FFFFFFF:03X}", "data": data[:length].hex().upper()})

    threading.Thread(target=receive_can, daemon=True).start()
    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    server.bind((HOST, PORT))
    server.listen(8)
    print(f"WebSocket bridge listening on ws://{HOST}:{PORT} -> {interface}", flush=True)

    while True:
        conn, address = server.accept()
        try:
            if not handshake(conn):
                conn.close()
                continue
            with lock:
                clients.append(conn)
            while True:
                raw = read_ws_frame(conn)
                if raw is None:
                    break
                message = json.loads(raw)
                can_id = int(str(message["id"]), 16)
                data = bytes.fromhex(str(message["data"]))
                can_socket.send(struct.pack(CAN_FRAME, can_id, len(data), data.ljust(8, b"\0")))
        except (OSError, ValueError, json.JSONDecodeError):
            pass
        finally:
            with lock:
                if conn in clients:
                    clients.remove(conn)
            conn.close()


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "vcan0")
