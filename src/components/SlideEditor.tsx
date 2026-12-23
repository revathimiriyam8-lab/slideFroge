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
    const newSlide = createBlankSlide(theme, `Slide ${slides.length + 1}`);
    updateSlides((prev) => {
      const next = [...prev];
      next.splice(activeSlideIndex + 1, 0, newSlide);
      return next;
    }, true);
    setActiveSlideIndex(activeSlideIndex + 1);
    setSelectedIds([]);
  };

  const handleDuplicateSlide = (idx: number) => {
    const copy = duplicateSlide(slides[idx]);
    updateSlides((prev) => {
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      return next;
    }, true);
    setActiveSlideIndex(idx + 1);
    setSelectedIds([]);
  };

  const handleDeleteSlide = (idx: number) => {
    if (slides.length <= 1) {
      showToast('A presentation needs at least one slide.');
      return;
    }
    updateSlides((prev) => prev.filter((_, i) => i !== idx), true);
    setActiveSlideIndex((prev) => Math.max(0, Math.min(prev, slides.length - 2)));
    setSelectedIds([]);
  };

  const handleMoveSlide = (from: number, to: number) => {
    if (from === to || to < 0 || to >= slides.length) return;
    updateSlides((prev) => reorderArray(prev, from, to), true);
    setActiveSlideIndex(to);
  };

  const handleDeleteSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    updateActiveSlide(
      { elements: activeSlide.elements.filter((e) => !selectedIds.includes(e.id)) },
      true
    );
    setSelectedIds([]);
    setEditingTextId(null);
  }, [activeSlide.elements, selectedIds, updateActiveSlide]);

  const handleDuplicateSelected = useCallback(() => {
    if (selectedIds.length === 0) return;
    const copies = activeSlide.elements
      .filter((e) => selectedIds.includes(e.id))
      .map((e) => cloneElement(e, 24));
    updateActiveSlide(
      { elements: [...activeSlide.elements, ...copies] },
      true
    );
    setSelectedIds(copies.map((c) => c.id));
  }, [activeSlide.elements, selectedIds, updateActiveSlide]);

  const handleLayerAction = (action: 'front' | 'forward' | 'backward' | 'back') => {
    if (selectedIds.length !== 1) return;
    updateActiveSlide(
      { elements: moveElementLayer(activeSlide.elements, selectedIds[0], action) },
      true
    );
  };

  const handleAlign = (mode: AlignMode) => {
    updateActiveSlide(
      {
        elements: alignElements(
          activeSlide.elements,
          selectedIds,
          mode,
          deck.dimensions.width,
          deck.dimensions.height
        ),
      },
      true
    );
  };

  const handleDistribute = (axis: 'horizontal' | 'vertical') => {
    updateActiveSlide(
      { elements: distributeElements(activeSlide.elements, selectedIds, axis) },
      true
    );
  };

  const handleApplyBgToAll = (bg: SlideBackground) => {
    updateSlides(
      (prev) => prev.map((s) => ({ ...s, background: { ...bg } })),
      true
    );
    showToast('Background applied to all slides.');
  };

  const handleSaveAsCustomTheme = async () => {
    try {
      const bgHex =
        activeSlide.background.type === 'gradient'
          ? activeSlide.background.gradientStart || '#faf9f7'
          : activeSlide.background.color || '#faf9f7';
      await api.themes.create({
        name: `${deck.title.slice(0, 24)} Theme`,
        description: `Saved from ${deck.title}`,
        palette: {
          ...theme.palette,
          background: bgHex,
        },
        fonts: theme.fonts,
        slideBg: { ...activeSlide.background },
      });
      await onThemesChanged();
      showToast('Custom theme saved to your account.');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to save theme.');
    }
  };

  const handleUploadImageInline = async (file: File | undefined) => {
    if (!file) return;
    try {
      const res = await api.assets.upload(file);
      await onRefreshAssets();
      if (assetPickerMode === 'imageReplace' && selectedIds.length === 1) {
        updateElement(selectedIds[0], { src: res.asset.url, assetId: res.asset.id, alt: res.asset.originalName }, true);
      } else if (assetPickerMode === 'slideBg') {
        updateActiveSlide({ background: { ...activeSlide.background, type: 'image', imageUrl: res.asset.url, imageOpacity: 0.85 } }, true);
      } else {
        insertElements([createImageElement(res.asset.url, res.asset.originalName, res.asset.id)]);
      }
      setAssetPickerMode(null);
      showToast('Image uploaded and added.');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Image upload failed.');
    } finally {
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  // Drag / Resize / Rotate Mouse Tracking
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      if (drag.kind === 'move') {
        const dx = (e.clientX - drag.startX) / zoom;
        const dy = (e.clientY - drag.startY) / zoom;
        const snap = preferences.snapToGrid ? preferences.gridSize || 10 : 1;
        let nextGuideX: number | null = null;
        let nextGuideY: number | null = null;

        setDeck((prev) => ({
          ...prev,
          slides: prev.slides.map((s, si) => {
            if (si !== activeSlideIndex) return s;
            return {
              ...s,
              elements: s.elements.map((el) => {
                const init = drag.initialPositions[el.id];
                if (!init) return el;
                let nx = Math.round((init.x + dx) / snap) * snap;
                let ny = Math.round((init.y + dy) / snap) * snap;
                if (preferences.showSmartGuides && Object.keys(drag.initialPositions).length === 1) {
                  const centerCanvasX = prev.dimensions.width / 2;
                  const centerCanvasY = prev.dimensions.height / 2;
                  const elCenterX = nx + el.width / 2;
                  const elCenterY = ny + el.height / 2;
                  if (Math.abs(elCenterX - centerCanvasX) < 8) {
                    nx = centerCanvasX - el.width / 2;
                    nextGuideX = centerCanvasX;
                  }
                  if (Math.abs(elCenterY - centerCanvasY) < 8) {
                    ny = centerCanvasY - el.height / 2;
                    nextGuideY = centerCanvasY;
                  }
                }
                return { ...el, x: nx, y: ny };
              }),
            };
          }),
        }));
        setSmartGuideX(nextGuideX);
        setSmartGuideY(nextGuideY);
      } else if (drag.kind === 'resize') {
        const dx = (e.clientX - drag.startX) / zoom;
        const dy = (e.clientY - drag.startY) / zoom;
        const { x, y, width, height } = drag.initialRect;
        let nx = x;
        let ny = y;
        let nw = width;
        let nh = height;
        const h = drag.handle;
        if (h.includes('e')) nw = Math.max(24, width + dx);
        if (h.includes('s')) nh = Math.max(16, height + dy);
        if (h.includes('w')) {
          const nextW = Math.max(24, width - dx);
          nx = x + (width - nextW);
          nw = nextW;
        }
        if (h.includes('n')) {
          const nextH = Math.max(16, height - dy);
          ny = y + (height - nextH);
          nh = nextH;
        }
        setDeck((prev) => ({
          ...prev,
          slides: prev.slides.map((s, si) =>
            si === activeSlideIndex
              ? {
                  ...s,
                  elements: s.elements.map((el) =>
                    el.id === drag.elementId
                      ? { ...el, x: Math.round(nx), y: Math.round(ny), width: Math.round(nw), height: Math.round(nh) }
                      : el
                  ),
                }
              : s
          ),
        }));
      } else if (drag.kind === 'rotate') {
        const angle = (Math.atan2(e.clientY - drag.centerY, e.clientX - drag.centerX) * 180) / Math.PI + 90;
        const snapped = e.shiftKey ? Math.round(angle / 15) * 15 : Math.round(angle);
        setDeck((prev) => ({
          ...prev,
          slides: prev.slides.map((s, si) =>
            si === activeSlideIndex
              ? {
                  ...s,
                  elements: s.elements.map((el) =>
                    el.id === drag.elementId ? { ...el, rotation: snapped } : el
                  ),
                }
              : s
          ),
        }));
      }
    };

    const onUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setSmartGuideX(null);
        setSmartGuideY(null);
        scheduleAutoSave();
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [activeSlideIndex, preferences.gridSize, preferences.showSmartGuides, preferences.snapToGrid, scheduleAutoSave, zoom]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showPreview || showExport || showIconModal || assetPickerMode) return;
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persistDeck();
        showToast('Presentation saved.');
        return;
      }

      if (isInput || editingTextId) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        handleDuplicateSelected();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'c') {
        const picked = activeSlide.elements.filter((el) => selectedIds.includes(el.id));
        if (picked.length > 0) setClipboard(JSON.parse(JSON.stringify(picked)));
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'v') {
        if (clipboard.length > 0) {
          e.preventDefault();
          const pasted = clipboard.map((el) => cloneElement(el, 24));
          updateActiveSlide({ elements: [...activeSlide.elements, ...pasted] }, true);
          setSelectedIds(pasted.map((p) => p.id));
        }
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedIds.length > 0) {
          e.preventDefault();
          handleDeleteSelected();
        }
      } else if (e.key === 'Escape') {
        setSelectedIds([]);
        setShowShapesMenu(false);
        setShowBlocksMenu(false);
      } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) && selectedIds.length > 0) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 2;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        updateActiveSlide(
          {
            elements: activeSlide.elements.map((el) =>
              selectedIds.includes(el.id) && !el.locked ? { ...el, x: el.x + dx, y: el.y + dy } : el
            ),
          },
          false
        );
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSlide.elements,
    assetPickerMode,
    clipboard,
    editingTextId,
    handleDeleteSelected,
    handleDuplicateSelected,
    handleRedo,
    handleUndo,
    persistDeck,
    selectedIds,
    showExport,
    showIconModal,
    showPreview,
    showToast,
    updateActiveSlide,
  ]);

  const startMoveElement = (e: React.MouseEvent, el: SlideElement) => {
    e.stopPropagation();
    if (el.locked) {
      setSelectedIds([el.id]);
      return;
    }
    let nextSelection: string[];
    if (e.shiftKey) {
      nextSelection = selectedIds.includes(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
    } else {
      nextSelection = selectedIds.includes(el.id) ? selectedIds : [el.id];
    }
    setSelectedIds(nextSelection);
    setInspectorTab('design');
    setShowShapesMenu(false);
    setShowBlocksMenu(false);

    const initialPositions: Record<string, { x: number; y: number }> = {};
    for (const item of activeSlide.elements) {
      if (nextSelection.includes(item.id) && !item.locked) {
        initialPositions[item.id] = { x: item.x, y: item.y };
      }
    }
    pushHistory(deck.slides);
    dragRef.current = {
      kind: 'move',
      startX: e.clientX,
      startY: e.clientY,
      initialPositions,
    };
  };

  const startResize = (
    e: React.MouseEvent,
    el: SlideElement,
    handle: 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'
  ) => {
    e.stopPropagation();
    pushHistory(deck.slides);
    dragRef.current = {
      kind: 'resize',
      elementId: el.id,
      handle,
      startX: e.clientX,
      startY: e.clientY,
      initialRect: { x: el.x, y: el.y, width: el.width, height: el.height },
    };
  };

  const startRotate = (e: React.MouseEvent, el: SlideElement) => {
    e.stopPropagation();
    if (!canvasRef.current) return;
    const canvasRect = canvasRef.current.getBoundingClientRect();
    pushHistory(deck.slides);
    dragRef.current = {
      kind: 'rotate',
      elementId: el.id,
      centerX: canvasRect.left + (el.x + el.width / 2) * zoom,
      centerY: canvasRect.top + (el.y + el.height / 2) * zoom,
    };
  };

  const filteredIcons = ICON_CATALOG.filter((n) =>
    n.toLowerCase().includes(iconQuery.trim().toLowerCase())
  );

  const handleBackClick = async () => {
    if (isDirtyRef.current) {
      await persistDeck();
    }
    onBack();
  };

  const shapes: { shape: ShapeKind; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { shape: 'rectangle', label: 'Rectangle', Icon: Square },
    { shape: 'roundedRect', label: 'Rounded Card', Icon: LayoutGrid },
    { shape: 'circle', label: 'Circle', Icon: Circle },
    { shape: 'triangle', label: 'Triangle', Icon: Triangle },
    { shape: 'diamond', label: 'Diamond', Icon: Diamond },
    { shape: 'star', label: 'Star', Icon: Star },
    { shape: 'callout', label: 'Callout', Icon: Type },
  ];

  return (
    <div className="h-screen w-screen flex flex-col bg-[#faf9f7] text-[#1c1921] overflow-hidden">
      {/* Top Studio Toolbar */}
      <header className="h-14 shrink-0 bg-white border-b border-[#e4dee9] px-3 flex items-center justify-between gap-3 z-20">
        {/* Left: Back + Title + Undo/Redo */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={handleBackClick}
            title="Back to dashboard"
            className="p-2 rounded-lg text-[#4a4354] hover:bg-[#f4f1f8] hover:text-[#1c1921] shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={deck.title}
            onChange={(e) => {
              setDeck((prev) => ({ ...prev, title: e.target.value }));
              scheduleAutoSave();
            }}
            aria-label="Presentation title"
            className="font-display text-sm font-bold text-[#1c1921] bg-transparent hover:bg-[#f4f1f8] focus:bg-[#faf9f7] px-2 py-1 rounded-md border border-transparent focus:border-[#6d28d9] focus:outline-none w-44 sm:w-56 truncate"
          />
          <div className="hidden lg:flex items-center gap-0.5 pl-2 border-l border-[#e4dee9]">
            <button
              type="button"
              disabled={historyPast.length === 0}
              onClick={handleUndo}
              title="Undo (Ctrl+Z)"
              className="p-1.5 rounded-md hover:bg-[#f4f1f8] disabled:opacity-30 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={historyFuture.length === 0}
              onClick={handleRedo}
              title="Redo (Ctrl+Shift+Z)"
              className="p-1.5 rounded-md hover:bg-[#f4f1f8] disabled:opacity-30 cursor-pointer"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
          <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-[#6f667d] pl-2 whitespace-nowrap">
            {saveStatus === 'saving' && <Loader2 className="w-3 h-3 animate-spin" />}
            {saveStatus === 'saved' && <Check className="w-3 h-3 text-[#6d28d9]" />}
            {saveStatus === 'saving'
              ? 'Saving...'
              : saveStatus === 'dirty'
                ? 'Unsaved changes'
                : saveStatus === 'error'
                  ? 'Save error'
                  : 'Saved'}
          </span>
        </div>

        {/* Center: Insert Tools */}
        <div className="flex items-center gap-1 overflow-x-auto py-1">
          <button
            type="button"
            onClick={() => insertElements([createTextElement(theme, 'body')])}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Type className="w-3.5 h-3.5" /> Text
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowShapesMenu((v) => !v);
                setShowBlocksMenu(false);
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" /> Shape
            </button>
            {showShapesMenu && (
              <div className="absolute left-0 top-full mt-1.5 w-44 bg-white border border-[#e4dee9] rounded-xl shadow-lg p-1.5 z-40">
                {shapes.map(({ shape, label, Icon }) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => {
                      insertElements([createShapeElement(shape, theme)]);
                      setShowShapesMenu(false);
                    }}
                    className="w-full px-2.5 py-2 text-xs font-medium text-left rounded-lg hover:bg-[#f4f1f8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#6d28d9]" />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => insertElements([createLineElement(theme, false)])}
            title="Insert line"
            className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" /> Line
          </button>
          <button
            type="button"
            onClick={() => insertElements([createLineElement(theme, true)])}
            title="Insert arrow"
            className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" /> Arrow
          </button>
          <button
            type="button"
            onClick={() => setShowIconModal(true)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Smile className="w-3.5 h-3.5" /> Icon
          </button>
          <button
            type="button"
            onClick={() => setAssetPickerMode('insert')}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" /> Image
          </button>
          <button
            type="button"
            onClick={() => insertElements([createChartElement(theme)])}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" /> Chart
          </button>
          <button
            type="button"
            onClick={() => insertElements([createTableElement(theme)])}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Table2 className="w-3.5 h-3.5" /> Table
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowBlocksMenu((v) => !v);
                setShowShapesMenu(false);
              }}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md hover:bg-[#f4f1f8] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Blocks
            </button>
            {showBlocksMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-60 bg-white border border-[#e4dee9] rounded-xl shadow-lg p-1.5 z-40">
                {REUSABLE_BLOCKS.map((blk) => (
                  <button
                    key={blk.id}
                    type="button"
                    onClick={() => {
                      const els = blk.createElements(theme, 160, 180, () => makeId('el'));
                      insertElements(els);
                      setShowBlocksMenu(false);
                    }}
                    className="w-full p-2.5 text-left rounded-lg hover:bg-[#f4f1f8] cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[#1c1921]">{blk.name}</div>
                    <div className="text-[11px] text-[#6f667d]">{blk.description}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Save, Shortcuts, Export, Present */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowShortcuts(true)}
            title="Keyboard shortcuts"
            className="hidden md:inline-flex p-2 rounded-lg text-[#4a4354] hover:bg-[#f4f1f8] cursor-pointer"
          >
            <Keyboard className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              persistDeck();
              showToast('Presentation saved.');
            }}
            title="Save now (Ctrl+S)"
            className="p-2 rounded-lg text-[#4a4354] hover:bg-[#f4f1f8] cursor-pointer"
          >
            <Save className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="px-3 py-1.5 text-xs font-semibold text-[#1c1921] bg-[#f4f1f8] hover:bg-[#eae4f4] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Present
          </button>
        </div>
      </header>

      {/* 3-Part Editor Body */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* LEFT: Slide Thumbnails Rail */}
        <aside className="w-[216px] shrink-0 bg-white border-r border-[#e4dee9] flex flex-col min-h-0">
          <div className="p-3 border-b border-[#e4dee9] flex items-center justify-between shrink-0">
            <span className="text-xs font-semibold text-[#4a4354] tabular-nums">
              Slides ({slides.length})
            </span>
            <button
              type="button"
              onClick={handleAddSlide}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-[#4c1d95] bg-[#ede9fe] hover:bg-[#ddd6fe] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {slides.map((s, idx) => (
              <div
                key={s.id}
                draggable
                onDragStart={() => setDragSlideIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (dragSlideIdx !== null && dragSlideIdx !== idx) {
                    handleMoveSlide(dragSlideIdx, idx);
                  }
                  setDragSlideIdx(null);
                }}
                onClick={() => {
                  setActiveSlideIndex(idx);
                  setSelectedIds([]);
                  setEditingTextId(null);
                }}
                className={`group rounded-lg p-1.5 border cursor-pointer transition-colors ${
                  idx === activeSlideIndex
                    ? 'border-[#6d28d9] bg-[#f4f1f8]'
                    : 'border-[#e4dee9] bg-white hover:border-[#b5a6c7]'
                }`}
              >
                <div className="rounded overflow-hidden border border-[#e4dee9]/80 bg-white pointer-events-none flex justify-center">
                  <SlideRenderer
                    slide={s}
                    dimensions={deck.dimensions}
                    scale={174 / deck.dimensions.width}
                  />
                </div>
                <div className="mt-1.5 px-0.5 flex items-center justify-between gap-1">
                  <span className="text-[11px] font-medium text-[#4a4354] truncate tabular-nums">
                    {idx + 1}. {s.title}
                  </span>
                  <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveSlide(idx, idx - 1);
                      }}
                      title="Move up"
                      className="p-0.5 rounded hover:bg-[#e4dee9] disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === slides.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMoveSlide(idx, idx + 1);
                      }}
                      title="Move down"
                      className="p-0.5 rounded hover:bg-[#e4dee9] disabled:opacity-30 cursor-pointer"
                    >
                      <ChevronDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicateSlide(idx);
                      }}
                      title="Duplicate slide"
                      className="p-0.5 rounded hover:bg-[#e4dee9] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteSlide(idx);
                      }}
                      title="Delete slide"
                      className="p-0.5 rounded hover:bg-[#fef2f2] text-[#991b1b] cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* CENTER: Interactive Editing Canvas */}
        <main className="flex-1 flex flex-col min-w-0 min-h-0">
          <div
            ref={stageRef}
            onMouseDown={() => {
              setSelectedIds([]);
              setEditingTextId(null);
              setShowShapesMenu(false);
              setShowBlocksMenu(false);
            }}
            className="flex-1 sf-editor-stage overflow-auto flex items-center justify-center p-8 relative"
          >
            <div
              className="relative shrink-0 shadow-[0_14px_40px_rgba(28,25,33,0.14)]"
              style={{
                width: deck.dimensions.width * zoom,
                height: deck.dimensions.height * zoom,
              }}
            >
              <div
                ref={canvasRef}
                className="relative origin-top-left overflow-hidden"
                style={{
                  width: deck.dimensions.width,
                  height: deck.dimensions.height,
                  transform: `scale(${zoom})`,
                  ...getSlideBackgroundCss(activeSlide.background),
                }}
              >
                {activeSlide.background.type === 'image' && activeSlide.background.imageUrl && (
                  <img
                    src={activeSlide.background.imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    style={{ opacity: activeSlide.background.imageOpacity ?? 1 }}
                  />
                )}

                {/* Smart center alignment guides */}
                {smartGuideX !== null && (
                  <div
                    className="absolute top-0 bottom-0 w-px bg-[#6d28d9] pointer-events-none z-30"
                    style={{ left: smartGuideX }}
                  />
                )}
                {smartGuideY !== null && (
                  <div
                    className="absolute left-0 right-0 h-px bg-[#6d28d9] pointer-events-none z-30"
                    style={{ top: smartGuideY }}
                  />
                )}

                {/* Slide Elements */}
                {activeSlide.elements.map((el) => {
                  const isSelected = selectedIds.includes(el.id);
                  const isEditingThis = editingTextId === el.id;

                  return (
                    <div
                      key={el.id}
                      onMouseDown={(e) => startMoveElement(e, el)}
                      onDoubleClick={(e) => {
                        e.stopPropagation();
                        if (el.type === 'text' && !el.locked) {
                          setEditingTextId(el.id);
                          setSelectedIds([el.id]);
                        }
                      }}
                      style={{
                        position: 'absolute',
                        left: el.x,
                        top: el.y,
                        width: el.width,
                        height: el.height,
                        opacity: el.opacity ?? 1,
                        transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
                        transformOrigin: 'center center',
                        cursor: el.locked ? 'default' : isEditingThis ? 'text' : 'move',
                      }}
                      className={isSelected ? 'z-20' : ''}
                    >
                      <ElementVisual
                        element={el}
                        editing={isEditingThis}
                        onTextChange={(nextContent) => updateElement(el.id, { content: nextContent }, false)}
                        onTextBlur={() => {
                          setEditingTextId(null);
                          scheduleAutoSave();
                        }}
                      />

                      {/* Selection Outline + Resize & Rotate Handles */}
                      {isSelected && (
                        <div
                          className="absolute -inset-px pointer-events-none border-2"
                          style={{ borderColor: el.locked ? '#9c93aa' : '#6d28d9' }}
                        >
                          {selectedIds.length === 1 && !el.locked && !isEditingThis && (
                            <>
                              {/* Rotation Handle */}
                              <div
                                onMouseDown={(e) => startRotate(e, el)}
                                title="Drag to rotate (Shift snaps 15°)"
                                className="absolute -top-8 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-white border-2 border-[#6d28d9] cursor-grab pointer-events-auto"
                              />
                              <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0.5 h-4 bg-[#6d28d9]" />

                              {(
                                [
                                  ['nw', '-top-1.5 -left-1.5 cursor-nwse-resize'],
                                  ['n', '-top-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize'],
                                  ['ne', '-top-1.5 -right-1.5 cursor-nesw-resize'],
                                  ['e', 'top-1/2 -translate-y-1/2 -right-1.5 cursor-ew-resize'],
                                  ['se', '-bottom-1.5 -right-1.5 cursor-nwse-resize'],
                                  ['s', '-bottom-1.5 left-1/2 -translate-x-1/2 cursor-ns-resize'],
                                  ['sw', '-bottom-1.5 -left-1.5 cursor-nesw-resize'],
                                  ['w', 'top-1/2 -translate-y-1/2 -left-1.5 cursor-ew-resize'],
                                ] as const
                              ).map(([handle, posClass]) => (
                                <div
                                  key={handle}
                                  onMouseDown={(e) => startResize(e, el, handle)}
                                  className={`absolute w-3 h-3 bg-white border-2 border-[#6d28d9] rounded-sm pointer-events-auto ${posClass}`}
                                />
                              ))}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Stage Bar: Dimensions + Notes shortcut + Zoom */}
          <div className="h-10 shrink-0 bg-white border-t border-[#e4dee9] px-4 flex items-center justify-between gap-4 text-xs text-[#6f667d]">
            <div className="flex items-center gap-3 tabular-nums">
              <span>
                Slide {activeSlideIndex + 1} / {slides.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">
                {deck.dimensions.width} × {deck.dimensions.height} px
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.25, Number((z - 0.1).toFixed(2))))}
                aria-label="Zoom out"
                className="p-1 rounded hover:bg-[#f4f1f8] cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono tabular-nums w-11 text-center text-[#1c1921]">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.1).toFixed(2))))}
                aria-label="Zoom in"
                className="p-1 rounded hover:bg-[#f4f1f8] cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fitCanvasToViewport}
                className="ml-1 px-2 py-0.5 rounded border border-[#e4dee9] hover:bg-[#f4f1f8] text-[#1c1921] cursor-pointer"
              >
                Fit
              </button>
            </div>
          </div>
        </main>

        {/* RIGHT: Properties Inspector */}
        <EditorInspector
          activeTab={inspectorTab}
          onTabChange={setInspectorTab}
          slide={activeSlide}
          selectedElements={selectedElements}
          onUpdateElement={updateElement}
          onUpdateSlide={updateActiveSlide}
          onApplyBgToAll={handleApplyBgToAll}
          onLayerAction={handleLayerAction}
          onAlign={handleAlign}
          onDistribute={handleDistribute}
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={handleDeleteSelected}
          onOpenAssetPicker={(target) => setAssetPickerMode(target)}
          onSaveAsCustomTheme={handleSaveAsCustomTheme}
        />
      </div>

      {/* Icon Picker Modal */}
      {showIconModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1921]/50 p-4"
          onClick={() => setShowIconModal(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#e4dee9] rounded-xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold">Insert vector icon</h3>
              <button
                type="button"
                onClick={() => setShowIconModal(false)}
                className="p-1.5 rounded hover:bg-[#f4f1f8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={iconQuery}
              onChange={(e) => setIconQuery(e.target.value)}
              placeholder="Search icons..."
              className="w-full px-3 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg mb-4"
            />
            <div className="grid grid-cols-6 gap-2 max-h-64 overflow-y-auto">
              {filteredIcons.map((iconName) => {
                const IconComp = LUCIDE_ICON_MAP[iconName];
                if (!IconComp) return null;
                return (
                  <button
                    key={iconName}
                    type="button"
                    title={iconName}
                    onClick={() => {
                      insertElements([createIconElement(iconName, theme)]);
                      setShowIconModal(false);
                    }}
                    className="p-3 rounded-lg border border-[#e4dee9] hover:border-[#6d28d9] hover:bg-[#ede9fe]/40 flex items-center justify-center cursor-pointer"
                  >
                    <IconComp className="w-5 h-5 text-[#1c1921]" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Asset Picker Modal */}
      {assetPickerMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1921]/50 p-4"
          onClick={() => setAssetPickerMode(null)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-[#e4dee9] rounded-xl p-6 shadow-xl max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold">
                {assetPickerMode === 'slideBg'
                  ? 'Select slide background image'
                  : assetPickerMode === 'imageReplace'
                    ? 'Replace image'
                    : 'Insert image'}
              </h3>
              <button
                type="button"
                onClick={() => setAssetPickerMode(null)}
                className="p-1.5 rounded hover:bg-[#f4f1f8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => uploadInputRef.current?.click()}
              className="w-full mb-5 py-3 px-4 border-2 border-dashed border-[#d1c7dd] hover:border-[#6d28d9] bg-[#faf9f7] rounded-xl text-sm font-semibold text-[#1c1921] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4 text-[#6d28d9]" />
              Upload new local image (PNG, JPG, WEBP, GIF · max 5 MB)
            </button>
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="hidden"
              onChange={(e) => handleUploadImageInline(e.target.files?.[0])}
            />

            {assets.length > 0 && (
              <>
                <div className="text-xs font-semibold text-[#6f667d] uppercase tracking-wider mb-2">
                  Your uploaded assets
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-6">
                  {assets.map((asset) => (
                    <button
                      key={asset.id}
                      type="button"
                      onClick={() => {
                        if (assetPickerMode === 'imageReplace' && selectedIds.length === 1) {
                          updateElement(selectedIds[0], { src: asset.url, assetId: asset.id, alt: asset.originalName }, true);
                        } else if (assetPickerMode === 'slideBg') {
                          updateActiveSlide({ background: { ...activeSlide.background, type: 'image', imageUrl: asset.url, imageOpacity: 0.85 } }, true);
                        } else {
                          insertElements([createImageElement(asset.url, asset.originalName, asset.id)]);
                        }
                        setAssetPickerMode(null);
                      }}
                      className="rounded-lg overflow-hidden border border-[#e4dee9] hover:border-[#6d28d9] aspect-[4/3] cursor-pointer"
                    >
                      <img src={asset.url} alt={asset.originalName} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </>
            )}

            <div className="text-xs font-semibold text-[#6f667d] uppercase tracking-wider mb-2">
              Bundled studio backgrounds
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {Object.entries(STUDIO_IMAGES).map(([key, url]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    if (assetPickerMode === 'imageReplace' && selectedIds.length === 1) {
                      updateElement(selectedIds[0], { src: url, alt: key }, true);
                    } else if (assetPickerMode === 'slideBg') {
                      updateActiveSlide({ background: { ...activeSlide.background, type: 'image', imageUrl: url, imageOpacity: 0.7 } }, true);
                    } else {
                      insertElements([createImageElement(url, `Studio ${key}`)]);
                    }
                    setAssetPickerMode(null);
                  }}
                  className="rounded-lg overflow-hidden border border-[#e4dee9] hover:border-[#6d28d9] aspect-[16/10] cursor-pointer"
                >
                  <img src={url} alt={key} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Shortcuts Modal */}
      {showShortcuts && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1921]/50 p-4"
          onClick={() => setShowShortcuts(false)}
        >
          <div
            className="w-full max-w-md bg-white border border-[#e4dee9] rounded-xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold">Keyboard shortcuts</h3>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="p-1.5 rounded hover:bg-[#f4f1f8] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-sm">
              {[
                ['Undo / Redo', 'Ctrl + Z / Ctrl + Shift + Z'],
                ['Save deck', 'Ctrl + S'],
                ['Duplicate object', 'Ctrl + D'],
                ['Copy / Paste', 'Ctrl + C / Ctrl + V'],
                ['Delete selected', 'Delete / Backspace'],
                ['Nudge position', 'Arrow keys (Shift for 10px)'],
                ['Edit text inline', 'Double-click text box'],
                ['Multi-select', 'Shift + Click elements'],
              ].map(([label, keys]) => (
                <div key={label} className="flex items-center justify-between py-1 border-b border-[#f0ebf5]">
                  <span className="text-[#4a4354]">{label}</span>
                  <kbd className="font-mono text-[11px] bg-[#f4f1f8] px-2 py-0.5 rounded text-[#1c1921]">
                    {keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {showExport && (
        <ExportModal
          presentation={deck}
          activeSlideIndex={activeSlideIndex}
          onClose={() => setShowExport(false)}
        />
      )}

      {showPreview && (
        <PresentationPreview
          presentation={deck}
          initialSlideIndex={activeSlideIndex}
          onExit={() => setShowPreview(false)}
        />
      )}

      {toast && (
        <div className="fixed bottom-14 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-lg bg-[#1c1921] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
};
