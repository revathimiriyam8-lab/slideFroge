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

