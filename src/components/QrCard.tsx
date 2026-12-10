"use client";

import { useEffect, useState } from "react";
import { generateQrDataUrl } from "@/lib/utils";

interface QrCardProps {
  value: string;
  size?: number;
  className?: string;
  imgClassName?: string;
  alt?: string;
}

/**
 * Pure #FFFFFF background with #000000 QR code.
 * No transparency, no gradients, maximum camera scannability.
 */
export function QrCard({
  value,
  size = 280,
  className = "",
  imgClassName = "",
  alt = "QR Code",
}: QrCardProps) {
  const [dataUrl, setDataUrl] = useState<string>("");

  useEffect(() => {
    let active = true;
    if (!value) return;
    generateQrDataUrl(value, size * 2)
      .then((url) => {
        if (active) setDataUrl(url);
      })
      .catch(() => {
        if (active) setDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div
      className={`inline-flex items-center justify-center bg-white p-4 rounded-xl border border-zinc-800 ${className}`}
    >
      {dataUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={dataUrl}
          alt={alt}
          width={size}
          height={size}
          className={`block select-none ${imgClassName}`}
          style={{ imageRendering: "pixelated" }}
        />
      ) : (
        <div
          style={{ width: size, height: size }}
          className={`bg-white flex items-center justify-center text-zinc-950/60 text-label font-medium ${imgClassName}`}
        >
          Generating QR...
        </div>
      )}
    </div>
  );
}
