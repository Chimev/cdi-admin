// Converts a Nigerian number to WhatsApp format: 2349078608642
// Accepts: 09078608642, +2349078608642, 2349078608642, 0907 860 8642
// Returns null if it isn't a valid Nigerian mobile number
export function toWhatsAppNumber(input?: string | null): string | null {
  const digits = String(input ?? "").replace(/\D/g, ""); // drop +, spaces, dashes

  if (/^0\d{10}$/.test(digits)) return "234" + digits.slice(1); // 0907... → 234907...
  if (/^234\d{10}$/.test(digits)) return digits;                // already correct

  return null;
}