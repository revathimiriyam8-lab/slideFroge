import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Search, Trash2, Upload } from 'lucide-react';
import { api, ApiError, type EnrichedAsset } from '../lib/api.ts';

interface AssetLibraryViewProps {
  assets: EnrichedAsset[];
  onRefresh: () => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const AssetLibraryView: React.FC<AssetLibraryViewProps> = ({ assets, onRefresh }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'used' | 'unused'>('all');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);
    setUploading(true);
    try {
      for (let i = 0; i < fileList.length; i++) {
        await api.assets.upload(fileList[i]);
      }
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleDelete = async (asset: EnrichedAsset) => {
    setError(null);
    setDeletingId(asset.id);
    try {
      await api.assets.delete(asset.id);
      await onRefresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete asset.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = assets.filter((a) => {
    const matchesQuery = a.originalName.toLowerCase().includes(query.trim().toLowerCase());
    if (!matchesQuery) return false;
    if (filter === 'used') return a.usageCount > 0;
    if (filter === 'unused') return a.usageCount === 0;
    return true;
  });

  const totalSize = assets.reduce((sum, a) => sum + a.size, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1c1921]">
            Asset library
          </h1>
          <p className="mt-1 text-sm text-[#6f667d] tabular-nums">
            {assets.length} uploaded image{assets.length === 1 ? '' : 's'} · {formatBytes(totalSize)} stored locally (PNG, JPG, WEBP, GIF up to 5 MB each)
          </p>
        </div>

        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
          Upload image
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => fileRef.current?.click()}
        className={`border-2 border-dashed rounded-xl py-8 px-6 text-center cursor-pointer transition-colors ${
