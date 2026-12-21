# SlideForge — Presentation Design Platform

SlideForge is a browser-based presentation design and editing platform built with React, TypeScript, Vite, and Express. It enables users to create, customize, organize, preview, and export professional presentations.

## Features

- **Dashboard:** Manage recent presentations, projects, and templates.
- **Presentation Creation:** Create blank presentations or start with predefined templates.
- **Slide Editor:** Add, duplicate, delete, and reorder slides.
- **Text Editing:** Customize text, fonts, colors, alignment, and formatting.
- **Design Elements:** Add shapes, lines, arrows, images, tables, and charts.
- **Object Management:** Move, resize, rotate, align, and organize slide elements.
- **Background Customization:** Apply colors, gradients, and design themes.
- **Templates and Themes:** Access templates for business, education, marketing, research, and project proposals.
- **Undo and Redo:** Reverse or restore editing operations.
- **Presentation Preview:** View slides in full-screen slideshow mode.
- **Presenter Notes:** Add notes to individual slides.
- **Asset Library:** Upload and manage local images.
- **Import and Export:** Save editable presentations as JSON and export slides as PNG images or PDF.
- **Project Management:** Rename, duplicate, search, and delete presentations.

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Node.js, Express
- **Storage:** Local JSON File Storage (`data/`) & Local Asset Uploads (`uploads/`)
- **Export:** PDFKit (PDF generation) & HTML5 Canvas / DOM-based PNG export

## Storage

SlideForge stores presentation metadata, slide content, themes, user preferences, and asset metadata in local JSON files (`data/`). Uploaded images and assets are stored in the local `uploads/` directory.

No database or external API keys are required to run locally.

## Installation

**Prerequisites:** Node.js (v18+ recommended)

```bash
git clone <repository-url>
cd slideforge
```

Install dependencies:

```bash
npm install --legacy-peer-deps
```

Run the development server:

```bash
npm run dev
```

Open `http://localhost:3000` (or set `PORT` in your environment, e.g. `PORT=3010`, if port `3000` is in use).

### Production Build

```bash
npm run build
npm start
```

## Project Structure

```text
slideforge/
├── server.ts
├── server/
│   ├── auth.ts
│   ├── pdfExporter.ts
│   ├── routes.ts
│   └── storage.ts
├── src/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   ├── assets/
│   ├── components/
│   ├── data/
│   ├── lib/
│   └── types/
├── data/
├── uploads/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

## Presentation Workflow

1. Create a presentation.
2. Select a template or blank canvas.
3. Add and customize slides.
4. Insert text, shapes, images, tables, and charts.
5. Preview the presentation.
6. Save the project locally.
7. Export the presentation as JSON, PNG, or PDF.

## Project Goal

To develop a browser-based creative editing environment that demonstrates visual interface development, interactive canvas editing, presentation management, and document export using React, TypeScript, and Express.
