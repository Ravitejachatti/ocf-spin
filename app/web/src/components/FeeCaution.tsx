import { BiValue } from '../i18n/Bi';
import { strings } from '../i18n/strings';

// The caution shown before anyone joins: what the fee is for. The box has to be ticked first.
export function FeeCaution({ checked, onChange, required }: { checked: boolean; onChange: (v: boolean) => void; required?: boolean }) {
  return (
    <div className="card fee-caution">
      <BiValue value={strings.feeCautionTitle} as="strong" />
      <BiValue value={strings.feeCautionText} as="p" />
      <label className="checkbox-label">
        <input type="checkbox" checked={checked} required={required} onChange={(e) => onChange(e.target.checked)} />
        <BiValue value={strings.feeCautionTick} />
      </label>
    </div>
  );
}
