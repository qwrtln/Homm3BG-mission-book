#!/usr/bin/env python3
"""Runs the shell commands of a GitHub workflow on this computer, in the current folder.

  run_workflow.py <workflow.yaml> <job> [name=value]... [--image IMAGE]

Steps that use an action (checkout, upload, publish) are only named. Give the values of matrix and
inputs as matrix.language=pl. "docker" is podman if there is no docker. Run it in a fresh clone.
"""
import os, pathlib, re, shutil, subprocess, sys, tempfile

import yaml

args = sys.argv[1:]
image = args.pop(args.index("--image") + 1) if "--image" in args else None
args = [a for a in args if a != "--image"]
flow, job = yaml.safe_load(open(args[0])), args[1]
values = dict(a.split("=", 1) for a in args[2:])
values.setdefault("github.event_name", "push")
values.update({f"env.{k}": str(v) for k, v in flow.get("env", {}).items()})
tmp = pathlib.Path(tempfile.mkdtemp())
if not shutil.which("docker"):
    # podman already gives files to the user who runs it, so --user is left out.
    (tmp / "docker").write_text('#!/bin/bash\na=("$@"); [[ "$4" == /* ]]; for i in "${!a[@]}"; do [[ "${a[i]}" == --user ]] && unset "a[i]" "a[i+1]"; done\nexec podman "${a[@]}"\n')
    (tmp / "docker").chmod(0o755)

def fill(text):
    return re.sub(r"\$\{\{\s*(.+?)\s*\}\}", lambda m: values.get(m[1], ""), text)

failed = False
for step in flow["jobs"][job]["steps"]:
    name = fill(step.get("name", step.get("uses", "")))
    if "run" not in step:
        print(f"--    {name}: not run here ({step['uses']})")
        continue
    if failed and step.get("if") != "always()":
        print(f"SKIP  {name}")
        continue
    condition = str(step.get("if", ""))
    if (m := re.fullmatch(r"(\S+) (==|!=) '(\S+)'", condition)) and (values.get(m[1]) == m[3]) != (m[2] == "=="):
        print(f"--    {name}: skipped by its condition")
        continue
    out, env_file = tmp / "output", tmp / "env"
    out.write_text(""); env_file.write_text("")
    env = {**os.environ, "PATH": f"{tmp}:{os.environ['PATH']}", "GITHUB_OUTPUT": str(out), "GITHUB_ENV": str(env_file),
           "GITHUB_WORKSPACE": os.getcwd(), **{k: str(v) for k, v in flow.get("env", {}).items()}}
    text = fill(step["run"])
    if image:
        env["IMAGE"] = image
        text = text.replace("ghcr.io/qwrtln/homm3bg-typst:latest", image)
    run = subprocess.run(["bash", "-e", "-o", "pipefail", "-c", text] if step.get("shell") == "bash" else ["bash", "-e", "-c", text],
                         env=env, text=True, capture_output=True)
    failed |= run.returncode != 0
    print(f"{'ok   ' if run.returncode == 0 else 'FAIL '} {name}")
    for line in (run.stdout + run.stderr).strip().split("\n")[-8:]:
        if line:
            print("        " + line[:200])
    for file, prefix in ((out, f"steps.{step.get('id')}.outputs."), (env_file, "env.")):
        for key, value in re.findall(r"(?m)^(\w+)=(.*)$", file.read_text()):
            values[prefix + key] = values[prefix + key.lower()] = value
            print(f"        -> {prefix}{key} = {value[:160]}")
sys.exit(failed)
