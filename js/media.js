/**
 * Utilitários de mídia responsiva (WebP + fallback), preços e WhatsApp.
 */
export const WHATSAPP_PHONE = "5532991162238";

export function toWebpPath(src, variant = "full") {
  if (!src || !src.startsWith("img/")) return src;
  const rel = src.slice(4).replace(/\.(jpe?g|png)$/i, "");
  if (variant === "sm") {
    return `img/webp/${rel}-600.webp`;
  }
  return `img/webp/${rel}.webp`;
}

export function setImageWithFallback(img, src) {
  img.src = src;
  img.onerror = function () {
    img.onerror = null;
    if (this.src.endsWith(".jpg")) {
      this.src = this.src.replace(/\.jpg$/, ".jpeg");
    } else if (this.src.endsWith(".jpeg")) {
      this.src = this.src.replace(/\.jpeg$/, ".jpg");
    }
  };
}

export function createPictureElement(
  src,
  {
    alt = "",
    className = "",
    sizes = "(max-width: 768px) 92vw, 380px",
    loading = "lazy",
    decoding = "async",
    fetchPriority = "",
    width = "",
    height = "",
    includeSmall = true,
  } = {}
) {
  const picture = document.createElement("picture");
  const isRaster = /\.(jpe?g|png)$/i.test(src);

  if (isRaster && src.startsWith("img/")) {
    const source = document.createElement("source");
    source.type = "image/webp";
    if (includeSmall && !src.includes("icons/logo.png")) {
      source.srcset = `${toWebpPath(src, "sm")} 600w, ${toWebpPath(src, "full")} 1080w`;
      source.sizes = sizes;
    } else {
      source.srcset = toWebpPath(src, "full");
    }
    picture.appendChild(source);
  }

  const img = document.createElement("img");
  if (className) img.className = className;
  img.alt = alt;
  img.loading = loading;
  img.decoding = decoding;
  if (fetchPriority) img.setAttribute("fetchpriority", fetchPriority);
  if (width) img.width = Number(width);
  if (height) img.height = Number(height);
  setImageWithFallback(img, src);
  picture.appendChild(img);

  return picture;
}

export function parsePrice(priceStr) {
  if (typeof priceStr === "number") return priceStr;
  const normalized = String(priceStr || "0")
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  const val = parseFloat(normalized);
  return Number.isFinite(val) ? val : 0;
}

export function formatPrice(amount) {
  return Number(amount || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function applyCardSurcharge(amount) {
  return Math.round(Number(amount || 0) * 1.06 * 100) / 100;
}

export function buildWhatsAppUrl(message) {
  return `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${encodeURIComponent(message)}`;
}
