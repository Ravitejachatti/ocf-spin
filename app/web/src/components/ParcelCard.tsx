import { cropDetailsPayload, cropSummary, type CropDetail } from '../lib/cropAge';
import { CropDetailsFields } from './CropDetailsFields';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import { updateFarm, type FarmLand, type LandType } from '../api/farms';
import type { SoilSample } from '../api/soilLab';
import { Bi, BiValue } from '../i18n/Bi';
import { strings, sampleStatusLabel } from '../i18n/strings';
import { CropChips } from './CropChips';
import type { Crop } from '../api/configuration';
import { composeLocationAddress, LandLocationSelect, type LandLocationValue } from './LandLocationSelect';
import { computeAcresDecimal, decimalToParts, formatAcresAndCents, LandSizeInput, type LandSizeParts } from './LandSizeInput';

// One parcel on the dashboard: its details (editable in place), the crops it grows, its soil tests
// with a one-tap request for another, and Delete.
export function ParcelCard({
  farm,
  samples,
  crops: cropList,
  removing,
  onUpdated,
  onDelete,
}: {
  farm: FarmLand;
  samples: SoilSample[];
  crops: Crop[];
  removing: boolean;
  onUpdated: (farm: FarmLand) => void;
  onDelete: (farm: FarmLand) => void;
}) {
  const { session } = useAuth();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [label, setLabel] = useState(farm.label);
  const [landType, setLandType] = useState<LandType>(farm.landType ?? 'MAGANI');
  const [location, setLocation] = useState<LandLocationValue>({
    state: farm.state ?? '',
    district: farm.district ?? '',
    mandal: farm.mandal ?? '',
    village: farm.village ?? '',
  });
  const [surveyNumber, setSurveyNumber] = useState(farm.surveyNumber ?? '');
  const [surveyUnknown, setSurveyUnknown] = useState(!!farm.surveyNumberUnknown);
  const [sizeParts, setSizeParts] = useState<LandSizeParts>(() => decimalToParts(farm.landSizeAcres));
  const [crops, setCrops] = useState<string[]>(farm.primaryCrops);
  const [details, setDetails] = useState<Record<string, CropDetail>>(farm.cropDetails ?? {});

  function startEdit() {
    setLabel(farm.label);
    setLandType(farm.landType ?? 'MAGANI');
    setLocation({
      state: farm.state ?? '',
      district: farm.district ?? '',
      mandal: farm.mandal ?? '',
      village: farm.village ?? '',
    });
    setSurveyNumber(farm.surveyNumber ?? '');
    setSurveyUnknown(!!farm.surveyNumberUnknown);
    setSizeParts(decimalToParts(farm.landSizeAcres));
    setCrops(farm.primaryCrops);
    setDetails(farm.cropDetails ?? {});
    setError(null);
    setEditing(true);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!session) return;
    if (crops.length === 0) {
      setError(`${strings.cropsRequired.en} / ${strings.cropsRequired.te}`);
      return;
    }
    const totalAcres = computeAcresDecimal(sizeParts);
    if (totalAcres <= 0) {
      setError('Please enter a valid land size / దయచేసి సరైన భూమి పరిమాణం నమోదు చేయండి');
      return;
    }
    const composedAddress = composeLocationAddress(location) || farm.address;
    setSaving(true);
    setError(null);
    const cropDetails = cropDetailsPayload(crops, details);
    const hadDetails = Object.keys(farm.cropDetails ?? {}).length > 0;
    try {
      const updated = await updateFarm(session.accessToken, farm.id, {
        label: label.trim(),
        address: composedAddress,
        landSizeAcres: totalAcres,
        primaryCrops: crops,
        landType,
        state: location.state || undefined,
        district: location.district || undefined,
        mandal: location.mandal || undefined,
        village: location.village || undefined,
        surveyNumber: surveyUnknown ? undefined : surveyNumber.trim() || undefined,
        surveyNumberUnknown: surveyUnknown,
        // sent empty only to clear what was there
        ...(cropDetails.length > 0 || hadDetails ? { cropDetails } : {}),
      });
      onUpdated(updated);
      setEditing(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `${strings.genericError.en} / ${strings.genericError.te}`);
    } finally {
      setSaving(false);
    }
  }

  const addedOn = new Date(farm.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  const mine = [...samples].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const formattedSize = formatAcresAndCents(farm.landSizeAcres);
  const landTypeText =
    farm.landType === 'MAGANI'
      ? `${strings.landTypeMagani.en} / ${strings.landTypeMagani.te}`
      : farm.landType === 'MERAKA'
        ? `${strings.landTypeMeraka.en} / ${strings.landTypeMeraka.te}`
        : null;

  return (
    <div className="farm-item parcel-detail-panel">
      {editing ? (
        <form onSubmit={save}>
          {error && <div className="error-banner">{error}</div>}
          <small className="hint">
            {strings.parcelAddedOn.en.replace('{date}', addedOn)} / {strings.parcelAddedOn.te.replace('{date}', addedOn)}
          </small>
          <label>
            <Bi id="parcelLabelField" />
            <input value={label} onChange={(e) => setLabel(e.target.value)} minLength={2} required />
          </label>
          <div>
            <Bi id="landTypeLabel" />
            <div className="land-type-row" role="radiogroup">
              <label className={`option-card${landType === 'MAGANI' ? ' selected' : ''}`}>
                <input type="radio" name={`edit-landType-${farm.id}`} checked={landType === 'MAGANI'} onChange={() => setLandType('MAGANI')} />
                <BiValue value={strings.landTypeMagani} />
              </label>
              <label className={`option-card${landType === 'MERAKA' ? ' selected' : ''}`}>
                <input type="radio" name={`edit-landType-${farm.id}`} checked={landType === 'MERAKA'} onChange={() => setLandType('MERAKA')} />
                <BiValue value={strings.landTypeMeraka} />
              </label>
            </div>
          </div>
          <LandLocationSelect value={location} onChange={setLocation} required={false} />
          <div>
            <Bi id="landSurveyNumberLabel" />
            <div className="survey-row">
              <input
                type="text"
                value={surveyUnknown ? '' : surveyNumber}
                disabled={surveyUnknown}
                onChange={(e) => setSurveyNumber(e.target.value)}
                placeholder={surveyUnknown ? strings.landSurveyUnknownLabel.te : '123/A'}
              />
              <label className="checkbox-label">
                <input type="checkbox" checked={surveyUnknown} onChange={(e) => setSurveyUnknown(e.target.checked)} />
                <BiValue value={strings.landSurveyUnknownLabel} />
              </label>
            </div>
            <BiValue value={strings.landSurveyHint} as="p" className="hint" />
          </div>
          <LandSizeInput value={sizeParts} onChange={setSizeParts} />
          <div>
            <Bi id="landSizeCropsLabel" />
            <CropChips crops={cropList} value={crops} onChange={setCrops} />
          </div>
          <CropDetailsFields crops={crops} known={cropList} value={details} onChange={setDetails} />
          <div className="button-row">
            <button type="submit" disabled={saving}>
              {saving ? <BiValue value={strings.savingParcel} /> : <Bi id="saveParcelButton" />}
            </button>
            <button type="button" className="secondary" onClick={() => setEditing(false)} disabled={saving}>
              <Bi id="cancelButton" />
            </button>
          </div>
        </form>
      ) : (
        <>
          <div className="label">
            {farm.landType === 'MAGANI' ? '🌾 ' : farm.landType === 'MERAKA' ? '🏜️ ' : '📍 '}
            {farm.label}
          </div>
          <div className="meta">
            {farm.address} · {formattedSize.en} ({formattedSize.te}) · {farm.primaryCrops.join(', ')}
          </div>
          {landTypeText && <div className="meta">{landTypeText}</div>}
          {(farm.surveyNumberUnknown || farm.surveyNumber) && (
            <div className="meta">
              {strings.landSurveyNumberLabel.en}:{' '}
              {farm.surveyNumberUnknown ? `${strings.landSurveyUnknownLabel.en} / ${strings.landSurveyUnknownLabel.te}` : farm.surveyNumber}
            </div>
          )}
          {farm.primaryCrops.map((name) => {
            const line = cropSummary(farm, name);
            return line === null ? null : (
              <div className="meta" key={name}>
                {name}: {line.en} / {line.te}
              </div>
            );
          })}
          <div className="meta">
            {strings.parcelAddedOn.en.replace('{date}', addedOn)} / {strings.parcelAddedOn.te.replace('{date}', addedOn)}
          </div>
          {farm.latitude != null && farm.longitude != null && (
            <a href={`https://www.google.com/maps?q=${farm.latitude},${farm.longitude}`} target="_blank" rel="noopener noreferrer" className="link-button">
              {strings.viewOnMapLink.en} / {strings.viewOnMapLink.te}
            </a>
          )}

          <div className="parcel-soil">
            <Bi id="parcelSoilHeading" as="strong" />
            {mine.length === 0 ? (
              <BiValue value={strings.parcelNoSoilTests} as="p" className="hint" />
            ) : (
              <ul className="plain-list">
                {mine.slice(0, 3).map((s) => {
                  const status = sampleStatusLabel(s.status);
                  return (
                    <li key={s.id}>
                      <Link to={`/soil-samples/${s.id}`} className="link-button">
                        {s.sampleCode}
                      </Link>{' '}
                      <small className="hint">
                        {status.en} / {status.te}
                      </small>
                      {s.status === 'REPORT_AVAILABLE' && s.reportUrl && (
                        <>
                          {' '}
                          <a href={s.reportUrl} target="_blank" rel="noopener noreferrer" className="link-button">
                            {strings.viewReportLink.en} / {strings.viewReportLink.te}
                          </a>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            {mine.length > 3 && (
              <Link to="/soil-samples" className="link-button">
                <Bi id="parcelAllSoilTests" />
              </Link>
            )}
            <div>
              <Link to={`/soil-samples?parcel=${farm.id}`} className="link-button">
                <Bi id="parcelRequestSoilTest" />
              </Link>
            </div>
          </div>

          <div className="button-row">
            <button type="button" className="secondary" onClick={startEdit}>
              <Bi id="parcelEditButton" />
            </button>
            <button type="button" className="secondary" onClick={() => onDelete(farm)} disabled={removing}>
              <Bi id="parcelDeleteButton" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
