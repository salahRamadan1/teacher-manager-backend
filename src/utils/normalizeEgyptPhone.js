// utils/normalizeEgyptPhone.js
export function normalizeEgyptPhoneToWhatsApp(phone = "") {
  const digits = String(phone).replace(/\D/g, ""); // يشيل أي مسافات/رموز

  // لو already starts with 20
  if (digits.startsWith("20") && digits.length >= 12) return digits;

  // لو 010/011/012/015
  if (digits.startsWith("0") && digits.length === 11) {
    return `20${digits.slice(1)}`;
  }

  // fallback: رجّعه زي ما هو
  return digits;
}