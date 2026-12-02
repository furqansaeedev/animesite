"use client";

import { useState } from "react";
import Image from "next/image";
import { Film } from "lucide-react";

export default function PosterImage({
  src,
  alt,
  sizes = "(max-width: 640px) 45vw, (max-width: 1024px) 30vw, 220px",
  priority = false,
  className = "",
}) {
  const [failed, setFailed] = useState(!src);

  return (
    <span className={`relative block h-full w-full overflow-hidden bg-midnight-900 ${className}`}>
      {failed ? (
        <span className="absolute inset-0 grid place-items-center bg-gradient-to-br from-midnight-700 via-night-900 to-midnight-950 text-gold-500/40">
          <Film className="h-8 w-8" aria-hidden="true" />
          <span className="sr-only">{alt}</span>
        </span>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      )}
    </span>
  );
}
