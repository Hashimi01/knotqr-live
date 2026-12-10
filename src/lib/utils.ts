import QRCode from "qrcode";

const DEVICE_ID_KEY = "knotqr_device_id";

export function getDeviceId(): string {
  if (typeof window === "undefined") return "server-placeholder";
  let id = window.localStorage.getItem(DEVICE_ID_KEY);
  if (!id || id.length < 8) {
    const arr = new Uint8Array(16);
    window.crypto.getRandomValues(arr);
    id = Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
    window.localStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

/** Convert 2-letter ISO country code (e.g. "MR", "JP") to flag emoji. */
export function countryToFlag(code: string | null | undefined): string {
  if (!code || code.length !== 2) return "🌍";
  const upper = code.toUpperCase();
  if (!/^[A-Z]{2}$/.test(upper)) return "🌍";
  return String.fromCodePoint(
    ...[...upper].map((c) => 0x1f1e6 - 65 + c.charCodeAt(0))
  );
}

/** Generate crisp QR Data URL: pure #FFFFFF background and #000000 foreground, level M. */
export async function generateQrDataUrl(
  text: string,
  width = 320
): Promise<string> {
  return QRCode.toDataURL(text, {
    width,
    margin: 2,
    errorCorrectionLevel: "M",
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });
}

export const COUNTRIES: { code: string; name: string }[] = [
  { code: "MR", name: "Mauritania" },
  { code: "MA", name: "Morocco" },
  { code: "FR", name: "France" },
  { code: "JP", name: "Japan" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "DE", name: "Germany" },
  { code: "EG", name: "Egypt" },
  { code: "AE", name: "United Arab Emirates" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "KR", name: "South Korea" },
  { code: "SG", name: "Singapore" },
  { code: "BR", name: "Brazil" },
  { code: "CA", name: "Canada" },
  { code: "ES", name: "Spain" },
  { code: "IT", name: "Italy" },
  { code: "NL", name: "Netherlands" },
  { code: "TR", name: "Turkey" },
  { code: "IN", name: "India" },
  { code: "SN", name: "Senegal" },
  { code: "TN", name: "Tunisia" },
  { code: "DZ", name: "Algeria" },
];
