import { useEffect } from "react";

import brandImage from "../../../assets/firstgear-brand.jpg";

// =====================================
// ORIGINAL LOGO IMAGE COORDINATES
// =====================================

const IMAGE_SIZE = 1600;

const ICON_CROP = {
  x: 78,
  y: 1058,
  width: 212,
  height: 212,
};

const FULL_LOGO_CROP = {
  x: 76,
  y: 1050,
  width: 660,
  height: 230,
};

// =====================================
// BROWSER FAVICON
// =====================================

let faviconInitialized = false;

function setFirstGearFavicon() {
  if (faviconInitialized) {
    return;
  }

  faviconInitialized = true;

  const image = new Image();

  image.onload = () => {
    const canvas = document.createElement("canvas");

    canvas.width = 64;
    canvas.height = 64;

    const context = canvas.getContext("2d");

    if (!context) {
      return;
    }

    const scaleX =
      image.naturalWidth / IMAGE_SIZE;

    const scaleY =
      image.naturalHeight / IMAGE_SIZE;

    context.beginPath();

    context.roundRect(0, 0, 64, 64, 15);

    context.clip();

    context.drawImage(
      image,
      ICON_CROP.x * scaleX,
      ICON_CROP.y * scaleY,
      ICON_CROP.width * scaleX,
      ICON_CROP.height * scaleY,
      0,
      0,
      64,
      64
    );

    let favicon = document.querySelector(
      'link[rel~="icon"]'
    );

    if (!favicon) {
      favicon = document.createElement("link");

      favicon.rel = "icon";

      document.head.appendChild(favicon);
    }

    favicon.type = "image/png";

    favicon.href = canvas.toDataURL("image/png");
  };

  image.onerror = () => {
    faviconInitialized = false;
  };

  image.src = brandImage;
}

// =====================================
// CROPPED ORIGINAL IMAGE
// =====================================

function CroppedLogo({
  crop,
  size,
  rounded = false,
}) {
  const scale = size / crop.height;

  return (
    <span
      aria-hidden="true"
      className="relative block shrink-0 overflow-hidden"
      style={{
        width: crop.width * scale,
        height: size,
        borderRadius: rounded
          ? size * 0.23
          : 0,
      }}
    >
      <img
        src={brandImage}
        alt=""
        draggable={false}
        className="pointer-events-none absolute select-none"
        style={{
          width: IMAGE_SIZE * scale,
          height: IMAGE_SIZE * scale,
          maxWidth: "none",
          left: -crop.x * scale,
          top: -crop.y * scale,
        }}
      />
    </span>
  );
}

// =====================================
// GLOBAL FIRSTGEAR LOGO
// =====================================

export default function FirstGearLogo({
  size = 44,
  dark = false,
  compact = false,
  showText = true,
  showTagline = false,
  variant = "default",
  className = "",
}) {
  useEffect(() => {
    setFirstGearFavicon();
  }, []);

  // Original complete logo for light backgrounds.

  if (variant === "original") {
    return (
      <span
        role="img"
        aria-label="FirstGear — Pehla gear, pakka licence"
        className={`inline-flex items-center ${className}`}
      >
        <CroppedLogo
          crop={FULL_LOGO_CROP}
          size={size}
        />
      </span>
    );
  }

  // Responsive icon and wordmark.

  return (
    <span
      role="img"
      aria-label="FirstGear"
      className={`inline-flex items-center gap-3 ${className}`}
    >
      <CroppedLogo
        crop={ICON_CROP}
        size={size}
        rounded
      />

      {!compact && showText && (
        <span className="flex flex-col">

          <span
            className={`font-heading text-2xl font-bold leading-none tracking-tight ${
              dark
                ? "text-[#16181D]"
                : "text-white"
            }`}
          >
            First
            <span className="text-[#FFB800]">
              G
            </span>
            ear
          </span>

          {showTagline && (
            <span
              className={`mt-1 text-[10px] font-medium ${
                dark
                  ? "text-[#6B7280]"
                  : "text-white/55"
              }`}
            >
              Pehla gear, pakka licence
            </span>
          )}

        </span>
      )}
    </span>
  );
}