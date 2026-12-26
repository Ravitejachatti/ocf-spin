export interface ShippingAddressObject {
  recipientName?: string | null;
  phone?: string | null;
  alternatePhone?: string | null;
  email?: string | null;
  line1?: string | null;
  line2?: string | null;
  landmark?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
}

export function formatShippingAddress(
  address?: string | ShippingAddressObject | null,
  fallbackText?: string | null,
): string {
  if (typeof address === 'string' && address.trim()) return address.trim();
  if (address && typeof address === 'object') {
    const contact = [address.recipientName, address.phone].filter(Boolean).join(', ');
    const phoneLine = address.alternatePhone ? `${contact} / ${address.alternatePhone}` : contact;
    const cityState = [
      address.city,
      [address.state, address.pincode].filter(Boolean).join(' '),
    ]
      .filter(Boolean)
      .join(', ');
    const parts = [
      phoneLine || null,
      address.line1 || null,
      address.line2 || null,
      address.landmark ? `Landmark: ${address.landmark}` : null,
      cityState || null,
      address.email || null,
    ].filter(Boolean);
    if (parts.length > 0) return parts.join('\n');
  }
  if (typeof fallbackText === 'string' && fallbackText.trim()) return fallbackText.trim();
  return '';
}
