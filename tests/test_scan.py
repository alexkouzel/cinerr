import json
import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent.parent / "backend"))
import scan

TRACKS = [
    {"@type": "General", "FileSize": "1000000", "Duration": "100.4"},
    {"@type": "Video", "Format": "HEVC", "Width": "3840", "Height": "1600", "BitRate": "8000",
     "HDR_Format": "SMPTE ST 2086", "HDR_Format_Compatibility": "HDR10"},
    {"@type": "Audio", "Format": "DTS", "Format_AdditionalFeatures": "XLL", "Channels": "8", "StreamSize": "5000", "Language": "en-US"},
    {"@type": "Audio", "Format": "MLP FBA", "Channels": "6", "BitRate": "800"},
    {"@type": "Text", "Language": "ru"},
]


@pytest.fixture
def media(tmp_path, monkeypatch):
    """A media folder where every file has the same tracks. Returns the folder and the files read."""
    read = []

    def parse(path, **options):
        read.append(path.name)
        if path.name == "broken.mkv":
            raise OSError
        return json.dumps({"media": {"track": TRACKS}})

    monkeypatch.setattr(scan, "MEDIA", tmp_path / "media")
    monkeypatch.setattr(scan, "LIBRARY", tmp_path / "library.json")
    monkeypatch.setattr(scan.MediaInfo, "parse", parse)
    for name in ("movies/A/a.mkv", "movies/A/a.srt", "shows/B/Season 1/B S01E01.MP4", "movies/.hidden/a.mkv"):
        path = tmp_path / "media" / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("")
    return tmp_path / "media", read


def run():
    scanner = scan.Scanner()
    assert scanner.claim()
    scanner.run()
    return scanner


def paths():
    return [f["path"] for f in json.loads(scan.LIBRARY.read_text())["files"]]


def test_describes_a_file():
    assert scan.describe(TRACKS) == {
        "length": 100, "format": "HEVC", "hdr": "HDR10", "width": 3840, "height": 1600, "video": 100400,
        "audio": [
            {"language": "en", "format": "DTS-HD", "channels": 8, "size": 5000},
            {"language": "", "format": "TrueHD", "channels": 6, "size": 10040},
        ],
        "subtitles": ["ru"],
    }


def test_unknown_video_size_is_what_the_audio_leaves():
    video = {k: v for k, v in TRACKS[1].items() if k != "BitRate"}
    assert scan.describe([TRACKS[0], video, TRACKS[2]])["video"] == 995000


def test_reads_unusual_numbers():
    values = {"a": "8 / 6", "b": "Unknown / 1509000", "c": "23.976", "d": None}
    assert [scan.number(values, key) for key in "abcde"] == [8, 0, 23.976, 0, 0]


def test_finds_videos(media):
    run()
    assert paths() == ["movies/A/a.mkv", "shows/B/Season 1/B S01E01.MP4"]


def test_skips_folders_only_if_asked(media):
    folder, _ = media
    (folder / "Downloads").mkdir()
    (folder / "Downloads/a.mkv").write_text("")
    run()
    assert "Downloads/a.mkv" in paths()
    with pytest.MonkeyPatch.context() as patch:
        patch.setattr(scan, "SKIP", {"downloads"})
        run()
    assert "Downloads/a.mkv" not in paths()


def test_reads_only_new_and_changed_files(media):
    folder, read = media
    run()
    read.clear()
    os.utime(folder / "movies/A/a.mkv", (1, 1))
    (folder / "movies/new.mkv").write_text("")
    run()
    assert sorted(read) == ["a.mkv", "new.mkv"]
    assert len(paths()) == 3


def test_forgets_deleted_files(media):
    folder, _ = media
    run()
    (folder / "movies/A/a.mkv").unlink()
    run()
    assert paths() == ["shows/B/Season 1/B S01E01.MP4"]


def test_reads_names_in_old_encodings(media):
    folder, _ = media
    with open(os.fsencode(folder) + b"/movies/Am\xe9lie.mkv", "w"):
        run()
    assert "movies/Am\ufffdlie.mkv" in paths()


@pytest.mark.parametrize("text", ["", "{}", '{"version": 0, "files": []}'])
def test_starts_over_when_the_list_is_damaged(media, text):
    scan.LIBRARY.write_text(text)
    assert run().error == ""
    assert len(paths()) == 2


def test_skips_broken_files(media):
    folder, _ = media
    (folder / "movies/broken.mkv").write_text("")
    assert run().error == ""
    assert len(paths()) == 2


def test_keeps_the_list_when_the_disk_is_missing(media):
    folder, _ = media
    run()
    folder.rename(folder.with_name("gone"))
    scanner = run()
    assert scanner.error.startswith("No videos in")
    assert not scanner.running
    assert len(paths()) == 2


def test_one_scan_at_a_time():
    scanner = scan.Scanner()
    assert scanner.claim()
    assert not scanner.claim()


def test_tells_how_long_is_left(monkeypatch):
    scanner = scan.Scanner()
    assert "left" not in scanner.status()
    scanner.claim()
    scanner.done, scanner.total, scanner.started = 10, 40, 1000
    monkeypatch.setattr(scan.time, "time", lambda: 1020)
    assert scanner.status()["left"] == 60
