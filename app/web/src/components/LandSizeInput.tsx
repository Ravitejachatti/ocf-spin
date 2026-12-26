import { Bi } from '../i18n/Bi';
import { strings } from '../i18n/strings';

// Standard AP/TS land conversion:
// 1 Acre = 100 Cents = 40 Guntalu  =>  1 Gunta = 2.5 Cents = 0.025 Acres
export interface LandSizeParts {
  acres: string;
  cents: string;
  guntalu: string;
}

export function computeAcresDecimal(parts: LandSizeParts): number {
  const a = Number(parts.acres) || 0;
  const c = Number(parts.cents) || 0;
  const g = Number(parts.guntalu) || 0;
  const total = Math.max(0, a + c / 100 + g / 40);
  return Math.round(total * 1000) / 1000;
}

export function decimalToParts(decimalAcres: number): LandSizeParts {
  const safe = Math.max(0, decimalAcres || 0);
  const totalCents = Math.round(safe * 100);
  const wholeAcres = Math.floor(totalCents / 100);
  const remCents = totalCents % 100;
  return {
    acres: wholeAcres > 0 ? String(wholeAcres) : '',
    cents: remCents > 0 ? String(remCents) : '',
    guntalu: '',
  };
}

export function formatAcresAndCents(decimalAcres: number): { en: string; te: string } {
  const totalCents = Math.round(Math.max(0, decimalAcres || 0) * 100);
  const wholeAcres = Math.floor(totalCents / 100);
  const remCents = totalCents % 100;
  const enParts: string[] = [];
  const teParts: string[] = [];
  if (wholeAcres > 0 || remCents === 0) {
    enParts.push(`${wholeAcres} ${wholeAcres === 1 ? 'Acre' : 'Acres'}`);
    teParts.push(`${wholeAcres} ఎకరాలు`);
  }
  if (remCents > 0) {
    enParts.push(`${remCents} ${remCents === 1 ? 'Cent' : 'Cents'}`);
    teParts.push(`${remCents} సెంట్లు`);
  }
  return { en: enParts.join(' '), te: teParts.join(' ') };
}

export function LandSizeInput({
  value,
  onChange,
}: {
  value: LandSizeParts;
  onChange: (next: LandSizeParts) => void;
}) {
  const totalAcres = computeAcresDecimal(value);
  const formatted = formatAcresAndCents(totalAcres);

  return (
    <div>
      <div className="land-size-row">
        <label>
          <Bi id="landSizeAcresLabel" />
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={value.acres}
            onChange={(e) => onChange({ ...value, acres: e.target.value })}
            placeholder="0"
          />
        </label>
        <label>
          <Bi id="landSizeCentsLabel" />
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            value={value.cents}
            onChange={(e) => onChange({ ...value, cents: e.target.value })}
            placeholder="0"
          />
        </label>
        <label>
          <Bi id="landSizeGuntaluLabel" />
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            value={value.guntalu}
            onChange={(e) => onChange({ ...value, guntalu: e.target.value })}
            placeholder="0"
          />
        </label>
      </div>
      <div className="land-total-badge" aria-live="polite">
        {strings.landSizeTotalPrefix.en}: {formatted.en} ({formatted.te})
      </div>
    </div>
  );
}
