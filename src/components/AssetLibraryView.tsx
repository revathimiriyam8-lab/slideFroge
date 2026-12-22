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
          dragOver
            ? 'border-[#6d28d9] bg-[#ede9fe]/50'
            : 'border-[#d1c7dd] bg-white hover:bg-[#faf9f7]'
        }`}
      >
        <ImageIcon className="w-6 h-6 mx-auto text-[#6d28d9] mb-2" />
        <div className="text-sm font-semibold text-[#1c1921]">
          Drop images here or click to browse
        </div>
        <div className="text-xs text-[#6f667d] mt-1">
          Files are validated for image type and magic bytes before saving to your private uploads folder.
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 text-sm font-medium text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg">
          {error}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-[#6f667d] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search uploaded images..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#e4dee9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#eae4f4] rounded-lg self-start">
          {(['all', 'used', 'unused'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize cursor-pointer transition-colors ${
                filter === tab
                  ? 'bg-white text-[#1c1921] shadow-sm'
                  : 'text-[#6f667d] hover:text-[#1c1921]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-[#e4dee9] rounded-xl py-14 px-6 text-center">
          <ImageIcon className="w-8 h-8 mx-auto text-[#b5a6c7] mb-3" />
          <h3 className="text-sm font-semibold text-[#1c1921]">
            {assets.length === 0 ? 'No images uploaded yet' : 'No matching assets found'}
          </h3>
          <p className="mt-1 text-xs text-[#6f667d]">
            {assets.length === 0
              ? 'Upload photography, logos, or diagrams to reuse them across any presentation.'
              : 'Try adjusting your search or filter.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filtered.map((asset) => (
            <div
              key={asset.id}
              className="bg-white border border-[#e4dee9] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#f4f1f8] overflow-hidden border-b border-[#e4dee9]">
                <img
                  src={asset.url}
                  alt={asset.originalName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#1c1921] truncate" title={asset.originalName}>
                    {asset.originalName}
                  </div>
                  <div className="mt-0.5 text-xs text-[#6f667d] tabular-nums">
                    {formatBytes(asset.size)} · {asset.usageCount === 0 ? 'Unused' : `Used in ${asset.usageCount} place${asset.usageCount === 1 ? '' : 's'}`}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#f0ebf5]">
                  <span className="text-[11px] text-[#6f667d]">
                    {new Date(asset.createdAt).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === asset.id || asset.usageCount > 0}
                    onClick={() => handleDelete(asset)}
                    title={asset.usageCount > 0 ? 'Remove from slides before deleting' : 'Delete unused image'}
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#991b1b] hover:bg-[#fef2f2] rounded-md disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
