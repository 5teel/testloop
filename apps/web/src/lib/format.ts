const ledgerLabels: Record<string, string> = {
  earned: 'Earned',
  spent: 'Spent',
  purchased: 'Purchased',
  escrowed: 'Escrowed',
  released: 'Released',
  refunded: 'Refunded',
  penalty: 'Penalty',
  grant: 'Grant',
};

export function ledgerLabel(type: string): string {
  return ledgerLabels[type] || type.replaceAll('_', ' ');
}

export function formatMinutes(amount: number, signed = false): string {
  const rounded = Number.isInteger(amount) ? String(Math.abs(amount)) : Math.abs(amount).toFixed(1);
  const label = `${rounded} min`;
  if (!signed || amount === 0) return label;
  return amount > 0 ? `+${label}` : `−${label}`;
}

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function shortId(value: string): string {
  if (value.length <= 8) return value;
  return value.slice(-4);
}

export function safeHttpUrl(value?: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.toString();
  } catch {
    return null;
  }
  return null;
}

export function statusLabel(value: string): string {
  return value.replaceAll('_', ' ');
}
