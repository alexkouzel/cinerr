![Cinerr: get to know your media library](.github/pictures/banner.png)

Cinerr looks through your movies and shows, and tells you what you have: their quality, languages and years,
what takes longest to watch, what fills up the disk, and how to get some space back.
It never changes your files. **[Try it with demo data](https://alexkouzel.github.io/cinerr/)**

| See what you have | Look inside every file |
|---|---|
| ![Folders and titles by size](.github/pictures/space.png) | ![Size of the video and of each audio language](.github/pictures/file.png) |

It scans once a day, and reads only new and changed files again.

## Install

```yaml
services:
  cinerr:
    image: alexkouzel/cinerr
    ports:
      - "8080:8080"
    volumes:
      - /path/to/your/media:/media:ro
      - cinerr:/data
    restart: unless-stopped

volumes:
  cinerr:
```

Set the path to your media, run `docker compose up -d` and open port 8080.

The first folder in the path is the category, the second is the title:
`movies/Title/file.mkv` or `shows/Title/Season 1/Title S01E01.mkv`.

To leave out folders, set `SKIP_FOLDERS` to their names, such as `downloads,samples`.

## Development

Needs Python 3.12, and Node 22 for the tests.

```bash
python3 -m venv venv
venv/bin/pip install -r requirements.txt pytest
MEDIA_DIR=/path/to/your/media DATA_DIR=data venv/bin/python backend/server.py
```

```bash
venv/bin/python -m pytest tests
node --test tests/*.test.js
```

`website/build.sh` makes the website, which is the app with demo data.

## License

[Apache License 2.0](LICENSE)
