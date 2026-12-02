"use client";

import Image from "next/image";
import Cropper, { type Area } from "react-easy-crop";
import type { ChangeEvent, FormEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Upload, UserRound, X } from "lucide-react";
import { saveProfileMediaAction } from "@/lib/actions/profile";
import { translate, type Language } from "@/lib/messages";
import { getSupabaseBrowser, PROFILE_MEDIA_BUCKET } from "@/lib/supabase/browser";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
type MediaKind = "avatar" | "banner";
type CroppedFiles = Partial<Record<MediaKind, File>>;
type PreviewUrls = Partial<Record<MediaKind, string>>;
type CropTarget = { kind: MediaKind; file: File; sourceUrl: string };

function createCroppedFile(sourceUrl: string, area: Area, originalFile: File, kind: MediaKind): Promise<File> {
  return new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(area.width);
      canvas.height = Math.round(area.height);
      const context = canvas.getContext("2d");
      if (!context) {
        reject(new Error("Canvas is unavailable."));
        return;
      }

      context.drawImage(
        image,
        area.x,
        area.y,
        area.width,
        area.height,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            reject(new Error("Could not export the cropped image."));
            return;
          }
          const extension = originalFile.type === "image/png" ? "png" : "jpg";
          resolve(new File([blob], `${kind}.${extension}`, {
            type: originalFile.type,
            lastModified: Date.now(),
          }));
        },
        originalFile.type,
        originalFile.type === "image/jpeg" ? 0.92 : undefined,
      );
    };
    image.onerror = () => reject(new Error("Could not read the selected image."));
    image.src = sourceUrl;
  });
}

function getMediaErrorKey(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  const status = error && typeof error === "object" && "status" in error
    ? Number(error.status)
    : error && typeof error === "object" && "statusCode" in error
      ? Number(error.statusCode)
      : 0;

  if (message.includes("bucket not found")) return "profileImageBucketMissing";
  if (
    status === 401
    || message.includes("row-level security")
    || message.includes("permission denied")
    || message.includes("not authorized")
  ) {
    return "profileImagePermissionDenied";
  }
  return "profileImageUploadError";
}

export function ProfileMediaForm({
  userId,
  avatarUrl,
  bannerUrl,
  language,
}: {
  userId: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  language: Language;
}) {
  const [pending, setPending] = useState(false);
  const [cropPending, setCropPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cropTarget, setCropTarget] = useState<CropTarget | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedArea, setCroppedArea] = useState<Area | null>(null);
  const [croppedFiles, setCroppedFiles] = useState<CroppedFiles>({});
  const [previewUrls, setPreviewUrls] = useState<PreviewUrls>({});
  const objectUrls = useRef(new Set<string>());
  const t = (key: Parameters<typeof translate>[1], values?: Record<string, string | number>) =>
    translate(language, key, values);

  useEffect(() => () => {
    for (const url of objectUrls.current) URL.revokeObjectURL(url);
  }, []);

  const onCropComplete = useCallback((_area: Area, pixels: Area) => {
    setCroppedArea(pixels);
  }, []);

  function revokeObjectUrl(url: string) {
    URL.revokeObjectURL(url);
    objectUrls.current.delete(url);
  }

  function closeCropper() {
    if (cropTarget) revokeObjectUrl(cropTarget.sourceUrl);
    setCropTarget(null);
    setCroppedArea(null);
  }

  function selectImage(kind: MediaKind, event: ChangeEvent<HTMLInputElement>) {
    setError("");
    setNotice("");
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (file.type !== "image/png" && file.type !== "image/jpeg") {
      setError(t("profileImageTypeError"));
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError(t("profileImageSizeError"));
      return;
    }

    if (cropTarget) revokeObjectUrl(cropTarget.sourceUrl);
    const sourceUrl = URL.createObjectURL(file);
    objectUrls.current.add(sourceUrl);
    setCropTarget({ kind, file, sourceUrl });
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedArea(null);
  }

  async function applyCrop() {
    if (!cropTarget || !croppedArea) return;
    setCropPending(true);
    setError("");
    try {
      const file = await createCroppedFile(cropTarget.sourceUrl, croppedArea, cropTarget.file, cropTarget.kind);
      if (file.size > MAX_FILE_SIZE) {
        setError(t("profileImageSizeError"));
        return;
      }

      const previewUrl = URL.createObjectURL(file);
      objectUrls.current.add(previewUrl);
      const previousPreview = previewUrls[cropTarget.kind];
      if (previousPreview) revokeObjectUrl(previousPreview);
      setCroppedFiles((previous) => ({ ...previous, [cropTarget.kind]: file }));
      setPreviewUrls((previous) => ({ ...previous, [cropTarget.kind]: previewUrl }));
      closeCropper();
    } catch (cropError) {
      console.error("Profile image crop failed.", {
        error: cropError instanceof Error ? cropError.message : "Unknown error",
      });
      setError(t("profileImageCropError"));
    } finally {
      setCropPending(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const items = (["avatar", "banner"] as const)
      .map((kind) => ({ kind, file: croppedFiles[kind] }))
      .filter((item): item is { kind: MediaKind; file: File } => item.file !== undefined);
    if (items.length === 0) {
      setError(t("profileImageSelect"));
      return;
    }

    setPending(true);
    const uploadedPaths: string[] = [];
    let avatarPath: string | null = null;
    let bannerPath: string | null = null;
    let supabase: ReturnType<typeof getSupabaseBrowser> | null = null;
    try {
      supabase = getSupabaseBrowser();
      for (const item of items) {
        const extension = item.file.type === "image/png" ? "png" : "jpg";
        const path = `${userId}/${item.kind}-${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from(PROFILE_MEDIA_BUCKET)
          .upload(path, item.file, {
            cacheControl: "31536000",
            contentType: item.file.type,
            upsert: false,
          });
        if (uploadError) throw uploadError;
        uploadedPaths.push(path);
        if (item.kind === "avatar") avatarPath = path;
        else bannerPath = path;
      }

      const result = await saveProfileMediaAction(avatarPath, bannerPath);
      setNotice(t(result.cleanupWarning ? "profileImageSavedCleanupWarning" : "profileImageSaved"));
      setCroppedFiles({});
      for (const url of Object.values(previewUrls)) if (url) revokeObjectUrl(url);
      setPreviewUrls({});
    } catch (uploadError) {
      if (supabase && uploadedPaths.length > 0) {
        const { error: cleanupError } = await supabase.storage.from(PROFILE_MEDIA_BUCKET).remove(uploadedPaths);
        if (cleanupError) {
          console.error("Temporary profile media cleanup failed.", { code: cleanupError.name });
        }
      }
      console.error("Profile media upload failed.", {
        error: uploadError instanceof Error ? uploadError.message : "Unknown error",
      });
      setError(t(getMediaErrorKey(uploadError)));
    } finally {
      setPending(false);
    }
  }

  const avatarPreview = previewUrls.avatar ?? avatarUrl;
  const bannerPreview = previewUrls.banner ?? bannerUrl;

  return (
    <>
      <form className="profile-media-form" onSubmit={handleSubmit}>
        <div className="profile-media-fields">
          <label className="field">
            <span>{t("avatarUploadLabel")}</span>
            <span className="media-preview avatar-media-preview">
              {avatarPreview ? <Image src={avatarPreview} alt="" width={72} height={72} unoptimized /> : <UserRound size={24} />}
            </span>
            <input
              className="text-input"
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              onChange={(event) => selectImage("avatar", event)}
              disabled={pending || cropPending}
            />
            {croppedFiles.avatar && <small>{t("profileImageReady")}</small>}
          </label>
          <label className="field">
            <span>{t("bannerUploadLabel")}</span>
            <span className="media-preview banner-media-preview">
              {bannerPreview ? <Image src={bannerPreview} alt="" width={320} height={100} unoptimized /> : <ImagePlus size={24} />}
            </span>
            <input
              className="text-input"
              type="file"
              accept=".png,.jpg,.jpeg,image/png,image/jpeg"
              onChange={(event) => selectImage("banner", event)}
              disabled={pending || cropPending}
            />
            {croppedFiles.banner && <small>{t("profileImageReady")}</small>}
          </label>
        </div>
        <p className="profile-media-hint">{t("profileImageRequirements")}</p>
        <button className="button button-outline" type="submit" disabled={pending || cropPending}>
          <Upload size={15} />
          {pending ? t("profileImageUploading") : t("profileImageUploadButton")}
        </button>
        {error && <p className="form-error" role="alert">{error}</p>}
        {notice && <p className="success-notice" role="status">{notice}</p>}
      </form>

      {cropTarget && (
        <div className="crop-dialog-backdrop">
          <section className="crop-dialog" role="dialog" aria-modal="true" aria-label={t(cropTarget.kind === "avatar" ? "cropAvatarTitle" : "cropBannerTitle")}>
            <div className="crop-dialog-header">
              <h2>{t(cropTarget.kind === "avatar" ? "cropAvatarTitle" : "cropBannerTitle")}</h2>
              <button type="button" className="icon-button" onClick={closeCropper} disabled={cropPending} aria-label={t("cancel")}>
                <X size={18} />
              </button>
            </div>
            <div className={`crop-stage crop-stage-${cropTarget.kind}`}>
              <Cropper
                image={cropTarget.sourceUrl}
                crop={crop}
                zoom={zoom}
                rotation={0}
                aspect={cropTarget.kind === "avatar" ? 1 : 3.2}
                minZoom={1}
                maxZoom={4}
                cropShape={cropTarget.kind === "avatar" ? "round" : "rect"}
                showGrid
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={onCropComplete}
              />
            </div>
            <label className="crop-zoom-control">
              <span>{t("zoomImage")}</span>
              <input type="range" min="1" max="4" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
            </label>
            <div className="crop-dialog-actions">
              <button type="button" className="button button-outline" onClick={closeCropper} disabled={cropPending}>{t("cancel")}</button>
              <button type="button" className="button button-primary" onClick={applyCrop} disabled={cropPending || !croppedArea}>
                {cropPending ? t("profileImageCropping") : t("applyCrop")}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
