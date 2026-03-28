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

type Settings = {
  size: SizeKey
  difficulty: Difficulty
  theme: ThemeKey
  language: LanguageKey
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
  themes: Record<ThemeKey, string>
  sizes: Record<SizeKey, string>
  cellAria: (row: number, col: number) => string
  clearValue: string
}

const SETTINGS_KEY = 'sudoku-trainer-settings-v1'
const UI_KEY = 'sudoku-trainer-ui-v1'

const DEFAULT_SETTINGS: Settings = {
  size: '4x4',
  difficulty: 'easy',
  theme: 'sunny',
  language: 'en',
}

const SIZE_OPTIONS: SizeKey[] = ['4x4', '6x6', '9x9']
const DIFFICULTY_OPTIONS: Difficulty[] = ['easy', 'normal', 'hard']
const THEME_OPTIONS: ThemeKey[] = ['sunny', 'mint', 'ocean']
const LANGUAGE_OPTIONS: { value: LanguageKey; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
  { value: 'pl', label: 'Polski' },
]

const I18N: Record<LanguageKey, Translations> = {
  en: {
    title: 'Sudoku Trainer',
    subtitle: 'Small game for focus and logic practice.',
    board: 'Board',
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
    solved: 'Great job! Puzzle solved.',
    solvedAction: 'Start a new puzzle',
    statuses: {
      initial: 'Fill the board and solve it!',
      newPuzzle: 'New puzzle is ready.',
      noHintNeeded: 'No hint needed.',
      hintPlaced: 'Hint placed.',
      undone: 'Last move undone.',
      undoEmpty: 'Nothing to undo.',
      perfect: 'Perfect. Everything is correct.',
      noMistakes: (empty) => `No mistakes. Empty cells left: ${empty}.`,
      mistakesFound: (wrong) => `Mistakes found: ${wrong}. Check red cells.`,
    },
    difficulties: { easy: 'Easy', normal: 'Normal', hard: 'Hard' },
    themes: { sunny: 'Sunny', mint: 'Mint', ocean: 'Ocean' },
    sizes: { '4x4': '4x4 (start)', '6x6': '6x6', '9x9': '9x9' },
    cellAria: (row, col) => `row ${row}, column ${col}`,
    clearValue: 'Clear',
  },
  ru: {
    title: 'Тренажер Судоку',
    subtitle: 'Небольшая игра для тренировки внимания и логики.',
    board: 'Поле',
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
    solved: 'Отлично! Судоку решено.',
    solvedAction: 'Начать новую игру',
    statuses: {
      initial: 'Заполни поле и реши судоку!',
      newPuzzle: 'Новая игра готова.',
      noHintNeeded: 'Подсказка не нужна.',
      hintPlaced: 'Подсказка добавлена.',
      undone: 'Последний ход отменен.',
      undoEmpty: 'Отменять нечего.',
      perfect: 'Идеально. Все ответы верные.',
      noMistakes: (empty) => `Ошибок нет. Пустых клеток: ${empty}.`,
      mistakesFound: (wrong) => `Ошибок: ${wrong}. Проверь красные клетки.`,
    },
    difficulties: { easy: 'Легко', normal: 'Нормально', hard: 'Сложно' },
    themes: { sunny: 'Солнечная', mint: 'Мятная', ocean: 'Океан' },
    sizes: { '4x4': '4x4 (старт)', '6x6': '6x6', '9x9': '9x9' },
    cellAria: (row, col) => `строка ${row}, столбец ${col}`,
    clearValue: 'Очистить',
  },
  pl: {
    title: 'Trener Sudoku',
    subtitle: 'Mała gra do ćwiczenia skupienia i logiki.',
    board: 'Plansza',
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
    solved: 'Świetnie! Sudoku rozwiązane.',
    solvedAction: 'Rozpocznij nową grę',
    statuses: {
      initial: 'Uzupełnij planszę i rozwiąż sudoku!',
      newPuzzle: 'Nowa gra gotowa.',
      noHintNeeded: 'Podpowiedź nie jest potrzebna.',
      hintPlaced: 'Dodano podpowiedź.',
      undone: 'Cofnięto ostatni ruch.',
      undoEmpty: 'Brak ruchu do cofnięcia.',
      perfect: 'Idealnie. Wszystkie odpowiedzi są poprawne.',
      noMistakes: (empty) => `Brak błędów. Puste pola: ${empty}.`,
      mistakesFound: (wrong) => `Liczba błędów: ${wrong}. Sprawdź czerwone pola.`,
    },
    difficulties: { easy: 'Łatwy', normal: 'Normalny', hard: 'Trudny' },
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

    if (!['easy', 'normal', 'hard'].includes(difficulty)) {
      return { ...DEFAULT_SETTINGS, size, theme, language: language as LanguageKey }
    }

    if (!['sunny', 'mint', 'ocean'].includes(theme)) {
      return { ...DEFAULT_SETTINGS, size, difficulty: difficulty as Difficulty, language: language as LanguageKey }
    }

    if (!['en', 'ru', 'pl'].includes(language)) {
      return { ...DEFAULT_SETTINGS, size, difficulty: difficulty as Difficulty, theme: theme as ThemeKey }
    }

    return {
      size: size as SizeKey,
      difficulty: difficulty as Difficulty,
      theme: theme as ThemeKey,
      language: language as LanguageKey,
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

function App() {
  const [settings, setSettings] = useState<Settings>(() => readSettings())
  const [game, setGame] = useState<GameState>(() => createGame(readSettings()))
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null)
  const [status, setStatus] = useState<StatusState>({ key: 'initial' })
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [drawerPinned, setDrawerPinned] = useState<boolean>(() => readUiPrefs().drawerPinned)
  const [drawerOpen, setDrawerOpen] = useState<boolean>(() => readUiPrefs().drawerPinned)
  const [numberPicker, setNumberPicker] = useState<NumberPickerState | null>(null)
  const boardRef = useRef<HTMLElement | null>(null)
  const pickerRef = useRef<HTMLDivElement | null>(null)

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

  useEffect(() => {
    if (!numberPicker) {
      return
    }

    const closeOnOutsidePress = (event: PointerEvent) => {
      const target = event.target as Node
      if (pickerRef.current?.contains(target)) {
        return
      }
      setNumberPicker(null)
    }

    window.addEventListener('pointerdown', closeOnOutsidePress)
    return () => {
      window.removeEventListener('pointerdown', closeOnOutsidePress)
    }
  }, [numberPicker])

  const startNewGame = (nextSettings: Settings = settings) => {
    setGame(createGame(nextSettings))
    setSelectedCell(null)
    setNumberPicker(null)
    setHistory([])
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

  const updateValue = (row: number, col: number, value: number) => {
    if (game.fixed[row][col] || solved) {
      setNumberPicker(null)
      return
    }

    if (value < 0 || value > spec.size) {
      setNumberPicker(null)
      return
    }

    if (value === game.board[row][col]) {
      setNumberPicker(null)
      return
    }

    pushHistory()

    setGame((prev) => {
      const board = prev.board.map((line) => [...line])
      board[row][col] = value
      return { ...prev, board }
    })

    setStatus({ key: 'none' })
    setNumberPicker(null)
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
    pushHistory()
    setGame((prev) => {
      const board = prev.board.map((line) => [...line])
      const fixed = prev.fixed.map((line) => [...line])
      board[row][col] = prev.solution[row][col]
      fixed[row][col] = true
      return { ...prev, board, fixed }
    })

    setSelectedCell([row, col])
    setStatus({ key: 'hintPlaced' })
  }

  const handleUndo = () => {
    if (history.length === 0) {
      setStatus({ key: 'undoEmpty' })
      return
    }

    const previous = history[history.length - 1]
    setHistory((prev) => prev.slice(0, -1))
    setGame(previous.game)
    setSelectedCell(previous.selectedCell)
    setNumberPicker(null)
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

  const openNumberPicker = (row: number, col: number, event: MouseEvent<HTMLButtonElement>) => {
    setSelectedCell([row, col])

    if (solved || game.fixed[row][col]) {
      setNumberPicker(null)
      return
    }

    const boardRect = boardRef.current?.getBoundingClientRect()
    const cellRect = event.currentTarget.getBoundingClientRect()

    if (!boardRect) {
      return
    }

    const x = cellRect.left - boardRect.left + cellRect.width / 2
    const placeAbove = cellRect.top - boardRect.top > 92
    const y = placeAbove ? cellRect.top - boardRect.top - 8 : cellRect.bottom - boardRect.top + 8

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
            <div className="win-actions">
              <button type="button" className="win-btn-secondary" onClick={handleUndo}>
                {t.undoPrevious}
              </button>
              <button type="button" className="win-btn-primary" onClick={() => startNewGame()}>
                {t.newGame}
              </button>
            </div>
            <p>{t.solvedAction}</p>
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
              {drawerPinned ? t.unpin : t.pin}
            </button>
            {!drawerPinned && (
              <button type="button" className="small-btn" onClick={() => setDrawerOpen(false)}>
                {t.hide}
              </button>
            )}
          </div>
        </div>

        <section className="panel">
          <label>
            {t.language}
            <select
              value={settings.language}
              onChange={(event) => {
                const nextLanguage = event.target.value as LanguageKey
                setSettings((prev) => ({ ...prev, language: nextLanguage }))
              }}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t.board}
            <select
              value={settings.size}
              onChange={(event) => {
                const nextSettings = { ...settings, size: event.target.value as SizeKey }
                setSettings(nextSettings)
                startNewGame(nextSettings)
              }}
            >
              {SIZE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {t.sizes[option]}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t.difficulty}
            <select
              value={settings.difficulty}
              onChange={(event) => {
                const nextSettings = { ...settings, difficulty: event.target.value as Difficulty }
                setSettings(nextSettings)
                startNewGame(nextSettings)
              }}
            >
              {DIFFICULTY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {t.difficulties[option]}
                </option>
              ))}
            </select>
          </label>

          <label>
            {t.theme}
            <select
              value={settings.theme}
              onChange={(event) => {
                const nextTheme = event.target.value as ThemeKey
                setSettings((prev) => ({ ...prev, theme: nextTheme }))
              }}
            >
              {THEME_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {t.themes[option]}
                </option>
              ))}
            </select>
          </label>
        </section>

        <div className="actions vertical">
          <button type="button" onClick={() => startNewGame()}>
            {t.newGame}
          </button>
          <button type="button" onClick={handleUndo}>
            {t.undo}
          </button>
          <button type="button" onClick={handleHint}>
            {t.hint}
          </button>
          <button type="button" onClick={handleCheck}>
            {t.check}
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

        <section
          className="board"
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
                  {value === 0 ? '' : value}
                </button>
              )
            }),
          )}

          {numberPicker && (
            <div
              ref={pickerRef}
              className={`number-picker ${numberPicker.placeAbove ? 'above' : 'below'} size-${spec.size}`}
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
                  {digit}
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
