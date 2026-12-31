import { useStore } from "zustand";
import { createStore } from "zustand/vanilla";
import type { ErrorSpot } from "../shared/build-plan.ts";
import type { DownloadProgress } from "../shared/download-progress.ts";
import type { Language } from "../shared/languages.ts";
import type { WelcomeEntry } from "../shared/local-drafts.ts";
import type { WizardAnswers } from "../shared/scenario-wizard.ts";
import type { Baseline } from "../shared/unsaved.ts";
import { initialWizardFields, type WizardFields } from "../shared/wizard-fields.ts";

/** The app's shared fields, read and written by the modules with `store.getState()` and `store.setState()`. */
export interface AppState {
  entries: ScenarioEntry[];
  chosenPath: string | null;
  chosenTitle: string;
  building: boolean;
  lastPdf: Blob | null;
  /** The editor source lastPdf was made from; null when no PDF is shown. */
  pdfSource: string | null;
  /** The uploadsSignature of the build lastPdf came from; null when no PDF is shown. */
  pdfUploads: string | null;
  /** Repository path of the scenario lastPdf shows; names its download. */
  pdfPath: string | null;
  /** Repository path -> the bytes a contributor added from their own machine. */
  uploadedFiles: Map<string, Uint8Array>;
  /** What "nothing to save" looks like for the open scenario; null when none is open. */
  clean: Baseline | null;
}

/**
 * Where the last save or resumed draft landed: what "Save again" pushes to
 * and "Open PR" opens against.
 *
 * `edit` is set while a member is editing an existing scenario in place, and
 * `startOver` there means the first save must reset the branch to the default
 * branch. The save that does it clears it, so later saves build on top.
 *
 * `committedUploads` holds the upload paths the branch carries: a resumed
 * draft's assets, then whatever the last save pushed. One missing from the
 * uploads dialog at the next save was dropped or renamed, and comes off the
 * branch.
 *
 * `saving` is true while a save is on its way to GitHub.
 */
export interface SaveState {
  lastSaveTarget: SaveTarget | null;
  edit: { startOver: boolean } | null;
  committedUploads: Set<string>;
  saving: boolean;
}

/** The dialogs the header opens. */
export type DialogName =
  | "about"
  | "help"
  | "feedback"
  | "upload"
  | "signin"
  | "token"
  | "phrasebook"
  | "headerpicture"
  | "art";

/** The tabs of the Maps & images dialog. */
export type ImagesTab = "maps" | "header" | "art";

/** The card a double-click on the PDF asks the Maps & images dialog to show. */
export type ImagesFocus = { kind: "map"; id: number } | { kind: "book-map"; name: string } | { kind: "header" };

/** The start wizard's fields that take a phrase. All but "units" are named as the headings of shared/scenario-text/ are. */
export type WizardPhraseField = "units" | "victory" | "defeat" | "events" | "rules";

/** What the phrasebook writes into: the open editor, or a field of the start wizard. */
export type PhrasebookTarget = "editor" | WizardPhraseField;

/** What a confirmation asks, as confirmAction() takes it. */
export interface ConfirmOptions {
  title: string;
  message: string;
  warning: string;
  okLabel: string;
  cancelLabel?: string;
  /** a third button, between Cancel and the confirming one; absent, the dialog has two */
  altLabel?: string;
  /** a checkbox label; present, the confirming button stays disabled until it is ticked */
  acknowledge?: string;
  danger: boolean;
}

/** Which button answered a confirmation. Escape and closing answer "cancel". */
export type ConfirmChoice = "confirm" | "alt" | "cancel";

/** A pending confirmation: its question, and the promise's resolver. */
export interface ConfirmRequest {
  options: ConfirmOptions;
  resolve: (choice: ConfirmChoice) => void;
}

/** One notice. `id` changes with every notice, so showing the same text twice restarts the timer. */
export interface ToastNotice {
  id: number;
  message: string;
  tone: "ok" | "bad";
  /** A button in the notice. */
  action?: { label: string; run: () => void };
}

/** What the header renders from. The modules that open, build and save write it; the header components read it. */
export interface HeaderState {
  theme: "dark" | "light";
  /** Whether a GitHub token is held: the sign-in button, or the save controls and Sign out. */
  signedIn: boolean;
  /** Whether the header names the open scenario (with Save) instead of the app. */
  scenarioHeaderVisible: boolean;
  /** Whether Build, Download and Maps & images show: a scenario is open and its workspace is up. */
  actionsVisible: boolean;
  /** Whether a scenario waits behind the welcome screen, so its resume row reads "Currently editing". */
  parked: boolean;
  buildDisabled: boolean;
  /** The idle Build button's title, naming the build key for this platform. Empty until initBuildTitle() runs. */
  buildIdleTitle: string;
  /** The Build button's width while it reads "Stop", pinned so a shrinking button does not slide its neighbours; null when idle. */
  buildMinWidth: number | null;
  downloadDisabled: boolean;
  /** Whether the open scenario shows a locally saved copy, not the original source. */
  draftNote: boolean;
  /** Whether the open scenario differs from its last clean state; the note also needs a sign-in. */
  dirty: boolean;
  /** The category select stays locked until the first text is in the editor: a move now would carry the previous text. */
  categoryHold: boolean;
  /** Why the last category move was refused; null when there is nothing to say. */
  categoryNote: string | null;
  /** Whether "Open PR" shows beside Save. */
  openPrVisible: boolean;
  /** The pull request "View PR" links to; null while there is none. */
  prUrl: string | null;
  /** True while the pull request is being opened. */
  openingPr: boolean;
}

/** What React components render from; the old modules reach it through the dialog helpers below. */
export interface UiState extends HeaderState {
  /** Which of the menu's dialogs are open. Independent, so Help can open over About. */
  dialogs: Record<DialogName, boolean>;
  /** Set by whatever opens the phrasebook. */
  phrasebookTarget: PhrasebookTarget;
  /** The tab of the Maps & images dialog: Maps at first, then the one last shown. */
  imagesTab: ImagesTab;
  /** The card the open Maps & images dialog marks and focuses; null when the header's button opened it. */
  imagesFocus: ImagesFocus | null;
  /** Whose header image the picker sets: the start wizard's, or the open scenario's ("dialog"). Set by whatever opens it. */
  headerPictureTarget: UploadPanelId;
  confirm: ConfirmRequest | null;
  toast: ToastNotice | null;
  /** What was downloaded before the dialog that asks for feedback; null means it is closed. */
  downloadCallout: "pdf" | "project" | null;
  /** Whether the dialog that follows a save and suggests a pull request is open. */
  submitReminder: boolean;
  /** The dialog that follows a contributor's new pull request: its address, and a picture of the first page. */
  scenarioSent: { prUrl: string; page: string | null } | null;
}

/**
 * The welcome screen's picker: what to search for, what is picked, and where
 * it is filed. `components/welcome/*` render from it; `modules/picker.ts`
 * writes it (and github/resume.ts's edit flow).
 */
export interface PickerState {
  /** The language a new scenario starts in: it picks the list, the templates and the wizard's wording. */
  scenarioLanguage: Language;
  /** The languages whose scenario list is on its way. */
  loadingLanguages: readonly Language[];
  /** Whether the signed-in contributor can edit existing scenarios, not only add new ones. */
  isMember: boolean;
  /** "new" starts a fresh scenario; "edit" changes one in place (members only). */
  pickerMode: "new" | "edit";
  /** The current pick's repository path — a real entry or a blank template; null until something is picked. */
  pendingPath: string | null;
  /** What the picked row showed, mirrored into the search box. */
  pendingTitle: string;
  /** Where a new scenario is filed; null until chosen. */
  chosenCategory: string | null;
  /** True while opening an edit pick disables "Open editor". */
  pickerBusy: boolean;
  /** An error from opening an edit pick, shown in go-hint until the next pick or mode change. */
  pickerError: string | null;
  /** Set when the scenario list failed to load; shown in the search dropdown. */
  entriesError: string | null;
  /** Why the last project file did not open; null when there is nothing to say. */
  projectError: string | null;
}

/** The resume block on the welcome screen: unfinished scenarios, on GitHub and in this browser. */
export interface ResumeState {
  visible: boolean;
  /** Whether the lookup is running: the block shows its spinner instead of its hint. */
  searching: boolean;
  entries: WelcomeEntry[];
  /** Why the last scenario from GitHub did not open; null when there is nothing to say. */
  error: string | null;
}

/** The one opening under way from a resume row or an edit button. While it is set, no other one starts. */
export interface OpeningState {
  /** Which control was pressed: a resume row's key, or "edit:go", "edit:continue", "edit:start-over". */
  key: string;
  /** The scenario's name, for screen readers. */
  label: string;
  /** Whether the wait passed SLOW_WAIT_MS, so the control shows it. */
  slow: boolean;
}

/** The question asked when an edit branch of the picked scenario already exists, with what each answer does. */
export interface EditBranchPrompt {
  onContinue: () => void;
  onStartOver: () => void;
}

/**
 * Which view of the page shows: the welcome screen or the workspace, and the
 * welcome screen's own parts. `components/App.tsx` and `components/welcome/*`
 * render from it; `modules/workspace.ts` and `github/*` write it.
 */
export interface ViewState {
  /** Whether the workspace shows in place of the welcome screen. */
  workspaceShown: boolean;
  /** True for the moment the welcome screen fades out before the workspace comes in. */
  welcomeLeaving: boolean;
  /** Counts the workspace's entrances; each one replays its animation. */
  workspaceEntrance: number;
  resume: ResumeState;
  /** Whether the author opened the create section; once true it never hides again. */
  createOpen: boolean;
  /** The pending edit-branch question; null when none is asked. */
  editBranch: EditBranchPrompt | null;
  opening: OpeningState | null;
}

/** The two places that draw an upload panel: the header's dialog, and the start wizard's panes. */
export type UploadPanelId = "dialog" | "wizard";

/**
 * One file a contributor added from their own machine, before and after it
 * is staged at a repository path.
 */
export interface PendingUpload {
  bytes: Uint8Array;
  /** The filename as chosen on their machine. */
  originalName: string;
  /** Where the build sees it; null until staged. */
  path: string | null;
  /** Object URL of the bytes, for the thumbnail; revoked with the upload. */
  preview: string;
  /** Stays the same through renames and a shrink, which replaces the bytes. */
  id: number;
  /** Whether the image will print well. */
  check: import("../shared/image-check.ts").ImageCheck;
  /** The shrink the contributor asked for: under way, or why the original stayed. */
  shrink: "idle" | "running" | "failed" | "notSmaller";
}

/**
 * A map layout: its image, the player counts it is for, and the map editor's
 * optional save string, which travels as a .map file under the same name.
 */
export interface MapUpload extends PendingUpload {
  /** The player counts ticked, ascending. */
  counts: number[];
  /** The name the contributor typed, or null to derive it from the counts. */
  customName: string | null;
  /** What the rename box shows while it has focus; null shows the staged name. */
  renameText: string | null;
  /** The file name the source's #map commands know it by; null until it is first staged. */
  sourceName: string | null;
  /** Made from one of the book's maps: it never takes the name of one. */
  ofBook: boolean;
  mapCode: string;
  mapFilePath: string | null;
}

/** A picture of the contributor's own, staged in assets/art/. */
export interface ArtUpload extends PendingUpload {
  /** The rename box's text. The staged name can differ: made safe, and free. */
  name: string;
  /** The name the source may refer to: the staged one as of the last time the box was left. */
  sourceName: string;
  /** Whether it has color, which the book's faint art has not. */
  colored: boolean;
}

/** What a field's status line says: its hint, or why the last pick was refused. Anything but the hint reads as a problem. */
export type UploadStatus = { kind: "hint" } | { kind: "text"; text: string } | { kind: "mapCode" };

/** One panel's header image and map layouts, as `components/uploads/` draws them. */
export interface UploadPanelState {
  header: PendingUpload | null;
  /** The header's rename box. */
  headerName: string;
  /** What the rename box was last filled with from the scenario's name. */
  headerAutoName: string;
  headerStatus: UploadStatus;
  maps: MapUpload[];
  mapsStatus: UploadStatus;
  /** The pictures for assets/art/; the wizard adds none. */
  art: ArtUpload[];
  artStatus: UploadStatus;
}

/** The "Draw a map" dialog: the map editor in an iframe. `modules/map-editor.ts` writes it. */
export interface MapEditorState {
  panel: UploadPanelId;
  /** The layout being edited (PendingUpload.id), or null for a new one. */
  uploadId: number | null;
  /** The book's map this is a copy of, which the scenario switches from; null otherwise. */
  copyOf: string | null;
  /** The save string to open; "" for an empty map. */
  map: string;
  phase: "loading" | "ready" | "exporting";
  /** Why it is stuck or what went wrong; null when all is well. */
  problem: "timeout" | "load" | "export" | null;
  dirty: boolean;
  empty: boolean;
}

/**
 * The start wizard: where it is, and what it holds. `components/wizard/*`
 * render from it; `modules/wizard.ts` writes it.
 */
export interface WizardState {
  /** Whether the wizard shows in place of the copy-or-blank picker. */
  open: boolean;
  /** Whether the panes hold a run that switching away keeps for later. */
  started: boolean;
  current: number;
  /** The furthest pane shown in this run; the panes past it hold only their defaults. */
  furthest: number;
  creating: boolean;
  /** Why the last attempt to make the scenario failed. */
  error: string | null;
  /** What the passed panes answered; a skipped pane has no fields here. */
  answers: Partial<WizardAnswers>;
  fields: WizardFields;
}

export interface WizardUiState {
  wizard: WizardState;
  /** Whether the preview emptied the PDF pane of the scenario left behind the welcome screen, so returning to it must build. */
  previewTookPane: boolean;
  uploadPanels: Record<UploadPanelId, UploadPanelState>;
  /** null means the map editor's dialog is closed. */
  mapEditor: MapEditorState | null;
}

/** What the status bar says: its text, whether the spinner turns beside it, and the tone it is coloured in. */
export interface StatusState {
  text: string;
  spinning: boolean;
  tone: "" | "ok" | "bad";
}

/** What the PDF pane shows: a centred message, the loading spinner with its caption, or the drawn pages. */
export type PdfPaneContent =
  | { kind: "empty" }
  | { kind: "message"; text: string }
  | { kind: "loading"; text: string }
  | { kind: "pages" };

/** The failed build's first error, as the error panel shows it. `id` is new for every error, so the log folds shut again. */
export interface BuildErrorState {
  id: number;
  firstError: string | null;
  /** The scenario spot behind firstError; null when there is none. */
  errorSpot: ErrorSpot | null;
  log: string;
}

/** An open "Before you open a pull request" dialog, as its promise's resolver. */
export interface SubmitRequest {
  resolve: (confirmed: boolean) => void;
}

/**
 * What the workspace region renders from: the status bar, the build's step,
 * the PDF pane and its zoom, the error panel and the submit dialog.
 * `modules/status.ts`, `modules/build.ts` and `pdf/view.ts` write it.
 */
export interface WorkspaceState {
  status: StatusState;
  /** The build's current step, short; shown over the pages while a build runs. */
  buildPhase: string;
  /** What the compiler's worker has downloaded; null before it says. */
  download: DownloadProgress | null;
  buildError: BuildErrorState | null;
  pdfPane: PdfPaneContent;
  /** Share of the fit-to-width size the pages draw at. Kept across rebuilds and scenarios. */
  pdfZoom: number;
  /** How many pages the pane draws. */
  pdfPageCount: number;
  /** The editor's text as of its last change, for the stale-PDF notice. */
  editorText: string;
  /** Whether the PDF rebuilds by itself after a pause in typing. */
  autoBuild: boolean;
  /** How many changes the editor has made; counts up on each one. */
  editCount: number;
  /** editCount when `status` was last written: a lower value than editCount means an edit came after it. */
  statusEditCount: number;
  submit: SubmitRequest | null;
}

export type StoreState = AppState & SaveState & UiState & PickerState & ViewState & WizardUiState & WorkspaceState;

/** A panel with nothing staged. */
export function initialUploadPanel(): UploadPanelState {
  return {
    header: null,
    headerName: "",
    headerAutoName: "",
    headerStatus: { kind: "hint" },
    maps: [],
    mapsStatus: { kind: "hint" },
    art: [],
    artStatus: { kind: "hint" },
  };
}

/** A wizard nobody has opened. */
export function initialWizard(): WizardState {
  return {
    open: false,
    started: false,
    current: 0,
    furthest: 0,
    creating: false,
    error: null,
    answers: {},
    fields: initialWizardFields(),
  };
}

/** The state a fresh page starts from. */
export function initialState(): StoreState {
  return {
    entries: [], // every scenario the search can offer (mission + draft, not templates)
    chosenPath: null, // path of the entry currently loaded in the editor
    chosenTitle: "",
    building: false,
    lastPdf: null,
    pdfSource: null, // the editor source lastPdf was made from
    pdfUploads: null, // the uploadsSignature of the build lastPdf came from
    pdfPath: null, // the scenario lastPdf shows, which names its download

    // Files a contributor added from their own machine, not the repository: a
    // new header image or new map art the scenario does not have committed
    // yet. Keyed by the repository path the build should see them at, so a
    // build both fetches around them and prefers them outright when a path
    // collides with a real repo file.
    uploadedFiles: new Map(), // path -> Uint8Array

    clean: null,

    lastSaveTarget: null,
    edit: null,
    committedUploads: new Set(),
    saving: false,

    theme: "light",
    signedIn: false,
    scenarioHeaderVisible: false,
    actionsVisible: false,
    parked: false,
    buildDisabled: true,
    buildIdleTitle: "",
    buildMinWidth: null,
    downloadDisabled: true,
    draftNote: false,
    dirty: false,
    categoryHold: false,
    categoryNote: null,
    openPrVisible: false,
    prUrl: null,
    openingPr: false,

    dialogs: {
      about: false,
      help: false,
      feedback: false,
      upload: false,
      signin: false,
      token: false,
      phrasebook: false,
      headerpicture: false,
      art: false,
    },
    phrasebookTarget: "editor",
    imagesTab: "maps",
    imagesFocus: null,
    headerPictureTarget: "wizard",
    confirm: null,
    toast: null,
    downloadCallout: null,
    submitReminder: false,
    scenarioSent: null,

    scenarioLanguage: "en",
    loadingLanguages: [],
    isMember: false,
    pickerMode: "new",
    pendingPath: null,
    pendingTitle: "",
    chosenCategory: null,
    pickerBusy: false,
    pickerError: null,
    entriesError: null,
    projectError: null,

    workspaceShown: false,
    welcomeLeaving: false,
    workspaceEntrance: 0,
    resume: { visible: false, searching: false, entries: [], error: null },
    createOpen: false,
    editBranch: null,
    opening: null,

    wizard: initialWizard(),
    previewTookPane: false,
    uploadPanels: { dialog: initialUploadPanel(), wizard: initialUploadPanel() },
    mapEditor: null,

    status: { text: "Ready.", spinning: false, tone: "" },
    buildPhase: "",
    download: null,
    buildError: null,
    pdfPane: { kind: "empty" },
    pdfZoom: 1,
    pdfPageCount: 0,
    editorText: "",
    autoBuild: true,
    editCount: 0,
    statusEditCount: 0,
    submit: null,
  };
}

/** Whether the PDF pane stands beside the wizard and shows its answers. */
export function previewShown(state: StoreState): boolean {
  return state.wizard.open && !state.workspaceShown;
}

/** The vanilla store: `getState`, `setState` and `subscribe` for the modules not yet migrated to React. */
export const store = createStore<StoreState>(() => initialState());

/** The store as a hook: `useAppStore((s) => s.chosenPath)` re-renders only when that field changes. */
export function useAppStore<T>(selector: (state: StoreState) => T): T {
  return useStore(store, selector);
}

/** Updates the resume block, keeping the fields not named. */
export function setResume(patch: Partial<ResumeState>): void {
  store.setState((state) => ({ resume: { ...state.resume, ...patch } }));
}

/** Opens one of the menu's dialogs. */
export function openDialog(name: DialogName): void {
  store.setState((state) => ({ dialogs: { ...state.dialogs, [name]: true } }));
}

/** Opens the Maps & images dialog on one card, in the card's tab. */
export function openImagesAt(focus: ImagesFocus): void {
  store.setState({ imagesTab: focus.kind === "header" ? "header" : "maps", imagesFocus: focus });
  openDialog("upload");
}

/** Marks a dialog closed, when the dialog closed itself. */
export function dialogClosed(name: DialogName): void {
  if (store.getState().dialogs[name]) store.setState((state) => ({ dialogs: { ...state.dialogs, [name]: false } }));
}

/**
 * Asks in the page's own modal. A second question while one is open answers
 * the first with "cancel".
 *
 * @returns the button that was pressed
 */
export function requestChoice(options: ConfirmOptions): Promise<ConfirmChoice> {
  store.getState().confirm?.resolve("cancel");
  return new Promise((resolve) => {
    store.setState({ confirm: { options, resolve } });
  });
}

/**
 * Asks in the page's own modal, with the two buttons.
 *
 * @returns true only when the confirming button was pressed
 */
export async function requestConfirm(options: ConfirmOptions): Promise<boolean> {
  return (await requestChoice(options)) === "confirm";
}

/** Answers the open confirmation and removes it. */
export function answerConfirm(choice: ConfirmChoice): void {
  const { confirm } = store.getState();
  if (confirm === null) return;
  store.setState({ confirm: null });
  confirm.resolve(choice);
}
