import { useState } from 'react';
import { DISTRICTS_BY_STATE, INDIAN_STATES, MANDALS_BY_DISTRICT, VILLAGES_BY_MANDAL } from '../data/indiaLocations';
import { Bi, biInline } from '../i18n/Bi';

const OTHER_VALUE = '__other__';

export interface LandLocationValue {
  state: string;
  district: string;
  mandal: string;
  village: string;
}

// Cascading government-website-style location picker:
// State -> District (Zila) -> Mandal -> Village (Gramam), with manual text entry fallback
// whenever a district/mandal/village is not in the compact offline list.
export function LandLocationSelect({
  value,
  onChange,
  required = true,
}: {
  value: LandLocationValue;
  onChange: (next: LandLocationValue) => void;
  required?: boolean;
}) {
  const districts = DISTRICTS_BY_STATE[value.state] ?? [];
  const mandals = MANDALS_BY_DISTRICT[value.district] ?? [];
  const villages = VILLAGES_BY_MANDAL[value.mandal] ?? [];

  const [customDistrict, setCustomDistrict] = useState(
    () => !!value.district && districts.length > 0 && !districts.includes(value.district),
  );
  const [customMandal, setCustomMandal] = useState(
    () => !!value.mandal && mandals.length > 0 && !mandals.includes(value.mandal),
  );
  const [customVillage, setCustomVillage] = useState(
    () => !!value.village && villages.length > 0 && !villages.includes(value.village),
  );

  const showDistrictSelect = districts.length > 0 && !customDistrict;
  const showMandalSelect = mandals.length > 0 && !customMandal;
  const showVillageSelect = villages.length > 0 && !customVillage;

  return (
    <div className="land-location-grid">
      <label>
        <Bi id="landStateLabel" />
        <select
          value={value.state}
          required={required}
          onChange={(e) => {
            setCustomDistrict(false);
            setCustomMandal(false);
            setCustomVillage(false);
            onChange({ state: e.target.value, district: '', mandal: '', village: '' });
          }}
        >
          <option value="">{biInline('selectPlaceholder')}</option>
          {INDIAN_STATES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>

      <label>
        <Bi id="landDistrictLabel" />
        {showDistrictSelect ? (
          <select
            value={value.district}
            required={required}
            onChange={(e) => {
              const v = e.target.value;
              setCustomMandal(false);
              setCustomVillage(false);
              if (v === OTHER_VALUE) {
                setCustomDistrict(true);
                onChange({ ...value, district: '', mandal: '', village: '' });
              } else {
                onChange({ ...value, district: v, mandal: '', village: '' });
              }
            }}
          >
            <option value="">{biInline('selectPlaceholder')}</option>
            {districts.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
            <option value={OTHER_VALUE}>{biInline('landOtherOption')}</option>
          </select>
        ) : (
          <input
            type="text"
            value={value.district}
            required={required}
            placeholder={biInline('landDistrictPlaceholder')}
            onChange={(e) => onChange({ ...value, district: e.target.value })}
          />
        )}
      </label>

      <label>
        <Bi id="landMandalLabel" />
        {showMandalSelect ? (
          <select
            value={value.mandal}
            required={required}
            onChange={(e) => {
              const v = e.target.value;
              setCustomVillage(false);
              if (v === OTHER_VALUE) {
                setCustomMandal(true);
                onChange({ ...value, mandal: '', village: '' });
              } else {
                onChange({ ...value, mandal: v, village: '' });
              }
            }}
          >
            <option value="">{biInline('selectPlaceholder')}</option>
            {mandals.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
            <option value={OTHER_VALUE}>{biInline('landOtherOption')}</option>
          </select>
        ) : (
          <input
            type="text"
            value={value.mandal}
            required={required}
            placeholder={biInline('landMandalPlaceholder')}
            onChange={(e) => onChange({ ...value, mandal: e.target.value })}
          />
        )}
      </label>

      <label>
        <Bi id="landVillageLabel" />
        {showVillageSelect ? (
          <select
            value={value.village}
            required={required}
            onChange={(e) => {
              const v = e.target.value;
              if (v === OTHER_VALUE) {
                setCustomVillage(true);
                onChange({ ...value, village: '' });
              } else {
                onChange({ ...value, village: v });
              }
            }}
          >
            <option value="">{biInline('selectPlaceholder')}</option>
            {villages.map((vil) => (
              <option key={vil} value={vil}>
                {vil}
              </option>
            ))}
            <option value={OTHER_VALUE}>{biInline('landOtherOption')}</option>
          </select>
        ) : (
          <input
            type="text"
            value={value.village}
            required={required}
            placeholder={biInline('landVillagePlaceholder')}
            onChange={(e) => onChange({ ...value, village: e.target.value })}
          />
        )}
      </label>
    </div>
  );
}

export function composeLocationAddress(loc: LandLocationValue): string {
  return [loc.village, loc.mandal, loc.district, loc.state]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ');
}
