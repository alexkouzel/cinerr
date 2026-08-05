

<p align="center">
  <img src="public/shared/images/cinerr-logo-dark-ext.svg" alt="Cinerr" width="300">
</p>

<p align="center">
  Gestor de archivos multimedia para autohospedadores. Comprueba qué hay en tu biblioteca, límpiala y manténla organizada.
</p>

<p align="center">
  <a href="https://alexkouzel.github.io/cinerr/landing/">Sitio web</a>
  &nbsp;•&nbsp;
  <a href="https://alexkouzel.github.io/cinerr/demo/">Probar Demo</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/github/license/alexkouzel/cinerr" alt="Licencia"></a>
  <a href="https://github.com/alexkouzel/cinerr/actions/workflows/test.yml"><img src="https://github.com/alexkouzel/cinerr/actions/workflows/test.yml/badge.svg" alt="Pruebas"></a>
  <a href="https://hub.docker.com/r/alexkouzel/cinerr"><img src="https://img.shields.io/docker/pulls/alexkouzel/cinerr" alt="Descargas Docker"></a>
</p>

<p align="center">
Ya sea que descargues manualmente, extraigas tus propios discos o ejecutes el stack completo de arr, una vez que los archivos llegan a tu biblioteca, nadie te dice qué contienen realmente. Qué archivos están inflados. Qué tienen pistas de audio que nunca quisiste. Qué están desperdiciando espacio.<br><br>
Cinerr cubre esa brecha.
</p>

<p align="center">
  <img src="public/shared/images/cinerr-ss-stats-full.png" alt="Panel de estadísticas de Cinerr" width="800">
</p>

## Características

- **Panel de estadísticas** - Códecs, resoluciones, formatos HDR, formatos de audio y ahorro estimado de espacio por transcodificación, todo en una sola vista.
- **Explorador de medios** - Metadatos por archivo en una tabla buscable y filtrable.
- **Escaneo inteligente** - Caché por archivo que hace que cada reescaneo sea casi instantáneo.
- **Progreso en vivo** - Pausa, reanuda o aborta trabajos de larga duración, como los escaneos, en cualquier momento.

## Inicio rápido
```yaml
services:
  cinerr:
    image: alexkouzel/cinerr:latest
    container_name: cinerr
    ports:
      - "8080:8080"
    volumes:
      - /path/to/your/media:/media:ro
      - cinerr_data:/data
    restart: unless-stopped

volumes:
  cinerr_data:
```

1. Reemplaza `/path/to/your/media` con tu directorio de medios.
2. Ejecuta `docker compose up -d`
3. Abre `localhost:8080` y haz clic en `SCAN MEDIA`.

Tus medios se montan de solo lectura. Cinerr nunca modifica tus archivos.

## Ejecución local

**Requisitos:** Python 3.12+, `mediainfo` instalado en tu sistema
```bash
# Clone the repo
git clone https://github.com/alexkouzel/cinerr.git
cd cinerr

# Create a virtual environment
python -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy and edit the environment file
cp env.example.bash env.bash

# Run the server
./run.bash
```

Abre `http://localhost:8080`.

## Configuración

Cinerr se configura mediante variables de entorno. Al ejecutarlo localmente, configúralas en `env.bash`. Al ejecutarlo en Docker, pásalas con `-e` o en un bloque `environment:` de compose.

| Variable    | Predeterminado   | Descripción                                        |
| ----------- | --------- | -------------------------------------------------- |
| `MEDIA_DIR` | `/media`  | Ruta a tu biblioteca de medios (montada de solo lectura).    |
| `DATA_DIR`  | `/data`   | Dónde Cinerr almacena su caché y resultados de escaneo.    |
| `PORT`      | `8080`    | Puerto en el que escucha el servidor.                        |
| `DEBUG`     | `false`   | Muestra botones de depuración en la barra de acciones.              |

## Ejecutar pruebas

Pruebas de backend (Python 3.12+):
```bash
pip install pytest
python -m pytest tests/backend/ -v
```

Pruebas de frontend (Node 20+, sin dependencias):
```bash
node --test tests/public/
```

## Licencia

Cinerr está licenciado bajo la [Licencia Apache 2.0](LICENSE).
