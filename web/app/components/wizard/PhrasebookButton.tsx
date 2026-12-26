import { BookIcon } from "../header/icons.tsx";
import { Button } from "../ui/Button.tsx";

interface PhrasebookButtonProps {
  id: string;
  label?: string;
  onClick: () => void;
}

/** Opens the phrasebook for a wizard field, under the same icon as in the menu. */
export function PhrasebookButton({ id, label = "Choose from the phrasebook…", onClick }: PhrasebookButtonProps) {
  return (
    <Button id={id} variant="link" iconed onClick={onClick}>
      <BookIcon />
      {label}
    </Button>
  );
}
