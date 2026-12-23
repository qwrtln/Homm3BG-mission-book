# Getting Started

There are three ways to work on a scenario.
Pick the first one that fits you.

1. **The Scenario Builder** (recommended) — works in your browser, nothing to install.
2. **Your operating system's packages** — install Typst and the other tools on your computer.
3. **A container** — one image with all the tools, if you prefer not to install them one by one.

## 1. Scenario Builder

Open the [**Scenario Builder**](https://qwrtln.github.io/Homm3BG-mission-book/builder/?utm_source=docs&utm_medium=referral) in your browser.
It lets you:

- start a new scenario from a guided setup, or edit an existing one,
- compile the scenario and preview the PDF in the browser,
- sign in with GitHub and open a pull request with your scenario.

You don't need Typst, git, or a copy of the repository.
You only need a [GitHub account](https://github.com/signup) to send your scenario.
Read the [**how-to guide**](scenarios.md) for what a good scenario contains.

Use a local setup (below) only if you want to work on the book itself, run the [**scripts**](scripts.md), or translate.

## 2. Operating system packages

To build the book on your computer, you need [**Typst**](https://github.com/typst/typst#installation) and git.
Please read the instructions for your operating system.
If you'd rather not install these tools, use the [**container**](#3-container) instead.

=== "Windows"

    ### Windows

    #### Install required software

    To work on the document, download and install the following:

     - [**Typst**](https://github.com/typst/typst#installation) - the program that makes the PDF files. Run `winget install --id Typst.Typst` in PowerShell.

     - [**git**](https://git-scm.com/) to commit files to the repository and provide command line environment.

     - [**uv**](https://docs.astral.sh/uv/getting-started/installation/) - it runs the Python scripts that make PDF files smaller, recolor maps and highlight changes. Run `winget install --id astral-sh.uv` in PowerShell.

     - [**ImageMagick**](https://imagemagick.org/script/download.php#windows) - a tool for processing images. The script that compares pages uses it.

     - [**Poppler**](https://github.com/oschwartz10612/poppler-windows) - it turns PDF pages into images, for screenshots and comparisons. Run `winget install --id oschwartz10612.Poppler` in PowerShell.

    Close git bash and open it again after installing, so that it finds the new programs.

    To work on **translations**, download and install the following:

     - [**Poedit**](https://poedit.net/) - a translation editor for files in the `translations/` directory.

     - [**GNU gettext**](https://mlocati.github.io/articles/gettext-iconv-windows.html) - download and install the 64-bit static release.

     - [**delta**](https://dandavison.github.io/delta/installation.html) - download the tool, unzip it, and put the `delta.exe` file into the `C:\Program Files\Git\mingw64\bin` directory. It helps you to view updates in the files to translate.

    To edit the files conveniently, install [**VSCode**](https://code.visualstudio.com/Download) with the [**Tinymist Typst extension**](https://marketplace.visualstudio.com/items?itemName=myriad-dreamin.tinymist).

    Building a book or a scenario in **another language than English** also needs po4a, which has no version for Windows.
    Use the [**container**](#3-container) for that.
    You can translate in Poedit without it, and see the finished pages once your pull request is merged.

    #### GitHub Account

    If you don't have an account on GitHub, please [create one](https://github.com/signup) now.

    #### Fork and clone the repository

    In the Mission Book's [GitHub repository](https://github.com/qwrtln/Homm3BG-mission-book), click "Fork":

    ![fork](assets/fork.png)

    Go to your repositories in GitHub, open the forked Mission Book repository, click the green "Code" button, and copy the clone URL:

    ![fork](assets/clone.png)

    Open the git program you installed.
    Run this command:

    ```bash
    git clone <copied_url>
    ```

    A new directory titled `Homm3bg-mission-book` should appear now in your file explorer.

    #### Building the project

    In the git bash console, run this command (see the [**build script**](scripts.md#buildsh) for details):

    ```bash
    tools/build.sh -d
    ```

    This will build the draft scenarios book.
    If the build is successful, it will open the PDF file for you, and you are all set to start working on your scenario.
    Check out the [**how-to guide**](scenarios.md) for writing your first scenario.

    #### Translate

    Check out the [**translation guide**](translations.md) for translating the scenarios.

=== "MacOS"
    ### MacOS

    You can install everything using Homebrew:

    ```bash
    brew install typst uv
    ```

    Fork the repository and clone it.
    To build the project, it's best to use the script (see the [**build script**](scripts.md#buildsh) for details):

    ```bash
    tools/build.sh -d
    ```

    You can also build a single scenario (see [**best practices**](scenarios.md#best-practices) for details):

    ```bash
    tools/build.sh -s 'my scenario'
    ```

    To work on localizations, make screenshots, optimize PDFs, etc., you will need some additional tools:
    ```bash
    brew install poppler po4a imagemagick git-delta entr
    ```

=== "Linux"
    ### Linux

    Install `typst` and `uv` using your package manager.

    Fork and clone the repo.
    To build the project, it's best to use the script (see the [**build script**](scripts.md#buildsh) for details):

    ```bash
    tools/build.sh -d
    ```

    To work on localizations, make screenshots, optimize PDFs, etc., you will need some additional tools:

    - entr
    - git-delta
    - imagemagick
    - po4a
    - poppler-utils

## 3. Container

There is also a [**container**](container.md) available, which contains all the necessary tools.
You only need Podman or Docker installed.
