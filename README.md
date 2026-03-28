# Sudoku Trainer

Small SPA trainer for kids built with React + Vite + TypeScript.

## Features

- Board sizes: `4x4`, `6x6`, `9x9`
- Difficulty: `easy`, `normal`, `hard`
- Theme switcher: `sunny`, `mint`, `ocean`
- Actions: new game, hint, answer check
- Error highlighting and focused row/column/subgrid highlight
- Settings are saved in `localStorage`

## Run locally

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
npm run preview
```

## Deploy

This is a static Vite app, so it can be deployed for free to Vercel or Netlify by connecting this GitHub repository.

## Vercel setup

1. Push this repo to GitHub.
2. In Vercel: `Add New -> Project` and import this repo.
3. Framework preset should be auto-detected as `Vite`.
4. Build command: `npm run build`
5. Output directory: `dist`
6. Click `Deploy`.

`vercel.json` is already included with SPA rewrites, so direct links keep working.
