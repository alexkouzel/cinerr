# Cinerr

See what fills up your media library, and how much space you could save.

[Website and demo](https://alexkouzel.github.io/cinerr/)

![Cinerr](website/cinerr.png)

- Shows which folders, formats, languages and titles take the most space.
- Finds videos and audio that could be smaller, and extra audio tracks.
- Scans every day by itself, and reads only new and changed files again.
- Never changes your files.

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
Cinerr has no login, so don't open it to the internet.

The first folder in the path is the category, the second is the title:
`movies/Title/file.mkv` or `shows/Title/Season 1/Title S01E01.mkv`. Folders named `downloads` are skipped.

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

`website/build.sh` makes the website: the app with demo data. A tag such as `v2.0.0` publishes it and the Docker image.

## License

[Apache License 2.0](LICENSE)
