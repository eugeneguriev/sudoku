export type SizeKey = '4x4' | '6x6' | '9x9'

export type SudokuSpec = {
  size: number
  boxRows: number
  boxCols: number
}

export type Difficulty = 'easy' | 'normal' | 'hard' | 'extreme'

export const SUDOKU_SPECS: Record<SizeKey, SudokuSpec> = {
  '4x4': { size: 4, boxRows: 2, boxCols: 2 },
  '6x6': { size: 6, boxRows: 2, boxCols: 3 },
  '9x9': { size: 9, boxRows: 3, boxCols: 3 },
}

export type Puzzle = {
  puzzle: number[][]
  solution: number[][]
  fixed: boolean[][]
}

function shuffle<T>(list: T[]): T[] {
  const arr = [...list]
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

function range(size: number): number[] {
  return [...Array(size).keys()]
}

function buildPermutation(size: number, groupSize: number): number[] {
  const groups = shuffle(range(size / groupSize))
  const result: number[] = []

  for (const group of groups) {
    const segment = shuffle(range(groupSize)).map((item) => group * groupSize + item)
    result.push(...segment)
  }

  return result
}

function cloneBoard(board: number[][]): number[][] {
  return board.map((row) => [...row])
}

function getGivenCount(size: number, difficulty: Difficulty): number {
  const ratioByDifficulty: Record<Difficulty, number> = {
    easy: 0.62,
    normal: 0.5,
    hard: 0.4,
    extreme: 0.32,
  }

  const minByDifficulty: Record<Difficulty, Record<number, number>> = {
    easy: { 4: 9, 6: 16, 9: 30 },
    normal: { 4: 8, 6: 14, 9: 26 },
    hard: { 4: 7, 6: 12, 9: 24 },
    extreme: { 4: 5, 6: 10, 9: 20 },
  }

  const computed = Math.round(size * size * ratioByDifficulty[difficulty])
  return Math.max(minByDifficulty[difficulty][size], computed)
}

function createSolvedBoard(spec: SudokuSpec): number[][] {
  const { size, boxRows, boxCols } = spec
  const rows = buildPermutation(size, boxRows)
  const cols = buildPermutation(size, boxCols)
  const numbers = shuffle(range(size).map((n) => n + 1))

  const pattern = (row: number, col: number) =>
    ((row % boxRows) * boxCols + Math.floor(row / boxRows) + col) % size

  return rows.map((row) => cols.map((col) => numbers[pattern(row, col)]))
}

export function generatePuzzle(sizeKey: SizeKey, difficulty: Difficulty): Puzzle {
  const spec = SUDOKU_SPECS[sizeKey]
  const solution = createSolvedBoard(spec)
  const puzzle = cloneBoard(solution)
  const fixed = solution.map((row) => row.map(() => false))

  const keep = getGivenCount(spec.size, difficulty)
  const cells = shuffle(range(spec.size * spec.size))
  const keepCells = new Set(cells.slice(0, keep))

  for (let row = 0; row < spec.size; row += 1) {
    for (let col = 0; col < spec.size; col += 1) {
      const idx = row * spec.size + col
      if (!keepCells.has(idx)) {
        puzzle[row][col] = 0
      } else {
        fixed[row][col] = true
      }
    }
  }

  return { puzzle, solution, fixed }
}

export function isSolved(board: number[][], solution: number[][]): boolean {
  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      if (board[row][col] !== solution[row][col]) {
        return false
      }
    }
  }

  return true
}

export function getRandomEmptyCell(board: number[][]): [number, number] | null {
  const emptyCells: [number, number][] = []

  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      if (board[row][col] === 0) {
        emptyCells.push([row, col])
      }
    }
  }

  if (emptyCells.length === 0) {
    return null
  }

  return emptyCells[Math.floor(Math.random() * emptyCells.length)]
}
