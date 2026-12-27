import json
import os
import subprocess
import sys
import time
from http.client import HTTPConnection
from pathlib import Path

import pytest

SERVER = Path(__file__).parent.parent / "backend/server.py"
PORT = 8765


@pytest.fixture
def server(tmp_path):
    (tmp_path / "secret.txt").write_text("")
    env = os.environ | {"MEDIA_DIR": str(tmp_path), "DATA_DIR": str(tmp_path), "PORT": str(PORT)}
    process = subprocess.Popen([sys.executable, SERVER], env=env, stdout=subprocess.PIPE, text=True)
    process.stdout.readline()  # it's about to listen
    yield process
    process.kill()
    process.wait()


def request(method, path):
    for _ in range(50):
        connection = HTTPConnection("localhost", PORT, timeout=5)
        try:
            connection.request(method, path)
            answer = connection.getresponse()
            return answer.status, answer.read()
        except ConnectionRefusedError:
            time.sleep(.1)


def test_serves_the_app_and_the_list(server):
    assert b"Cinerr" in request("GET", "/")[1]
    assert json.loads(request("GET", "/api/library")[1]) == {"files": []}
    assert request("POST", "/api/scan")[0] == 200
    assert "running" in json.loads(request("GET", "/api/scan")[1])


def test_serves_nothing_else(server):
    for path in ("/../backend/server.py", "/%2e%2e/backend/server.py", "/images/", "/secret.txt"):
        assert request("GET", path)[0] == 404
    assert request("POST", "/api/library")[0] == 404


def test_stops_when_asked(server):
    request("GET", "/")
    server.terminate()
    assert server.wait(2) == 0
