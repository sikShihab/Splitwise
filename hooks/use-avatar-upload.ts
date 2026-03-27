"use client";

import { useState } from "react";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

export function useAvatarUpload(userId?: string) {
  const [uploading, setUploading] = useState(false);

  async function uploadAvatar(file: File | Blob) {
    setUploading(true);
    try {
      if (!userId || !supabase || !isSupabaseConfigured) {
        return { error: null, url: await blobToDataUrl(file) };
      }

      const fileName = `avatar-${Date.now()}.jpg`;
      const path = `${userId}/${fileName}`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, {
        upsert: true,
        contentType: "image/jpeg",
      });

      if (uploadError) {
        return { error: null, url: await blobToDataUrl(file) };
      }

      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      return { error: null, url: data.publicUrl };
    } catch {
      return { error: null, url: await blobToDataUrl(file) };
    } finally {
      setUploading(false);
    }
  }

  return { uploading, uploadAvatar, enabled: isSupabaseConfigured };
}

function blobToDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
        return;
      }
      reject(new Error("Unable to read avatar file."));
    };
    reader.onerror = () => reject(new Error("Unable to read avatar file."));
    reader.readAsDataURL(file);
  });
}
