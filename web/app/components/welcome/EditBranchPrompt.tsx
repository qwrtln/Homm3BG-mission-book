import { useAppStore } from "../../store.ts";
import { Button } from "../ui/Button.tsx";

/** The question asked when the member's earlier edit of the picked scenario is still on its branch. */
export function EditBranchPrompt() {
  const prompt = useAppStore((s) => s.editBranch);
  const slowKey = useAppStore((s) => (s.opening?.slow ? s.opening.key : null));
  const continuing = slowKey === "edit:continue";
  const startingOver = slowKey === "edit:start-over";

  return (
    <div className="edit-branch-prompt" id="edit-branch-prompt" hidden={prompt === null}>
      <h2 className="text-title">You already have an edit of this scenario in progress</h2>
      <p className="hint text-small">
        Continue from where you left off, or start over from the current Mission Book copy. Starting over replaces your
        earlier edit the moment you save.
      </p>
      <div className="scratch-row">
        <Button
          id="edit-continue"
          variant="primary"
          iconed
          aria-busy={continuing || undefined}
          disabled={startingOver}
          onClick={() => prompt?.onContinue()}
        >
          {continuing && <span className="spinner" aria-hidden="true" />}
          Continue my edit
        </Button>
        <Button
          id="edit-start-over"
          iconed
          aria-busy={startingOver || undefined}
          disabled={continuing}
          onClick={() => prompt?.onStartOver()}
        >
          {startingOver && <span className="spinner" aria-hidden="true" />}
          Start over from main
        </Button>
      </div>
    </div>
  );
}
