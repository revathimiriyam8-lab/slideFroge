import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Diamond,
  Download,
  Image as ImageIcon,
  Keyboard,
  LayoutGrid,
  Loader2,
  Minus,
  Play,
  Plus,
  Redo2,
  Save,
  Smile,
  Square,
  Star,
  Table2,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ICON_CATALOG, REUSABLE_BLOCKS, STUDIO_IMAGES } from '../data/templates.ts';
import { resolveTheme } from '../data/themes.ts';
import { api, ApiError, type EnrichedAsset } from '../lib/api.ts';
import {
  alignElements,
  cloneElement,
  createBlankSlide,
  createChartElement,
  createIconElement,
  createImageElement,
  createLineElement,
  createShapeElement,
  createTableElement,
  createTextElement,
  distributeElements,
  duplicateSlide,
  getSlideBackgroundCss,
  makeId,
  moveElementLayer,
  reorderArray,
  type AlignMode,
} from '../lib/slideOperations.ts';
import type {
  Presentation,
  ShapeKind,
  Slide,
  SlideBackground,
  SlideElement,
  ThemeDefinition,
  UserPreferences,
} from '../types/slideforge.ts';
import { EditorInspector } from './EditorInspector.tsx';
import { ElementVisual, LUCIDE_ICON_MAP } from './ElementVisual.tsx';
import { ExportModal } from './ExportModal.tsx';
import { PresentationPreview } from './PresentationPreview.tsx';
import { SlideRenderer } from './SlideRenderer.tsx';

interface SlideEditorProps {
  initialPresentation: Presentation;
  customThemes: ThemeDefinition[];
  preferences: UserPreferences;
  assets: EnrichedAsset[];
  onRefreshAssets: () => Promise<void>;
  onSaved: (deck: Presentation) => void;
  onThemesChanged: () => Promise<void>;
  onBack: () => void;
}

type DragState =
  | {
      kind: 'move';
      startX: number;
      startY: number;
      initialPositions: Record<string, { x: number; y: number }>;
    }
  | {
      kind: 'resize';
      elementId: string;
      handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';
      startX: number;
      startY: number;
      initialRect: { x: number; y: number; width: number; height: number };
    }
  | {
      kind: 'rotate';
      elementId: string;
      centerX: number;
      centerY: number;
    };

export const SlideEditor: React.FC<SlideEditorProps> = ({
  initialPresentation,
  customThemes,
  preferences,
  assets,
  onRefreshAssets,
  onSaved,
  onThemesChanged,
  onBack,
}) => {
  const [deck, setDeck] = useState<Presentation>(initialPresentation);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'design' | 'slide' | 'notes'>('design');
  const [zoom, setZoom] = useState<number>(preferences.defaultZoom || 0.72);
  const [historyPast, setHistoryPast] = useState<Slide[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<Slide[][]>([]);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'dirty' | 'saving' | 'error'>('saved');
  const [showExport, setShowExport] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showShapesMenu, setShowShapesMenu] = useState(false);
  const [showBlocksMenu, setShowBlocksMenu] = useState(false);
  const [showIconModal, setShowIconModal] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [assetPickerMode, setAssetPickerMode] = useState<'insert' | 'imageReplace' | 'slideBg' | null>(null);
  const [dragSlideIdx, setDragSlideIdx] = useState<number | null>(null);
  const [smartGuideX, setSmartGuideX] = useState<number | null>(null);
  const [smartGuideY, setSmartGuideY] = useState<number | null>(null);
  const [clipboard, setClipboard] = useState<SlideElement[]>([]);
  const [iconQuery, setIconQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const isDirtyRef = useRef(false);
  const deckRef = useRef(deck);
  deckRef.current = deck;

  const theme =
    deck.themeSnapshot || resolveTheme(deck.themeId, customThemes);
  const slides = deck.slides;
  const activeSlide = slides[activeSlideIndex] || slides[0];
  const selectedElements = activeSlide.elements.filter((el) => selectedIds.includes(el.id));

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  }, []);

  const fitCanvasToViewport = useCallback(() => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const availW = Math.max(300, rect.width - 72);
    const availH = Math.max(200, rect.height - 72);
    const sx = availW / deck.dimensions.width;
    const sy = availH / deck.dimensions.height;
    setZoom(Math.max(0.3, Math.min(1.2, Number(Math.min(sx, sy).toFixed(2)))));
  }, [deck.dimensions]);

  useEffect(() => {
    fitCanvasToViewport();
    const onResize = () => fitCanvasToViewport();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [fitCanvasToViewport]);

  const persistDeck = useCallback(async (targetDeck?: Presentation) => {
    const payload = targetDeck || deckRef.current;
    setSaveStatus('saving');
    try {
      const res = await api.presentations.update(payload.id, {
        title: payload.title,
        description: payload.description,
        category: payload.category,
        themeId: payload.themeId,
        themeSnapshot: payload.themeSnapshot,
        dimensions: payload.dimensions,
        slides: payload.slides,
      });
      isDirtyRef.current = false;
      setSaveStatus('saved');
      onSaved(res.presentation);
    } catch {
      setSaveStatus('error');
    }
  }, [onSaved]);

  const scheduleAutoSave = useCallback(() => {
    isDirtyRef.current = true;
    setSaveStatus('dirty');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    const delayMs = Math.max(1000, (preferences.autoSaveSeconds || 3) * 1000);
    saveTimerRef.current = window.setTimeout(() => {
      persistDeck();
    }, delayMs);
  }, [persistDeck, preferences.autoSaveSeconds]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const pushHistory = useCallback((currentSlides: Slide[]) => {
    setHistoryPast((prev) => [...prev.slice(-49), JSON.parse(JSON.stringify(currentSlides))]);
    setHistoryFuture([]);
  }, []);

  const updateSlides = useCallback(
    (updater: (prevSlides: Slide[]) => Slide[], commitHistory = true) => {
      setDeck((prev) => {
        if (commitHistory) pushHistory(prev.slides);
        return { ...prev, slides: updater(prev.slides) };
      });
      scheduleAutoSave();
    },
    [pushHistory, scheduleAutoSave]
  );

  const handleUndo = useCallback(() => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((p) => p.slice(0, -1));
    setHistoryFuture((f) => [JSON.parse(JSON.stringify(deckRef.current.slides)), ...f.slice(0, 49)]);
    setDeck((prev) => ({ ...prev, slides: previous }));
    setSelectedIds([]);
    setEditingTextId(null);
    scheduleAutoSave();
  }, [historyPast, scheduleAutoSave]);

  const handleRedo = useCallback(() => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((f) => f.slice(1));
    setHistoryPast((p) => [...p.slice(-49), JSON.parse(JSON.stringify(deckRef.current.slides))]);
    setDeck((prev) => ({ ...prev, slides: next }));
    setSelectedIds([]);
    setEditingTextId(null);
    scheduleAutoSave();
  }, [historyFuture, scheduleAutoSave]);

  const updateActiveSlide = useCallback(
    (patch: Partial<Slide>, commitHistory = true) => {
      updateSlides(
        (prevSlides) =>
          prevSlides.map((s, idx) => (idx === activeSlideIndex ? { ...s, ...patch } : s)),
        commitHistory
      );
    },
    [activeSlideIndex, updateSlides]
  );

  const updateElement = useCallback(
    (id: string, patch: Partial<SlideElement>, commitHistory = true) => {
      updateSlides(
        (prevSlides) =>
          prevSlides.map((s, idx) =>
            idx === activeSlideIndex
              ? {
                  ...s,
                  elements: s.elements.map((el) =>
                    el.id === id ? ({ ...el, ...patch } as SlideElement) : el
                  ),
                }
              : s
          ),
        commitHistory
      );
    },
    [activeSlideIndex, updateSlides]
  );

  const insertElements = (newEls: SlideElement[]) => {
    updateActiveSlide(
      { elements: [...activeSlide.elements, ...newEls] },
      true
    );
    setSelectedIds(newEls.map((e) => e.id));
    setInspectorTab('design');
  };

  const handleAddSlide = () => {
