"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { removeProfileImage, updateProfileImage } from "../actions";

const MAX_BYTES = 3 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export default function ProfileImageForm({ image, initial, username }) {
  const router = useRouter();
  const inputRef = useRef(null);
  const [pending, setPending] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED.includes(file.type)) {
      toast.error("Use a JPG, PNG or WebP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Images must be 3 MB or smaller.");
      return;
    }

    setPending(true);
    const formData = new FormData();
    formData.set("image", file);
    try {
      const result = await updateProfileImage(formData);
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Profile photo updated.");
      router.refresh();
    } catch {
      toast.error("Could not upload the image. Try again.");
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    setPending(true);
    try {
      const result = await removeProfileImage();
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Profile photo removed.");
      setConfirming(false);
      router.refresh();
    } catch {
      toast.error("Could not remove the photo. Try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="relative grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full border border-gold-500/30 bg-gold-500/10 font-display text-2xl text-gold-200">
        {image ? (
          <Image
            src={image}
            alt={`${username || "Member"} profile photo`}
            width={64}
            height={64}
            className="h-full w-full object-cover"
          />
        ) : (
          initial
        )}
        {pending ? (
          <span className="absolute inset-0 grid place-items-center bg-night-950/70">
            <Loader2
              className="h-5 w-5 animate-spin text-gold-300"
              aria-hidden="true"
            />
          </span>
        ) : null}
      </span>

      <input
        ref={inputRef}
        type="file"
        accept={ALLOWED.join(",")}
        className="sr-only"
        onChange={handleFile}
        disabled={pending}
      />

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={pending}
          className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-gold-300 transition hover:text-gold-200 disabled:opacity-60"
        >
          <Camera className="h-3 w-3" aria-hidden="true" />
          {image ? "Change photo" : "Add photo"}
        </button>

        {image ? (
          confirming ? (
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              className="inline-flex items-center gap-1 text-[0.68rem] font-semibold text-red-300 transition hover:text-red-200 disabled:opacity-60"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              Confirm remove
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              disabled={pending}
              className="text-[0.68rem] font-semibold text-ink-subtle transition hover:text-ink-muted disabled:opacity-60"
            >
              Remove
            </button>
          )
        ) : null}
      </div>
    </div>
  );
}
