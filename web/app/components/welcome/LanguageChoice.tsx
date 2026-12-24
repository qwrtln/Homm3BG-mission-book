import { isLanguage, LANGUAGE_CODES, LANGUAGE_NAMES } from "../../../shared/languages.ts";
import { chooseScenarioLanguage } from "../../modules/scenario-language.ts";
import { useAppStore } from "../../store.ts";
import { RadioGroup } from "../ui/RadioGroup.tsx";

/**
 * The language of the new scenario, for the picker and the wizard alike. Edit
 * mode keeps the scenario's own language, so the choice is greyed out there.
 */
export function LanguageChoice() {
  const language = useAppStore((s) => s.scenarioLanguage);
  const editMode = useAppStore((s) => s.pickerMode === "edit");

  return (
    <div className={`language-choice${editMode ? " dimmed" : ""}`} id="language-choice" inert={editMode}>
      <p className="mode-label text-small">Scenario language</p>
      <RadioGroup
        label="Scenario language"
        name="scenario-language"
        options={LANGUAGE_CODES.map((code) => ({ value: code, label: LANGUAGE_NAMES[code] }))}
        value={language}
        onChange={(value) => {
          if (isLanguage(value)) chooseScenarioLanguage(value);
        }}
      />
      <p className="hint text-small">
        Your scenario is written in it, and the list shows the scenarios available in it.
        {language !== "en" && " The Mission Book takes scenarios in English only, so you cannot open a pull request."}
      </p>
    </div>
  );
}
