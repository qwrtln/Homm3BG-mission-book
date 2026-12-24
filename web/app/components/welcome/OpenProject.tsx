import { useRef } from "react";
import { openProjectFile } from "../../modules/project-file.ts";
import { useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";

/** Brings a downloaded project back: the button, its hidden file input, and why the last file did not open. */
export function OpenProject() {
  const wizardOpen = useAppStore((s) => s.wizard.open);
  const error = useAppStore((s) => s.projectError);
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="mt-7 border-t border-line pt-5" hidden={wizardOpen}>
      <Button id="project-open" onClick={() => input.current?.click()}>
        Open a project file
      </Button>
      <input
        ref={input}
        type="file"
        id="project-file"
        accept=".zip,application/zip"
        hidden
        onChange={(event) => {
          const [file] = event.target.files ?? [];
          event.target.value = ""; // so the same file can be picked again
          if (file) void openProjectFile(file);
        }}
      />
      <p className="mt-2 mb-0 text-small text-muted">
        Takes the .zip from Download &gt; Project. You can also drop it anywhere on this page.
      </p>
      <p className="bad mt-2 mb-0 text-small" id="project-error" role="alert" hidden={error === null}>
        {error}
      </p>
    </div>
  );
}
