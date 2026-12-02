"use client";

import Image from "next/image";
import type { FormEvent } from "react";
import { useState } from "react";
import { ImagePlus, Upload, UserRound } from "lucide-react";
import { saveProfileMediaAction } from "@/lib/actions/profile";
import { translate, type Language } from "@/lib/messages";
import { getSupabaseBrowser, PROFILE_MEDIA_BUCKET } from "@/lib/supabase/browser";

const MAX_FILE_SIZE = 8 * 1024 * 1024;

type UploadItem = {
  kind: "avatar" | "banner";
  file: File;
  extension: string;
};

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
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const form = event.currentTarget;
    const formData = new FormData(form);
    const items: UploadItem[] = [];
    for (const kind of ["avatar", "banner"] as const) {
      const file = formData.get(kind);
      if (!(file instanceof File) || file.size === 0) continue;

      const fileExtension = file.name.split(".").pop()?.toLowerCase();
      let extension: string;
      if (fileExtension === "png" && file.type === "image/png") {
        extension = "png";
      } else if ((fileExtension === "jpg" || fileExtension === "jpeg") && file.type === "image/jpeg") {
        extension = fileExtension;
      } else {
        setError(t("profileImageTypeError"));
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(t("profileImageSizeError"));
        return;
      }
      items.push({ kind, file, extension });
    }

    if (items.length === 0) {
      setError(t("profileImageSelect"));
      return;
    }

    setPending(true);
    const uploadedPaths: string[] = [];
    let avatarPath: string | null = null;
    let bannerPath: string | null = null;
    try {
      const supabase = getSupabaseBrowser();
      for (const item of items) {
        const path = `${userId}/${item.kind}-${crypto.randomUUID()}.${item.extension}`;
        const { error: uploadError } = await supabase.storage
          .from(PROFILE_MEDIA_BUCKET)
          .upload(path, item.file, {
            cacheControl: "31536000",
            contentType: item.file.type,
            upsert: false,
          });
        if (uploadError) throw new Error(`Storage upload failed: ${uploadError.message}`);
        uploadedPaths.push(path);
        if (item.kind === "avatar") avatarPath = path;
        else bannerPath = path;
      }

      const result = await saveProfileMediaAction(avatarPath, bannerPath);
      setNotice(t(result.cleanupWarning ? "profileImageSavedCleanupWarning" : "profileImageSaved"));
      form.reset();
    } catch (uploadError) {
      if (uploadedPaths.length > 0) {
        const { error: cleanupError } = await getSupabaseBrowser()
          .storage.from(PROFILE_MEDIA_BUCKET).remove(uploadedPaths);
        if (cleanupError) {
          console.error("Temporary profile media cleanup failed.", { code: cleanupError.name });
        }
      }
      console.error("Profile media upload failed.", {
        error: uploadError instanceof Error ? uploadError.message : "Unknown error",
      });
      setError(t("profileImageUploadError"));
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="profile-media-form" onSubmit={handleSubmit}>
      <div className="profile-media-fields">
        <label className="field">
          <span>{t("avatarUploadLabel")}</span>
          <span className="media-preview avatar-media-preview">
            {avatarUrl ? <Image src={avatarUrl} alt="" width={72} height={72} unoptimized /> : <UserRound size={24} />}
          </span>
          <input className="text-input" type="file" name="avatar" accept=".png,.jpg,.jpeg,image/png,image/jpeg" disabled={pending} />
        </label>
        <label className="field">
          <span>{t("bannerUploadLabel")}</span>
          <span className="media-preview banner-media-preview">
            {bannerUrl ? <Image src={bannerUrl} alt="" width={320} height={90} unoptimized /> : <ImagePlus size={24} />}
          </span>
          <input className="text-input" type="file" name="banner" accept=".png,.jpg,.jpeg,image/png,image/jpeg" disabled={pending} />
        </label>
      </div>
      <p className="profile-media-hint">{t("profileImageRequirements")}</p>
      <button className="button button-outline" type="submit" disabled={pending}>
        <Upload size={15} />
        {pending ? t("profileImageUploading") : t("profileImageUploadButton")}
      </button>
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="success-notice" role="status">{notice}</p>}
    </form>
  );
}
