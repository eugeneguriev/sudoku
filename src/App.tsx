import {
  Check,
  ChevronDown,
  EyeOff,
  Lightbulb,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Trophy,
  UserRound,
  type LucideIcon,
} from 'lucide-react'
import { type CSSProperties, type MouseEvent, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import {
  type Difficulty,
  type SizeKey,
  SUDOKU_SPECS,
  generatePuzzle,
  getRandomEmptyCell,
  isSolved,
} from './sudoku'

type ThemeKey = 'sunny' | 'mint' | 'ocean'
type LanguageKey = 'en' | 'ru' | 'pl'
type GameModeKey = 'classic' | 'graphics'

type Settings = {
  size: SizeKey
  difficulty: Difficulty
  theme: ThemeKey
  language: LanguageKey
  gameMode: GameModeKey
}

type GameState = {
  board: number[][]
  solution: number[][]
  fixed: boolean[][]
}

type UiPrefs = {
  drawerPinned: boolean
}

type ConfettiPiece = {
  left: number
  delay: number
  duration: number
  hue: number
  drift: number
}

type SelectOption<T extends string> = {
  value: T
  label: string
}

type HistoryEntry = {
  game: GameState
  selectedCell: [number, number] | null
}

type NumberPickerState = {
  row: number
  col: number
  x: number
  y: number
  placeAbove: boolean
}

type LeaderboardEntry = {
  id: string
  name: string | null
  mode: GameModeKey
  difficulty: Difficulty
  size: SizeKey
  timeMs: number
  createdAt: string
}

type StatusState =
  | { key: 'initial' }
  | { key: 'none' }
  | { key: 'newPuzzle' }
  | { key: 'noHintNeeded' }
  | { key: 'hintPlaced' }
  | { key: 'undone' }
  | { key: 'undoEmpty' }
  | { key: 'perfect' }
  | { key: 'noMistakes'; empty: number }
  | { key: 'mistakesFound'; wrong: number }

type Translations = {
  title: string
  subtitle: string
  board: string
  gameMode: string
  difficulty: string
  theme: string
  language: string
  newGame: string
  undo: string
  undoPrevious: string
  hint: string
  check: string
  pin: string
  unpin: string
  hide: string
  menu: string
  closeSettings: string
  collapseSettings: string
  expandSettings: string
  solved: string
  solvedAction: string
  recordSaved: string
  recordSkipped: string
  leaderboard: string
  closeLeaderboard: string
  yourName: string
  editName: string
  saveName: string
  anonymous: string
  noResults: string
  place: string
  time: string
  player: string
  size: string
  statuses: {
      initial: string
      newPuzzle: string
      noHintNeeded: string
      hintPlaced: string
      undone: string
      undoEmpty: string
      perfect: string
      noMistakes: (empty: number) => string
      mistakesFound: (wrong: number) => string
  }
  difficulties: Record<Difficulty, string>
  modes: Record<GameModeKey, string>
  themes: Record<ThemeKey, string>
  sizes: Record<SizeKey, string>
  cellAria: (row: number, col: number) => string
  clearValue: string
}

const SETTINGS_KEY = 'sudoku-trainer-settings-v1'
const UI_KEY = 'sudoku-trainer-ui-v1'
const LEADERBOARD_KEY = 'sudoku-trainer-leaderboard-v1'
const PLAYER_NAME_KEY = 'sudoku-trainer-player-name-v1'

const DEFAULT_SETTINGS: Settings = {
  size: '4x4',
  difficulty: 'easy',
  theme: 'sunny',
  language: 'en',
  gameMode: 'classic',
}

const SIZE_OPTIONS: SizeKey[] = ['4x4', '6x6', '9x9']
const DIFFICULTY_OPTIONS: Difficulty[] = ['easy', 'normal', 'hard', 'extreme']
const THEME_OPTIONS: ThemeKey[] = ['sunny', 'mint', 'ocean']
const GAME_MODE_OPTIONS: GameModeKey[] = ['classic', 'graphics']
const LANGUAGE_OPTIONS: { value: LanguageKey; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
  { value: 'pl', label: 'Polski' },
]

const GRAPHIC_POOL = [
  '🚗',
  '🧸',
  '⚽',
  '🌸',
  '🚀',
  '🧩',
  '🎈',
  '🎮',
  '🛹',
  '🚂',
  '🪁',
  '🎲',
  '🛼',
  '🧃',
  '🍭',
  '🪀',
  '🧱',
  '🐶',
  '🐱',
  '🦊',
  '🐼',
  '🐸',
  '🐧',
]

const I18N: Record<LanguageKey, Translations> = {
  en: {
    title: 'Sudoku Trainer',
    subtitle: 'Small game for focus and logic practice',
    board: 'Board',
    gameMode: 'Game Type',
    difficulty: 'Difficulty',
    theme: 'Theme',
    language: 'Language',
    newGame: 'New',
    undo: 'Undo',
    undoPrevious: 'Undo previous move',
    hint: 'Hint',
    check: 'Check',
    pin: 'Pin',
    unpin: 'Unpin',
    hide: 'Hide',
    menu: 'Menu',
    closeSettings: 'Close settings',
    collapseSettings: 'Collapse settings drawer',
    expandSettings: 'Expand settings drawer',
    solved: 'Great job! Puzzle solved',
    solvedAction: 'Start a new puzzle',
    recordSaved: 'Result saved to leaderboard',
    recordSkipped: 'Result is not counted after using Hint or Undo',
    leaderboard: 'Leaderboard',
    closeLeaderboard: 'Close leaderboard',
    yourName: 'Your name',
    editName: 'Edit name',
    saveName: 'Save',
    anonymous: 'Anonymous',
    noResults: 'No results yet',
    place: 'Place',
    time: 'Time',
    player: 'Player',
    size: 'Board',
    statuses: {
      initial: 'Fill the board and solve it!',
      newPuzzle: 'New puzzle is ready',
      noHintNeeded: 'No hint needed',
      hintPlaced: 'Hint placed',
      undone: 'Last move undone',
      undoEmpty: 'Nothing to undo',
      perfect: 'Perfect, everything is correct',
      noMistakes: (empty) => `No mistakes, empty cells left: ${empty}`,
      mistakesFound: (wrong) => `Mistakes found: ${wrong}, check red cells`,
    },
    difficulties: { easy: 'Easy', normal: 'Normal', hard: 'Hard', extreme: 'Extreme' },
    modes: { classic: 'Classic', graphics: 'Graphics' },
    themes: { sunny: 'Sunny', mint: 'Mint', ocean: 'Ocean' },
    sizes: { '4x4': '4x4 (start)', '6x6': '6x6', '9x9': '9x9' },
    cellAria: (row, col) => `row ${row}, column ${col}`,
    clearValue: 'Clear',
  },
  ru: {
    title: 'Тренажер Судоку',
    subtitle: 'Небольшая игра для тренировки внимания и логики',
    board: 'Поле',
    gameMode: 'Тип игры',
    difficulty: 'Сложность',
    theme: 'Тема',
    language: 'Язык',
    newGame: 'Новая',
    undo: 'Отмена',
    undoPrevious: 'Отмена предыдущего хода',
    hint: 'Подсказка',
    check: 'Проверить',
    pin: 'Закрепить',
    unpin: 'Открепить',
    hide: 'Скрыть',
    menu: 'Меню',
    closeSettings: 'Закрыть настройки',
    collapseSettings: 'Свернуть панель настроек',
    expandSettings: 'Развернуть панель настроек',
    solved: 'Отлично! Судоку решено',
    solvedAction: 'Начать новую игру',
    recordSaved: 'Результат сохранен в таблице лидеров',
    recordSkipped: 'Результат не учитывается после Подсказки или Отмены',
    leaderboard: 'Лидеры',
    closeLeaderboard: 'Закрыть лидеров',
    yourName: 'Имя игрока',
    editName: 'Изменить имя',
    saveName: 'Сохранить',
    anonymous: 'Аноним',
    noResults: 'Пока нет результатов',
    place: 'Место',
    time: 'Время',
    player: 'Игрок',
    size: 'Поле',
    statuses: {
      initial: 'Заполни поле и реши судоку!',
      newPuzzle: 'Новая игра готова',
      noHintNeeded: 'Подсказка не нужна',
      hintPlaced: 'Подсказка добавлена',
      undone: 'Последний ход отменен',
      undoEmpty: 'Отменять нечего',
      perfect: 'Идеально, все ответы верные',
      noMistakes: (empty) => `Ошибок нет, пустых клеток: ${empty}`,
      mistakesFound: (wrong) => `Ошибок: ${wrong}, проверь красные клетки`,
    },
    difficulties: { easy: 'Легко', normal: 'Нормально', hard: 'Сложно', extreme: 'Экстрим' },
    modes: { classic: 'Классика', graphics: 'Графика' },
    themes: { sunny: 'Солнечная', mint: 'Мятная', ocean: 'Океан' },
    sizes: { '4x4': '4x4 (старт)', '6x6': '6x6', '9x9': '9x9' },
    cellAria: (row, col) => `строка ${row}, столбец ${col}`,
    clearValue: 'Очистить',
  },
  pl: {
    title: 'Trener Sudoku',
    subtitle: 'Mała gra do ćwiczenia skupienia i logiki',
    board: 'Plansza',
    gameMode: 'Typ gry',
    difficulty: 'Poziom',
    theme: 'Motyw',
    language: 'Język',
    newGame: 'Nowa',
    undo: 'Cofnij',
    undoPrevious: 'Cofnij poprzedni ruch',
    hint: 'Podpowiedź',
    check: 'Sprawdź',
    pin: 'Przypnij',
    unpin: 'Odepnij',
    hide: 'Ukryj',
    menu: 'Menu',
    closeSettings: 'Zamknij ustawienia',
    collapseSettings: 'Zwiń panel ustawień',
    expandSettings: 'Rozwiń panel ustawień',
    solved: 'Świetnie! Sudoku rozwiązane',
    solvedAction: 'Rozpocznij nową grę',
    recordSaved: 'Wynik zapisany w tabeli',
    recordSkipped: 'Wynik nie liczy się po użyciu Podpowiedzi lub Cofnij',
    leaderboard: 'Ranking',
    closeLeaderboard: 'Zamknij ranking',
    yourName: 'Nazwa gracza',
    editName: 'Zmień nazwę',
    saveName: 'Zapisz',
    anonymous: 'Anonim',
    noResults: 'Brak wyników',
    place: 'Miejsce',
    time: 'Czas',
    player: 'Gracz',
    size: 'Plansza',
    statuses: {
      initial: 'Uzupełnij planszę i rozwiąż sudoku!',
      newPuzzle: 'Nowa gra gotowa',
      noHintNeeded: 'Podpowiedź nie jest potrzebna',
      hintPlaced: 'Dodano podpowiedź',
      undone: 'Cofnięto ostatni ruch',
      undoEmpty: 'Brak ruchu do cofnięcia',
      perfect: 'Idealnie, wszystkie odpowiedzi są poprawne',
      noMistakes: (empty) => `Brak błędów, puste pola: ${empty}`,
      mistakesFound: (wrong) => `Liczba błędów: ${wrong}, sprawdź czerwone pola`,
    },
    difficulties: { easy: 'Łatwy', normal: 'Normalny', hard: 'Trudny', extreme: 'Ekstremalny' },
    modes: { classic: 'Klasyczna', graphics: 'Graficzna' },
    themes: { sunny: 'Słoneczny', mint: 'Miętowy', ocean: 'Oceaniczny' },
    sizes: { '4x4': '4x4 (start)', '6x6': '6x6', '9x9': '9x9' },
    cellAria: (row, col) => `wiersz ${row}, kolumna ${col}`,
    clearValue: 'Wyczyść',
  },
}

function readUiPrefs(): UiPrefs {
  if (typeof window === 'undefined') {
    return { drawerPinned: true }
  }

  try {
    const raw = window.localStorage.getItem(UI_KEY)
    if (!raw) {
      return { drawerPinned: true }
    }
    const parsed = JSON.parse(raw) as Partial<UiPrefs>
    return { drawerPinned: parsed.drawerPinned ?? true }
  } catch {
    return { drawerPinned: true }
  }
}

function readPlayerName(): string {
  if (typeof window === 'undefined') {
    return ''
  }
  return window.localStorage.getItem(PLAYER_NAME_KEY) ?? ''
}

function readLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') {
    return []
  }

  try {
    const raw = window.localStorage.getItem(LEADERBOARD_KEY)
    if (!raw) {
      return []
    }
    const parsed = JSON.parse(raw) as LeaderboardEntry[]
    return parsed.filter(
      (entry) =>
        ['classic', 'graphics'].includes(entry.mode) &&
        ['easy', 'normal', 'hard', 'extreme'].includes(entry.difficulty) &&
        ['4x4', '6x6', '9x9'].includes(entry.size) &&
        typeof entry.timeMs === 'number' &&
        Number.isFinite(entry.timeMs),
    )
  } catch {
    return []
  }
}

function readSettings(): Settings {
  if (typeof window === 'undefined') {
    return DEFAULT_SETTINGS
  }

  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY)
    if (!raw) {
      return DEFAULT_SETTINGS
    }

    const parsed = JSON.parse(raw) as Partial<Settings>
    const size = parsed.size && parsed.size in SUDOKU_SPECS ? parsed.size : DEFAULT_SETTINGS.size
    const difficulty = parsed.difficulty ?? DEFAULT_SETTINGS.difficulty
    const theme = parsed.theme ?? DEFAULT_SETTINGS.theme
    const language = parsed.language ?? DEFAULT_SETTINGS.language
    const gameMode = parsed.gameMode ?? DEFAULT_SETTINGS.gameMode

    if (!['easy', 'normal', 'hard', 'extreme'].includes(difficulty)) {
      return { ...DEFAULT_SETTINGS, size, theme, language: language as LanguageKey }
    }

    if (!['sunny', 'mint', 'ocean'].includes(theme)) {
      return { ...DEFAULT_SETTINGS, size, difficulty: difficulty as Difficulty, language: language as LanguageKey }
    }

    if (!['en', 'ru', 'pl'].includes(language)) {
      return { ...DEFAULT_SETTINGS, size, difficulty: difficulty as Difficulty, theme: theme as ThemeKey }
    }

    if (!['classic', 'graphics'].includes(gameMode)) {
      return {
        ...DEFAULT_SETTINGS,
        size,
        difficulty: difficulty as Difficulty,
        theme: theme as ThemeKey,
        language: language as LanguageKey,
      }
    }

    return {
      size: size as SizeKey,
      difficulty: difficulty as Difficulty,
      theme: theme as ThemeKey,
      language: language as LanguageKey,
      gameMode: gameMode as GameModeKey,
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

function createGame(settings: Settings): GameState {
  const next = generatePuzzle(settings.size, settings.difficulty)
  return {
    board: next.puzzle.map((row) => [...row]),
    solution: next.solution,
    fixed: next.fixed,
  }
}

function cloneGame(game: GameState): GameState {
  return {
    board: game.board.map((row) => [...row]),
    solution: game.solution.map((row) => [...row]),
    fixed: game.fixed.map((row) => [...row]),
  }
}

function getStatusText(status: StatusState, t: Translations): string {
  if (status.key === 'none') {
    return ''
  }
  if (status.key === 'initial') {
    return t.statuses.initial
  }
  if (status.key === 'newPuzzle') {
    return t.statuses.newPuzzle
  }
  if (status.key === 'noHintNeeded') {
    return t.statuses.noHintNeeded
  }
  if (status.key === 'hintPlaced') {
    return t.statuses.hintPlaced
  }
  if (status.key === 'undone') {
    return t.statuses.undone
  }
  if (status.key === 'undoEmpty') {
    return t.statuses.undoEmpty
  }
  if (status.key === 'perfect') {
    return t.statuses.perfect
  }
  if (status.key === 'noMistakes') {
    return t.statuses.noMistakes(status.empty)
  }
  return t.statuses.mistakesFound(status.wrong)
}

function withIcon(Icon: LucideIcon, label: string) {
  return (
    <>
      <span className="btn-icon" aria-hidden="true">
        <Icon />
      </span>
      <span className="btn-label">{label}</span>
    </>
  )
}

function CustomSelect<T extends string>({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: T
  onChange: (value: T) => void
  options: SelectOption<T>[]
  ariaLabel: string
}) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const selected = options.find((option) => option.value === value) ?? options[0]

  useEffect(() => {
    if (!open) {
      return
    }

    const handleOutside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!rootRef.current?.contains(target)) {
        setOpen(false)
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    window.addEventListener('pointerdown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      window.removeEventListener('pointerdown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  return (
    <div className={`custom-select ${open ? 'open' : ''}`} ref={rootRef}>
      <button
        type="button"
        className="custom-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="custom-select-value">{selected.label}</span>
        <span className="custom-select-chevron" aria-hidden="true">
          <ChevronDown />
        </span>
      </button>
      {open && (
        <div className="custom-select-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              className={`custom-select-option ${option.value === value ? 'active' : ''}`}
              onClick={() => {
                onChange(option.value)
                setOpen(false)
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

function getPickerWidth(size: number): number {
  if (size === 4) {
    return 136
  }
  if (size === 6) {
    return 172
  }
  return 180
}

function getPickerHeight(size: number): number {
  const digitRows = size === 4 ? 2 : Math.ceil(size / 3)
  const rows = digitRows + 1
  return rows * 34 + (rows - 1) * 6 + 16
}

function pickRandomGraphicSet(): string[] {
  const pool = [...GRAPHIC_POOL]
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, 9)
}

function getDisplayValue(value: number, gameMode: GameModeKey, graphicSet: string[]): string {
  if (value === 0) {
    return ''
  }
  if (gameMode === 'classic') {
    return String(value)
  }
  return graphicSet[value - 1] ?? String(value)
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function nowMs(): number {
  return new Date().getTime()
}

function App() {
  const [settings, setSettings] = useState<Settings>(() => readSettings())
  const [game, setGame] = useState<GameState>(() => createGame(readSettings()))
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null)
  const [status, setStatus] = useState<StatusState>({ key: 'initial' })
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [drawerPinned, setDrawerPinned] = useState<boolean>(() => readUiPrefs().drawerPinned)
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() => readUiPrefs().drawerPinned)
  const [numberPicker, setNumberPicker] = useState<NumberPickerState | null>(null)
  const [pickerClosing, setPickerClosing] = useState(false)
  const [graphicSet, setGraphicSet] = useState<string[]>(() => pickRandomGraphicSet())
  const [playerName, setPlayerName] = useState<string>(() => readPlayerName())
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() => readLeaderboard())
  const [leaderboardOpen, setLeaderboardOpen] = useState(false)
  const [lbModeTab, setLbModeTab] = useState<GameModeKey>('classic')
  const [lbDifficultyTab, setLbDifficultyTab] = useState<Difficulty>('easy')
  const [lbSizeTab, setLbSizeTab] = useState<SizeKey>('4x4')
  const [nameEditorOpen, setNameEditorOpen] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [runStartedAt, setRunStartedAt] = useState<number>(() => nowMs())
  const [runElapsedMs, setRunElapsedMs] = useState(0)
  const [runEligible, setRunEligible] = useState(true)
  const [runFinishedMs, setRunFinishedMs] = useState<number | null>(null)
  const [runRecorded, setRunRecorded] = useState(false)
  const boardRef = useRef<HTMLElement | null>(null)
  const pickerRef = useRef<HTMLDivElement | null>(null)
  const pickerCloseTimerRef = useRef<number | null>(null)

  const spec = SUDOKU_SPECS[settings.size]
  const solved = useMemo(() => isSolved(game.board, game.solution), [game.board, game.solution])
  const t = I18N[settings.language]
  const confetti = useMemo<ConfettiPiece[]>(
    () =>
      Array.from({ length: 28 }, (_, index) => {
        const wave = (Math.sin(index * 2.17) + 1) / 2
        const tilt = (Math.cos(index * 1.37) + 1) / 2
        return {
          left: 4 + ((index * 13.7) % 92),
          delay: wave * 0.35,
          duration: 1.3 + tilt * 0.8,
          hue: 170 + ((index * 29) % 140),
          drift: -30 + wave * 60,
        }
      }),
    [],
  )

  useEffect(() => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    window.localStorage.setItem(UI_KEY, JSON.stringify({ drawerPinned }))
  }, [drawerPinned])

  useEffect(
    () => () => {
      if (pickerCloseTimerRef.current) {
        window.clearTimeout(pickerCloseTimerRef.current)
      }
    },
    [],
  )

  useEffect(() => {
    window.localStorage.setItem(PLAYER_NAME_KEY, playerName.trim())
  }, [playerName])

  useEffect(() => {
    window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(leaderboard))
  }, [leaderboard])

  useEffect(() => {
    if (solved) {
      return
    }

    const tick = window.setInterval(() => {
      setRunElapsedMs(nowMs() - runStartedAt)
    }, 250)

    return () => {
      window.clearInterval(tick)
    }
  }, [runStartedAt, solved])

  const closeNumberPicker = (animated: boolean) => {
    if (!numberPicker) {
      setPickerClosing(false)
      return
    }

    if (pickerCloseTimerRef.current) {
      window.clearTimeout(pickerCloseTimerRef.current)
      pickerCloseTimerRef.current = null
    }

    if (!animated) {
      setPickerClosing(false)
      setNumberPicker(null)
      return
    }

    setPickerClosing(true)
    pickerCloseTimerRef.current = window.setTimeout(() => {
      setNumberPicker(null)
      setPickerClosing(false)
      pickerCloseTimerRef.current = null
    }, 160)
  }

  useEffect(() => {
    if (!numberPicker) {
      return
    }

    const closeOnOutsidePress = (event: PointerEvent) => {
      const target = event.target as Node
      if (pickerRef.current?.contains(target)) {
        return
      }
      if (pickerCloseTimerRef.current) {
        window.clearTimeout(pickerCloseTimerRef.current)
        pickerCloseTimerRef.current = null
      }
      setPickerClosing(true)
      pickerCloseTimerRef.current = window.setTimeout(() => {
        setNumberPicker(null)
        setPickerClosing(false)
        pickerCloseTimerRef.current = null
      }, 160)
    }

    window.addEventListener('pointerdown', closeOnOutsidePress)
    return () => {
      window.removeEventListener('pointerdown', closeOnOutsidePress)
    }
  }, [numberPicker])

  const startNewGame = (nextSettings: Settings = settings) => {
    setGame(createGame(nextSettings))
    setGraphicSet(pickRandomGraphicSet())
    setSelectedCell(null)
    closeNumberPicker(false)
    setHistory([])
    setRunStartedAt(nowMs())
    setRunElapsedMs(0)
    setRunEligible(true)
    setRunFinishedMs(null)
    setRunRecorded(false)
    setStatus({ key: 'newPuzzle' })
  }

  const pushHistory = () => {
    setHistory((prev) => [
      ...prev.slice(-149),
      {
        game: cloneGame(game),
        selectedCell,
      },
    ])
  }

  const completeRunIfSolved = (board: number[][]) => {
    if (runRecorded || !isSolved(board, game.solution)) {
      return
    }

    const finalMs = nowMs() - runStartedAt
    setRunElapsedMs(finalMs)
    setRunFinishedMs(finalMs)
    setRunRecorded(true)

    if (!runEligible) {
      return
    }

    const cleanName = playerName.trim()
    const createdAt = new Date().toISOString()
    const entry: LeaderboardEntry = {
      id: `${createdAt}-${settings.gameMode}-${settings.difficulty}-${settings.size}-${leaderboard.length}`,
      name: cleanName === '' ? null : cleanName,
      mode: settings.gameMode,
      difficulty: settings.difficulty,
      size: settings.size,
      timeMs: finalMs,
      createdAt,
    }
    setLeaderboard((prev) => [entry, ...prev].slice(0, 500))
  }

  const updateValue = (row: number, col: number, value: number) => {
    if (game.fixed[row][col] || solved) {
      closeNumberPicker(true)
      return
    }

    if (value < 0 || value > spec.size) {
      closeNumberPicker(true)
      return
    }

    if (value === game.board[row][col]) {
      closeNumberPicker(true)
      return
    }

    pushHistory()

    const nextBoard = game.board.map((line) => [...line])
    nextBoard[row][col] = value
    setGame((prev) => ({ ...prev, board: nextBoard }))
    completeRunIfSolved(nextBoard)

    setStatus({ key: 'none' })
    closeNumberPicker(true)
  }

  const handleHint = () => {
    if (solved) {
      return
    }

    const emptyCell = getRandomEmptyCell(game.board)
    let target = emptyCell

    if (!target) {
      for (let row = 0; row < spec.size; row += 1) {
        for (let col = 0; col < spec.size; col += 1) {
          if (game.board[row][col] !== game.solution[row][col]) {
            target = [row, col]
            break
          }
        }
        if (target) {
          break
        }
      }
    }

    if (!target) {
      setStatus({ key: 'noHintNeeded' })
      return
    }

    const [row, col] = target
    setRunEligible(false)
    pushHistory()
    const nextBoard = game.board.map((line) => [...line])
    const nextFixed = game.fixed.map((line) => [...line])
    nextBoard[row][col] = game.solution[row][col]
    nextFixed[row][col] = true
    setGame((prev) => ({ ...prev, board: nextBoard, fixed: nextFixed }))

    setSelectedCell([row, col])
    setStatus({ key: 'hintPlaced' })
    completeRunIfSolved(nextBoard)
  }

  const handleUndo = () => {
    if (history.length === 0) {
      setStatus({ key: 'undoEmpty' })
      return
    }

    const previous = history[history.length - 1]
    setRunEligible(false)
    setHistory((prev) => prev.slice(0, -1))
    setGame(previous.game)
    setSelectedCell(previous.selectedCell)
    closeNumberPicker(false)
    setStatus({ key: 'undone' })
  }

  const handleCheck = () => {
    let wrong = 0
    let empty = 0

    for (let row = 0; row < spec.size; row += 1) {
      for (let col = 0; col < spec.size; col += 1) {
        const value = game.board[row][col]
        if (value === 0) {
          empty += 1
        } else if (value !== game.solution[row][col]) {
          wrong += 1
        }
      }
    }

    if (wrong === 0 && empty === 0) {
      setStatus({ key: 'perfect' })
      return
    }

    if (wrong === 0) {
      setStatus({ key: 'noMistakes', empty })
      return
    }

    setStatus({ key: 'mistakesFound', wrong })
  }

  const selectedValue = selectedCell ? game.board[selectedCell[0]][selectedCell[1]] : 0
  const pickerDigits = Array.from({ length: spec.size }, (_, index) => index + 1)
  const leaderboardTop = useMemo(
    () =>
      leaderboard
        .filter(
          (entry) =>
            entry.mode === lbModeTab &&
            entry.difficulty === lbDifficultyTab &&
            entry.size === lbSizeTab,
        )
        .sort((a, b) => a.timeMs - b.timeMs)
        .slice(0, 10),
    [leaderboard, lbModeTab, lbDifficultyTab, lbSizeTab],
  )

  const openNumberPicker = (row: number, col: number, event: MouseEvent<HTMLButtonElement>) => {
    setSelectedCell([row, col])

    if (solved || game.fixed[row][col]) {
      closeNumberPicker(false)
      return
    }

    const boardRect = boardRef.current?.getBoundingClientRect()
    const cellRect = event.currentTarget.getBoundingClientRect()

    if (!boardRect) {
      return
    }

    const pickerWidth = getPickerWidth(spec.size)
    const pickerHalf = pickerWidth / 2
    const screenPadding = 8
    const desiredX = cellRect.left + cellRect.width / 2
    const minX = pickerHalf + screenPadding
    const maxX = window.innerWidth - pickerHalf - screenPadding
    const clampedX = Math.max(minX, Math.min(desiredX, maxX))

    const pickerHeight = getPickerHeight(spec.size)
    const spaceAbove = cellRect.top
    const spaceBelow = window.innerHeight - cellRect.bottom
    const placeAbove = spaceAbove > pickerHeight + 12 || spaceAbove > spaceBelow

    const x = clampedX - boardRect.left
    const y = placeAbove
      ? cellRect.top - boardRect.top - 8
      : cellRect.bottom - boardRect.top + 8

    if (pickerCloseTimerRef.current) {
      window.clearTimeout(pickerCloseTimerRef.current)
      pickerCloseTimerRef.current = null
    }
    setPickerClosing(false)
    setNumberPicker({ row, col, x, y, placeAbove })
  }

  return (
    <main className={`app theme-${settings.theme} ${drawerPinned ? 'with-pinned-drawer' : 'with-flyout-drawer'}`}>
      {solved && (
        <section className="win-overlay" aria-live="polite">
          <div className="confetti-layer" aria-hidden="true">
            {confetti.map((piece, index) => (
              <span
                key={`confetti-${index}`}
                className="confetti-piece"
                style={
                  {
                    left: `${piece.left}%`,
                    animationDelay: `${piece.delay}s`,
                    animationDuration: `${piece.duration}s`,
                    '--confetti-color': `hsl(${piece.hue}deg 84% 72%)`,
                    '--confetti-drift': `${piece.drift}px`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
          <div className="win-content">
            <div className="win-badge" aria-hidden="true">
              <span>✓</span>
            </div>
            <h2>{t.solved}</h2>
            <p className="win-time">{formatDuration(runFinishedMs ?? runElapsedMs)}</p>
            <p className="win-record-state">{runEligible ? t.recordSaved : t.recordSkipped}</p>
            <div className="win-actions">
              <button type="button" className="win-btn-secondary" onClick={handleUndo}>
                {withIcon(RotateCcw, t.undoPrevious)}
              </button>
              <button type="button" className="win-btn-primary" onClick={() => startNewGame()}>
                {withIcon(Plus, t.newGame)}
              </button>
            </div>
            <p>{t.solvedAction}</p>
          </div>
        </section>
      )}

      {leaderboardOpen && (
        <section className="leaderboard-overlay" aria-live="polite">
          <div className="leaderboard-card">
            <header>
              <h2>{t.leaderboard}</h2>
              <button type="button" onClick={() => setLeaderboardOpen(false)}>
                {t.closeLeaderboard}
              </button>
            </header>

            <div className="leaderboard-meta">
              <span>{t.player}: {playerName.trim() === '' ? t.anonymous : playerName.trim()}</span>
            </div>

            <div className="leaderboard-tabs">
              <div className="tab-row">
                {GAME_MODE_OPTIONS.map((mode) => (
                  <button
                    key={`mode-${mode}`}
                    type="button"
                    className={`tab-btn ${lbModeTab === mode ? 'active' : ''}`}
                    onClick={() => setLbModeTab(mode)}
                  >
                    {t.modes[mode]}
                  </button>
                ))}
              </div>

              <div className="tab-row">
                {DIFFICULTY_OPTIONS.map((difficulty) => (
                  <button
                    key={`difficulty-${difficulty}`}
                    type="button"
                    className={`tab-btn ${lbDifficultyTab === difficulty ? 'active' : ''}`}
                    onClick={() => setLbDifficultyTab(difficulty)}
                  >
                    {t.difficulties[difficulty]}
                  </button>
                ))}
              </div>

              <div className="tab-row">
                {SIZE_OPTIONS.map((size) => (
                  <button
                    key={`size-${size}`}
                    type="button"
                    className={`tab-btn ${lbSizeTab === size ? 'active' : ''}`}
                    onClick={() => setLbSizeTab(size)}
                  >
                    {t.sizes[size]}
                  </button>
                ))}
              </div>
            </div>

            <div className="leaderboard-table-wrap">
              <table className="leaderboard-table">
                <thead>
                  <tr>
                    <th>{t.place}</th>
                    <th>{t.player}</th>
                    <th>{t.time}</th>
                  </tr>
                </thead>
                <tbody>
                  {leaderboardTop.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="empty-row">
                        {t.noResults}
                      </td>
                    </tr>
                  ) : (
                    leaderboardTop.map((entry, index) => (
                      <tr key={entry.id}>
                        <td>{index + 1}</td>
                        <td>{entry.name?.trim() ? entry.name : t.anonymous}</td>
                        <td>{formatDuration(entry.timeMs)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {nameEditorOpen && (
        <section className="leaderboard-overlay" aria-live="polite">
          <div className="leaderboard-card name-card">
            <header>
              <h2>{t.editName}</h2>
              <button type="button" onClick={() => setNameEditorOpen(false)}>
                {t.hide}
              </button>
            </header>
            <label className="name-label">
              {t.yourName}
              <input
                value={nameDraft}
                maxLength={24}
                onChange={(event) => setNameDraft(event.target.value)}
                placeholder={t.anonymous}
              />
            </label>
            <div className="name-actions">
              <button
                type="button"
                onClick={() => {
                  setPlayerName(nameDraft)
                  setNameEditorOpen(false)
                }}
              >
                {withIcon(Check, t.saveName)}
              </button>
            </div>
          </div>
        </section>
      )}

      {!drawerPinned && drawerOpen && (
        <button
          type="button"
          className="drawer-overlay"
          aria-label={t.closeSettings}
          onClick={() => setDrawerOpen(false)}
        />
      )}

      <aside className={`drawer ${drawerOpen ? 'open' : 'closed'} ${drawerPinned ? 'pinned' : ''}`}>
        <div className="drawer-header">
          <div>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
          </div>
          <div className="drawer-controls">
            <button
              type="button"
              className="small-btn"
              onClick={() => {
                if (drawerPinned) {
                  setDrawerPinned(false)
                  setDrawerOpen(false)
                } else {
                  setDrawerPinned(true)
                  setDrawerOpen(true)
                }
              }}
            >
              {drawerPinned ? withIcon(PinOff, t.unpin) : withIcon(Pin, t.pin)}
            </button>
            {!drawerPinned && (
              <button type="button" className="small-btn" onClick={() => setDrawerOpen(false)}>
                {withIcon(EyeOff, t.hide)}
              </button>
            )}
          </div>
        </div>

        <section className="panel">
          <div className="panel-group">
            <label>
              {t.gameMode}
              <CustomSelect<GameModeKey>
                ariaLabel={t.gameMode}
                value={settings.gameMode}
                onChange={(nextMode) => {
                  setSettings((prev) => ({ ...prev, gameMode: nextMode }))
                }}
                options={GAME_MODE_OPTIONS.map((option) => ({
                  value: option,
                  label: t.modes[option],
                }))}
              />
            </label>

            <label>
              {t.board}
              <CustomSelect<SizeKey>
                ariaLabel={t.board}
                value={settings.size}
                onChange={(nextSize) => {
                  const nextSettings = { ...settings, size: nextSize }
                  setSettings(nextSettings)
                  startNewGame(nextSettings)
                }}
                options={SIZE_OPTIONS.map((option) => ({
                  value: option,
                  label: t.sizes[option],
                }))}
              />
            </label>

            <label>
              {t.difficulty}
              <CustomSelect<Difficulty>
                ariaLabel={t.difficulty}
                value={settings.difficulty}
                onChange={(nextDifficulty) => {
                  const nextSettings = { ...settings, difficulty: nextDifficulty }
                  setSettings(nextSettings)
                  startNewGame(nextSettings)
                }}
                options={DIFFICULTY_OPTIONS.map((option) => ({
                  value: option,
                  label: t.difficulties[option],
                }))}
              />
            </label>
          </div>

          <div className="panel-group">
            <label>
              {t.theme}
              <CustomSelect<ThemeKey>
                ariaLabel={t.theme}
                value={settings.theme}
                onChange={(nextTheme) => {
                  setSettings((prev) => ({ ...prev, theme: nextTheme }))
                }}
                options={THEME_OPTIONS.map((option) => ({
                  value: option,
                  label: t.themes[option],
                }))}
              />
            </label>

            <label>
              {t.language}
              <CustomSelect<LanguageKey>
                ariaLabel={t.language}
                value={settings.language}
                onChange={(nextLanguage) => {
                  setSettings((prev) => ({ ...prev, language: nextLanguage }))
                }}
                options={LANGUAGE_OPTIONS}
              />
            </label>
          </div>
        </section>

        <div className="actions vertical">
          <button type="button" onClick={() => startNewGame()}>
            {withIcon(Plus, t.newGame)}
          </button>
          <button type="button" onClick={handleUndo}>
            {withIcon(RotateCcw, t.undo)}
          </button>
          <button type="button" onClick={handleHint}>
            {withIcon(Lightbulb, t.hint)}
          </button>
          <button type="button" onClick={handleCheck}>
            {withIcon(Check, t.check)}
          </button>
          <button
            type="button"
            onClick={() => {
              setLbModeTab(settings.gameMode)
              setLbDifficultyTab(settings.difficulty)
              setLbSizeTab(settings.size)
              setLeaderboardOpen(true)
            }}
          >
            {withIcon(Trophy, t.leaderboard)}
          </button>
          <button
            type="button"
            onClick={() => {
              setNameDraft(playerName)
              setNameEditorOpen(true)
            }}
          >
            {withIcon(UserRound, t.editName)}
          </button>
        </div>

        <div className="drawer-footer">
          <button
            type="button"
            className="edge-toggle"
            onClick={() => {
              if (drawerPinned) {
                setDrawerPinned(false)
                setDrawerOpen(false)
              } else {
                setDrawerOpen((prev) => !prev)
              }
            }}
            aria-label={drawerOpen ? t.collapseSettings : t.expandSettings}
          >
            {drawerOpen ? '<' : '>'}
          </button>
        </div>
      </aside>

      <section className="playground">
        {!drawerPinned && (
          <button type="button" className="open-drawer-btn" onClick={() => setDrawerOpen((prev) => !prev)}>
            <span className="burger-lines" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            <span className="burger-label">{t.menu}</span>
          </button>
        )}

        <p className="status">{solved ? t.solved : getStatusText(status, t)}</p>
        <p className="status timer">{formatDuration(solved && runFinishedMs ? runFinishedMs : runElapsedMs)}</p>

        <section
          className={`board mode-${settings.gameMode}`}
          ref={boardRef}
          style={{
            gridTemplateColumns: `repeat(${spec.size}, minmax(0, 1fr))`,
            width: `min(94vmin, ${Math.max(320, spec.size * 74)}px)`,
          }}
        >
          {game.board.map((row, rowIndex) =>
            row.map((value, colIndex) => {
              const selected =
                selectedCell && selectedCell[0] === rowIndex && selectedCell[1] === colIndex
              const inSelectedRow = selectedCell && selectedCell[0] === rowIndex
              const inSelectedCol = selectedCell && selectedCell[1] === colIndex
              const inSelectedBox =
                selectedCell &&
                Math.floor(rowIndex / spec.boxRows) === Math.floor(selectedCell[0] / spec.boxRows) &&
                Math.floor(colIndex / spec.boxCols) === Math.floor(selectedCell[1] / spec.boxCols)

              const wrong = value !== 0 && value !== game.solution[rowIndex][colIndex]
              const sameValue =
                selectedValue !== 0 &&
                value !== 0 &&
                selectedCell &&
                value === selectedValue &&
                !(selectedCell[0] === rowIndex && selectedCell[1] === colIndex)

              const classes = [
                'cell',
                game.fixed[rowIndex][colIndex] ? 'fixed' : 'editable',
                selected ? 'selected' : '',
                wrong ? 'wrong' : '',
                inSelectedRow || inSelectedCol || inSelectedBox ? 'focus-area' : '',
                sameValue ? 'same-value' : '',
                (rowIndex + 1) % spec.boxRows === 0 && rowIndex < spec.size - 1 ? 'box-row-end' : '',
                (colIndex + 1) % spec.boxCols === 0 && colIndex < spec.size - 1 ? 'box-col-end' : '',
                rowIndex === 0 && colIndex === 0 ? 'corner-tl' : '',
                rowIndex === 0 && colIndex === spec.size - 1 ? 'corner-tr' : '',
                rowIndex === spec.size - 1 && colIndex === 0 ? 'corner-bl' : '',
                rowIndex === spec.size - 1 && colIndex === spec.size - 1 ? 'corner-br' : '',
              ]
                .filter(Boolean)
                .join(' ')

              return (
                <button
                  type="button"
                  key={`${rowIndex}-${colIndex}`}
                  className={classes}
                  onClick={(event) => openNumberPicker(rowIndex, colIndex, event)}
                  aria-label={t.cellAria(rowIndex + 1, colIndex + 1)}
                >
                  {getDisplayValue(value, settings.gameMode, graphicSet)}
                </button>
              )
            }),
          )}

          {numberPicker && (
            <div
              ref={pickerRef}
              className={`number-picker ${numberPicker.placeAbove ? 'above' : 'below'} size-${spec.size} ${pickerClosing ? 'closing' : ''}`}
              style={{ left: numberPicker.x, top: numberPicker.y }}
              onPointerDown={(event) => event.stopPropagation()}
            >
              {pickerDigits.map((digit) => (
                <button
                  key={`digit-${digit}`}
                  type="button"
                  onPointerDown={(event) => {
                    event.preventDefault()
                    event.stopPropagation()
                    updateValue(numberPicker.row, numberPicker.col, digit)
                  }}
                >
                  {getDisplayValue(digit, settings.gameMode, graphicSet)}
                </button>
              ))}
              <button
                type="button"
                className="clear-btn"
                onPointerDown={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  updateValue(numberPicker.row, numberPicker.col, 0)
                }}
                aria-label={t.clearValue}
                title={t.clearValue}
              >
                ×
              </button>
            </div>
          )}
        </section>
      </section>
    </main>
  )
}

export default App
