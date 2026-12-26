![Cinerr: 3.4 TB of movies and shows, 1.2 TB you could get back](.github/pictures/banner.png)

Cinerr looks through your media library and shows what takes the space, and what you could do about it.
It never changes your files. **[Try it with demo data](https://alexkouzel.github.io/cinerr/)**

| See where the space goes | Look inside every file |
|---|---|
| ![Space by folder, resolution, format and title](.github/pictures/space.png) | ![Size of the video and of each audio language](.github/pictures/file.png) |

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
