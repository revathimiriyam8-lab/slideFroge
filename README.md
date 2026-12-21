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
