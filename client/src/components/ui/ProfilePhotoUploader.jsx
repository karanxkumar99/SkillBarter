"use client";

import { useRef, useState } from "react";
import { AlertCircle, Camera, Check, Trash2, Upload, X } from "lucide-react";
import Avatar from "@/components/ui/Avatar";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Reusable Profile Photo Manager for STUDENT, WORKER, and SUPER_ADMIN.
 * Validates format (JPG/JPEG/PNG/WebP) and size (max 5 MB), provides preview before save,
 * cancel, remove, upload progress feedback, and clear success/error messages.
 *
 * NOTE: In preview mode, stores a data URL in frontend context memory/storage.
 * Once connected to Spring Boot backend, wire `onUpload(file)` to POST /api/users/me/photo.
 */
export default function ProfilePhotoUploader({
  name = "User",
  currentPhotoUrl = null,
  onSavePhoto,
  onRemovePhoto,
  label = "Change Profile Photo",
}) {
  const inputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleFileChange = (e) => {
    setError("");
    setSuccess("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Unsupported format. Upload JPG, JPEG, PNG, or WebP images only.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("File exceeds 5 MB limit. Please select a smaller image.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile(file);
      setPreviewUrl(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const handleCancel = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setProgress(0);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleSave = async () => {
    if (!previewUrl || !selectedFile) return;
    setError("");
    setSuccess("");
    setUploading(true);
    setProgress(20);

    try {
      // Smooth local progress feedback while preparing/sending upload
      await new Promise((r) => setTimeout(r, 180));
      setProgress(65);
      await onSavePhoto?.(previewUrl, selectedFile);
      setProgress(100);
      setSelectedFile(null);
      setPreviewUrl(null);
      if (inputRef.current) inputRef.current.value = "";
      setSuccess("Profile photo updated successfully.");
    } catch (err) {
      setError(err?.message || "Failed to update profile photo.");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 600);
    }
  };

  const handleRemove = async () => {
    setError("");
    setSuccess("");
    try {
      await onRemovePhoto?.();
      handleCancel();
      setSuccess("Profile photo removed. Default avatar restored.");
    } catch (err) {
      setError(err?.message || "Failed to remove profile photo.");
    }
  };

  const displaySrc = previewUrl || currentPhotoUrl;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar name={name} src={displaySrc} size="2xl" />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <label className="btn-secondary cursor-pointer py-2 text-xs">
              <Camera className="h-3.5 w-3.5" />
              {label}
              <input
                ref={inputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={handleFileChange}
              />
            </label>

            {previewUrl && (
              <>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleSave}
                  className="btn-primary py-2 text-xs"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Saving…" : "Save Photo"}
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={handleCancel}
                  className="btn-ghost py-2 text-xs"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
              </>
            )}

            {!previewUrl && currentPhotoUrl && (
              <button
                type="button"
                onClick={handleRemove}
                className="btn-danger py-2 text-xs"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Remove Photo
              </button>
            )}
          </div>

          <p className="text-[11px] text-ink-muted">
            JPG, JPEG, PNG, or WebP · Max 5 MB.
            {previewUrl ? " Preview ready — click Save Photo to apply." : ""}
          </p>
        </div>
      </div>

      {progress > 0 && (
        <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-paper-muted">
          <div
            className="h-full rounded-full bg-forest-600 transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {error && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-brick-600">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          {error}
        </p>
      )}

      {success && (
        <p className="flex items-center gap-1.5 text-xs font-medium text-forest-700">
          <Check className="h-3.5 w-3.5 shrink-0" />
          {success}
        </p>
      )}
    </div>
  );
}
