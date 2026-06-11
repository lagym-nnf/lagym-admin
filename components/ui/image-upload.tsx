"use client";

import { useState, useRef, useCallback } from "react";
import Image from "next/image";
import { Upload, X, Loader2, ImageIcon } from "lucide-react";
import { uploadImage, deleteImage, validateFile, type StorageBucket } from "@/lib/supabase/storage";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  bucket: StorageBucket;
  value?: string;
  onChange: (url: string | null) => void;
  onUploading?: (uploading: boolean) => void;
  maxSizeMB?: number;
  aspectRatio?: string;
  className?: string;
  disabled?: boolean;
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_VIDEO_TYPES = ["video/mp4"];

export function ImageUpload({
  bucket,
  value,
  onChange,
  onUploading,
  maxSizeMB = 5,
  aspectRatio = "16/9",
  className,
  disabled = false,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const allowedTypes =
    bucket === "exercises"
      ? [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES]
      : ALLOWED_IMAGE_TYPES;

  const handleUpload = useCallback(
    async (file: File) => {
      setError(null);

      // Validate file
      const validation = validateFile(file, maxSizeMB, allowedTypes);
      if (!validation.valid) {
        setError(validation.error || "Invalid file");
        return;
      }

      setUploading(true);
      onUploading?.(true);

      try {
        const url = await uploadImage(bucket, file);
        onChange(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
        onUploading?.(false);
      }
    },
    [bucket, maxSizeMB, allowedTypes, onChange, onUploading]
  );

  const handleRemove = useCallback(async () => {
    if (!value) return;

    // Try to delete the file from storage if it's a Supabase URL
    if (value.includes("supabase")) {
      try {
        await deleteImage(bucket, value);
      } catch (err) {
        console.warn("Failed to delete image from storage:", err);
      }
    }

    onChange(null);
    setError(null);
  }, [bucket, value, onChange]);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (disabled || uploading) return;

      const file = e.dataTransfer.files?.[0];
      if (file) {
        handleUpload(file);
      }
    },
    [disabled, uploading, handleUpload]
  );

  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        handleUpload(file);
      }
      // Reset input so same file can be selected again
      e.target.value = "";
    },
    [handleUpload]
  );

  const handleClick = useCallback(() => {
    if (!disabled && !uploading) {
      inputRef.current?.click();
    }
  }, [disabled, uploading]);

  return (
    <div className={cn("w-full", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={allowedTypes.join(",")}
        onChange={handleInputChange}
        className="hidden"
        disabled={disabled || uploading}
      />

      {value ? (
        // Image preview
        <div
          className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-100"
          style={{ aspectRatio }}
        >
          <Image
            src={value}
            alt="Uploaded image"
            fill
            className="object-cover"
            unoptimized
          />
          {!disabled && (
            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-3 right-3 p-2 rounded-xl bg-black/50 hover:bg-black/70 text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        // Upload zone
        <div
          onClick={handleClick}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={cn(
            "relative rounded-2xl border-2 border-dashed transition-all cursor-pointer",
            "flex flex-col items-center justify-center gap-3",
            dragActive
              ? "border-primary-500 bg-primary-50"
              : "border-slate-300 hover:border-slate-400 bg-slate-50 hover:bg-slate-100",
            disabled && "opacity-50 cursor-not-allowed",
            uploading && "pointer-events-none"
          )}
          style={{ aspectRatio }}
        >
          {uploading ? (
            <>
              <Loader2 className="h-8 w-8 text-primary-500 animate-spin" />
              <p className="text-sm text-slate-500">Uploading...</p>
            </>
          ) : (
            <>
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                {dragActive ? (
                  <Upload className="h-6 w-6 text-primary-500" />
                ) : (
                  <ImageIcon className="h-6 w-6 text-slate-400" />
                )}
              </div>
              <div className="text-center">
                <p className="text-sm font-medium text-slate-700">
                  {dragActive ? "Drop to upload" : "Click or drag to upload"}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  PNG, JPG, WebP up to {maxSizeMB}MB
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {error && (
        <p className="mt-2 text-sm text-red-500">{error}</p>
      )}
    </div>
  );
}
