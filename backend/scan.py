"""Lists the videos in MEDIA_DIR, with what's inside them, in DATA_DIR/library.json"""

import json
import os
import re
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from pymediainfo import MediaInfo

MEDIA = Path(os.getenv("MEDIA_DIR", "/media"))
LIBRARY = Path(os.getenv("DATA_DIR", "/data"), "library.json")
SKIP = {name.strip().lower() for name in os.getenv("SKIP_FOLDERS", "").split(",")}
VIDEOS = {".avi", ".flv", ".m2ts", ".m4v", ".mkv", ".mov", ".mp4", ".mpeg", ".mpg", ".ts", ".webm", ".wmv"}
DAY = 24 * 60 * 60
FILES_AT_ONCE = 4  # more would slow down a hard drive

VERSION = 1  # change it when read() changes, to read all files again


def find():
    for folder, folders, names in os.walk(MEDIA):
        folders[:] = [f for f in folders if not f.startswith(".") and f.lower() not in SKIP]
        for name in names:
            if Path(name).suffix.lower() in VIDEOS and not name.startswith("."):
                yield Path(folder, name)


def number(track, key):
    """The first number, as some values are like "8 / 6" or "Unknown / 1509000"."""
    found = re.match(r"\d+(\.\d+)?", track.get(key) or "")
    return float(found[0]) if found else 0


def size(track, length):
    return round(number(track, "StreamSize") or number(track, "BitRate") * (number(track, "Duration") or length) / 8)


def language(track):
    return re.split("[-_ ]", track.get("Language") or "")[0].lower()


def hdr(video):
    text = " ".join(video.get(k) or "" for k in ("HDR_Format", "HDR_Format_Compatibility", "transfer_characteristics"))
    for name in ("Dolby Vision", "HDR10+", "HDR10", "HLG"):
        if name in text:
            return name
    return "HDR10" if "PQ" in text else ""


def audio_format(track):
    name = track.get("Format") or "Unknown"
    if name == "DTS" and "XLL" in (track.get("Format_AdditionalFeatures") or track.get("Format_Profile") or ""):
        return "DTS-HD"
    return "TrueHD" if name.startswith("MLP") else name


def describe(tracks):
    def kind(name):
        return [t for t in tracks if t["@type"] == name]

    general = kind("General")[0]
    video = kind("Video")[0]
    length = number(general, "Duration")
    audio = [
        {
            "language": language(t),
            "format": audio_format(t),
            "channels": int(number(t, "Channels")),
            "size": size(t, length),
        }
        for t in kind("Audio")
    ]
    rest = int(number(general, "FileSize")) - sum(a["size"] for a in audio)
    return {
        "length": round(length),
        "format": video.get("Format") or "Unknown",
        "hdr": hdr(video),
        "width": int(number(video, "Width")),
        "height": int(number(video, "Height")),
        "video": size(video, length) or max(rest, 0),
        "audio": audio,
        "subtitles": [language(t) for t in kind("Text")],
    }


def read(path, known):
    name = os.fsencode(path.relative_to(MEDIA).as_posix()).decode(errors="replace")
    try:
        stat = path.stat()
        file = {"path": name, "size": stat.st_size, "modified": stat.st_mtime}
        old = known.get(name)
        if old and file.items() <= old.items():
            return old
        return file | describe(json.loads(MediaInfo.parse(path, output="JSON", parse_speed=0))["media"]["track"])
    except Exception as error:
        print(f"Can't read {name}: {error!r}", file=sys.stderr)


def load():
    """The files of the last scan, or none if they can't be used"""
    try:
        library = json.loads(LIBRARY.read_text())
        return {f["path"]: f for f in library["files"]} if library["version"] == VERSION else {}
    except (OSError, ValueError, KeyError):
        return {}


class Scanner:
    def __init__(self):
        self.running = False
        self.done = self.total = self.started = 0
        self.error = ""
        self.scanned = LIBRARY.stat().st_mtime if LIBRARY.exists() else 0
        self.lock = threading.Lock()

    def status(self):
        status = {k: getattr(self, k) for k in ("running", "done", "total", "error", "scanned")}
        spent = time.time() - self.started
        if self.running and self.done and spent > 5:  # before, it's only a guess
            status["left"] = round(spent / self.done * (self.total - self.done))
        return status

    def claim(self):
        """Only one scan at a time"""
        with self.lock:
            if self.running:
                return False
            self.running, self.done, self.total, self.error = True, 0, 0, ""
            return True

    def run(self):
        try:
            self.scan()
        except Exception as error:
            self.error = str(error)
            print(f"Scan failed: {error!r}", file=sys.stderr)
        finally:
            self.running = False

    def scan(self):
        known = load()
        paths = sorted(find())
        if not paths:  # keep the last list, the disk may be missing
            raise FileNotFoundError(f"No videos in {MEDIA}")
        self.total, self.started = len(paths), time.time()

        files = []
        with ThreadPoolExecutor(FILES_AT_ONCE) as pool:
            for file in pool.map(lambda p: read(p, known), paths):
                self.done += 1
                if file:
                    files.append(file)

        new = LIBRARY.with_suffix(".new")
        new.write_text(json.dumps({"version": VERSION, "files": files}))
        new.replace(LIBRARY)
        self.scanned = time.time()

    def start(self):
        if self.claim():
            threading.Thread(target=self.run, daemon=True).start()

    def daily(self):
        """Scans a day after the last scan, or now if there was none"""
        time.sleep(max(0, self.scanned + DAY - time.time()))
        while True:
            if self.claim():
                self.run()
            time.sleep(DAY)
