# Container-based Setup

If you only want to add a scenario, try the [**Scenario Builder**](https://qwrtln.github.io/Homm3BG-mission-book/builder/?utm_source=docs&utm_medium=referral) first.
It needs no setup at all.
The builder still writes the older LaTeX format. You don't need to do anything about it: a maintainer converts your scenario to Typst before it goes into the book.

Instead of installing all the dependencies directly on your system, you can use our container-based setup that works across all operating systems (see the [Containerfile](https://github.com/qwrtln/Homm3BG-mission-book/blob/main/tools/container-typst/Containerfile)).
The built image weighs ~730 MB.
It runs natively on Intel and AMD processors and on Apple M processors, and the right version is downloaded for you.
You only need [Podman](https://podman.io/getting-started/installation) (recommended) or [Docker](https://www.docker.com/get-started) container engine to be installed.

## Wrapper Script

We provide a wrapper script ([`run.sh`](https://github.com/qwrtln/Homm3BG-mission-book/blob/main/run.sh) in the repository root directory) that handles all the container operations for you.
The script automatically:

- Detects whether you have Podman or Docker
- Pulls the container image if needed
- Runs your commands in the container
- Opens the resulting PDF when applicable

## Usage Examples

You can run all the scripts in the repository using the wrapper script.

Build draft scenarios:
```bash
./run.sh tools/build.sh -d
```

Build the Czech version:
```bash
./run.sh tools/build.sh cs
```

Compare specific pages in English:
```bash
./run.sh tools/compare_pages.sh en -r 5-9
```

## Usage without the wrapper script

You can run the commands yourself, if you prefer.

=== "Podman"

    Pull the image first:
    ```bash
    podman pull ghcr.io/qwrtln/homm3bg-typst:latest
    ```

    And then run it with the repository mounted as a volume:
    ```bash
    podman run --rm -v "$(pwd):/data" ghcr.io/qwrtln/homm3bg-typst:latest tools/build.sh -d
    ```

=== "Container"

    Pull the image first:
    ```bash
    docker pull ghcr.io/qwrtln/homm3bg-typst:latest
    ```

    And then run it with the repository mounted as a volume:
    ```bash
    docker run --rm -v "$(pwd):/data" --user "$(id -u):$(id -g)" ghcr.io/qwrtln/homm3bg-typst:latest tools/build.sh -d
    ```

Bear in mind that this approach will not open PDF files automatically for you.

## Updating

The image is rebuilt every month with the latest release of Typst and the other programs.
Your computer keeps the copy it downloaded first. To get the newer one:

```bash
podman pull ghcr.io/qwrtln/homm3bg-typst:latest
```

Each image also carries the Typst version as a tag, for example `0.15.1`.
If a new version gives you trouble, you can go back to an older one:

```bash
podman pull ghcr.io/qwrtln/homm3bg-typst:0.15.1
podman tag ghcr.io/qwrtln/homm3bg-typst:0.15.1 ghcr.io/qwrtln/homm3bg-typst:latest
```

With Docker, write `docker` in place of `podman`.

## The old image

The LaTeX version of the book used another image, `ghcr.io/qwrtln/homm3bg`.
If you do not build the LaTeX version anymore, you can remove it to free about 1.9 GB:

```bash
podman rmi ghcr.io/qwrtln/homm3bg:latest
```

With Docker, write `docker` in place of `podman`.
