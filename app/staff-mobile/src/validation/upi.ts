// Mirrors backend DTO regex in app/backend/src/modules/hariharaa/dto/update-settings.dto.ts
export const UPI_ID_REGEX = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z0-9]{2,64}$/;
export const PHONE_REGEX = /^[0-9+\-\s]{7,20}$/;

export function isValidUpiId(value: string): boolean {
  return UPI_ID_REGEX.test(value.trim());
}

export function isValidContactPhone(value: string): boolean {
  if (!value.trim()) return true;
  return PHONE_REGEX.test(value.trim());
}
