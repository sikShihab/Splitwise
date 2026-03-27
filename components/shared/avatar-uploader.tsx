"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Camera, UploadCloud } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Sheet, SheetContent, SheetHeader } from "@/components/ui/sheet";
import { useAvatarUpload } from "@/hooks/use-avatar-upload";
import { getCroppedAvatarBlob } from "@/lib/crop-image";

export function AvatarUploader({
  userId,
  name,
  avatarUrl,
  onUploaded,
  onSuccess,
  onError,
}: {
  userId?: string;
  name: string;
  avatarUrl?: string | null;
  onUploaded: (nextUrl: string) => void | Promise<void>;
  onSuccess?: (message: string) => void;
  onError?: (message: string) => void;
}) {
  const [preview, setPreview] = useState<string | null>(avatarUrl ?? null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [cropOpen, setCropOpen] = useState(false);
  const { uploadAvatar, uploading } = useAvatarUpload(userId);

  useEffect(() => {
    setPreview(avatarUrl ?? null);
  }, [avatarUrl]);

  useEffect(() => {
    return () => {
      if (selectedImage?.startsWith("blob:")) {
        URL.revokeObjectURL(selectedImage);
      }
    };
  }, [selectedImage]);

  const initials = useMemo(() => name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() || "FS", [name]);

  return (
    <>
      <Card className="bg-[color:var(--surface-elevated)]">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-full border border-[color:var(--border)] bg-[color:var(--secondary)] text-lg font-semibold text-[color:var(--foreground)]">
            {preview ? <img src={preview} alt={name} className="h-full w-full object-cover" /> : initials}
          </div>
          <div className="space-y-3">
            <div>
              <p className="font-medium text-[color:var(--foreground)]">Avatar</p>
              <p className="text-sm text-[color:var(--muted-foreground)]">Pick an image and the app will center-crop it into a clean profile photo.</p>
            </div>
            <label>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={uploading}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) {
                    return;
                  }

                  if (selectedImage?.startsWith("blob:")) {
                    URL.revokeObjectURL(selectedImage);
                  }

                  const objectUrl = URL.createObjectURL(file);
                  setSelectedImage(objectUrl);
                  setCropOpen(true);
                  event.currentTarget.value = "";
                }}
              />
              <motion.span whileTap={{ scale: 0.98 }}>
                <Button asChild variant="secondary" size="sm" disabled={uploading}>
                  <span>
                    <UploadCloud className="mr-2 h-4 w-4" />
                    {uploading ? "Uploading..." : "Upload avatar"}
                  </span>
                </Button>
              </motion.span>
            </label>
          </div>
        </CardContent>
      </Card>

      <Sheet open={cropOpen} onOpenChange={setCropOpen}>
        <SheetContent className="sm:max-w-[34rem]">
          <SheetHeader>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[color:var(--muted-foreground)]">Adjust avatar</p>
            <h3 className="text-2xl font-semibold tracking-tight text-[color:var(--foreground)]">Preview before upload</h3>
            <p className="text-sm text-[color:var(--muted-foreground)]">This build uses a dependency-free center crop so the app runs cleanly without the missing crop package.</p>
          </SheetHeader>

          <div className="mt-6 space-y-5">
            <div className="relative grid h-[320px] place-items-center overflow-hidden rounded-[28px] bg-[color:var(--secondary)] p-6">
              {selectedImage ? (
                <div className="relative h-full w-full overflow-hidden rounded-[28px]">
                  <img src={selectedImage} alt="Avatar preview" className="h-full w-full object-contain" />
                  <div className="pointer-events-none absolute inset-0 grid place-items-center">
                    <div className="h-56 w-56 rounded-full border-2 border-white/90 shadow-[0_0_0_999px_rgba(15,23,42,0.34)]" />
                  </div>
                </div>
              ) : (
                <div className="grid h-full place-items-center text-[color:var(--muted-foreground)]">
                  <Camera className="h-10 w-10" />
                </div>
              )}
            </div>

            <p className="text-sm text-[color:var(--muted-foreground)]">The image will be cropped from the center and saved as a circular avatar.</p>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" disabled={uploading} onClick={() => setCropOpen(false)}>
                Cancel
              </Button>
              <Button
                className="flex-1"
                disabled={uploading || !selectedImage}
                onClick={async () => {
                  if (!selectedImage) {
                    return;
                  }

                  try {
                    const blob = await getCroppedAvatarBlob(selectedImage);
                    const result = await uploadAvatar(blob);
                    if (result.error || !result.url) {
                      onError?.(result.error ?? "Avatar upload failed.");
                      return;
                    }
                    await onUploaded(result.url);
                    setPreview(result.url);
                    setCropOpen(false);
                    onSuccess?.("Profile updated");
                  } catch (error) {
                    onError?.(error instanceof Error ? error.message : "Avatar upload failed.");
                  }
                }}
              >
                {uploading ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
