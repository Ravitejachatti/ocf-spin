import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import { createFarm, deleteFarm, listFarms, type FarmLand, type LandType } from '../api/farms';
import { listMyCases, type Case } from '../api/cases';
import { listMySamples, type SoilSample } from '../api/soilLab';
import { listCrops, type Crop } from '../api/configuration';
import { PostalAddressCard } from '../components/PostalAddressCard';
import { getMe } from '../api/admin';
import { ParcelCard } from '../components/ParcelCard';
import { ListBar } from '../components/ListBar';
import { CropChips } from '../components/CropChips';
import { CropDetailsFields } from '../components/CropDetailsFields';
import { composeLocationAddress, LandLocationSelect, type LandLocationValue } from '../components/LandLocationSelect';
import { computeAcresDecimal, formatAcresAndCents, LandSizeInput, type LandSizeParts } from '../components/LandSizeInput';
import { cropDetailsPayload, type CropDetail } from '../lib/cropAge';
import { getAdviceForMe, type ForMeResult } from '../api/knowledge';
import { caseCategoryLabel } from '../i18n/strings';
import { Bi, BiValue, biInline } from '../i18n/Bi';
import { strings } from '../i18n/strings';
import { bilingualInvalidHandler, clearCustomValidity } from '../i18n/validation';

const PENDING_STATUSES = ['SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'EXPERT_WORKING', 'WAITING_FARMER', 'ANSWERED'];

// Charter Module 2's dashboard describes a CQRS-style read model
// aggregating six-plus modules under the low-bandwidth constraint (C3) —
// at this data volume (one farmer's own records), that's over-engineering;
// these are plain queries against the same endpoints the rest of the app
// already uses. Orders/notifications/recommended-products tiles are left
// out entirely rather than faked, since Marketplace and Notification don't
// exist yet.
export function DashboardPage() {
  const { session, logout } = useAuth();
  const [farms, setFarms] = useState<FarmLand[]>([]);
  const [cases, setCases] = useState<Case[]>([]);
  const [parcelSearch, setParcelSearch] = useState('');
  const [parcelSort, setParcelSort] = useState('newest');
  const [samples, setSamples] = useState<SoilSample[]>([]);
  const [cropList, setCropList] = useState<Crop[]>([]);
  const [newCrops, setNewCrops] = useState<string[]>([]);
  const [newDetails, setNewDetails] = useState<Record<string, CropDetail>>({});
  const [advice, setAdvice] = useState<ForMeResult | null>(null);
  // members who joined before the address was asked for are nudged to add it
  const [needsAddress, setNeedsAddress] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeNotice, setRemoveNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedParcelId, setSelectedParcelId] = useState<string | null>(null);
  const [newLandType, setNewLandType] = useState<LandType>('MAGANI');
  const [newLocation, setNewLocation] = useState<LandLocationValue>({ state: '', district: '', mandal: '', village: '' });
  const [newSurveyNumber, setNewSurveyNumber] = useState('');
  const [newSurveyUnknown, setNewSurveyUnknown] = useState(false);
  const [newSizeParts, setNewSizeParts] = useState<LandSizeParts>({ acres: '', cents: '', guntalu: '' });
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (!session) return;
    // The soil tests and the crop list only decorate the parcels: if either fails the dashboard still works.
    listMySamples(session.accessToken).then(setSamples).catch(() => undefined);
    listCrops(session.accessToken).then(setCropList).catch(() => undefined);
    getMe(session.accessToken).then((me) => setNeedsAddress(me.role === 'MEMBER' && !me.postalAddress)).catch(() => undefined);
    Promise.all([listFarms(session.accessToken), listMyCases(session.accessToken), getAdviceForMe(session.accessToken)])
      .then(([farmsResult, casesResult, adviceResult]) => {
        setFarms(farmsResult);
        setCases(casesResult);
        setAdvice(adviceResult);
      })
      .catch((err) => {
        // An expired/invalid token here isn't a "your farms failed to load"
        // problem — it's "you're not logged in anymore." Send the farmer
        // back to Login instead of stranding them on a broken dashboard.
        if (err instanceof ApiError && err.status === 401) {
          logout();
          return;
        }
        setError(err instanceof ApiError ? err.message : `${strings.couldNotLoadFarms.en} / ${strings.couldNotLoadFarms.te}`);
      })
      .finally(() => setLoading(false));
  }, [session, logout]);

  const shownFarms = useMemo(() => {
    const q = parcelSearch.trim().toLowerCase();
    const rows = farms.filter((f) => !q || [f.label, f.address, ...f.primaryCrops].some((t) => t.toLowerCase().includes(q)));
    return [...rows].sort((a, b) =>
      parcelSort === 'name' ? a.label.localeCompare(b.label) : parcelSort === 'size' ? b.landSizeAcres - a.landSizeAcres : parcelSort === 'oldest' ? a.createdAt.localeCompare(b.createdAt) : b.createdAt.localeCompare(a.createdAt),
    );
  }, [farms, parcelSearch, parcelSort]);

  const askedCount = cases.filter((c) => c.status !== 'DRAFT').length;
  const pendingCount = cases.filter((c) => PENDING_STATUSES.includes(c.status)).length;
  const closedCount = cases.filter((c) => c.status === 'CLOSED').length;

  async function handleRemoveFarm(farm: FarmLand) {
    if (!session) return;
    if (!window.confirm(`${strings.parcelDeleteConfirm.en.replace('{name}', farm.label)} / ${strings.parcelDeleteConfirm.te.replace('{name}', farm.label)}`)) return;
    setRemovingId(farm.id);
    setError(null);
    setRemoveNotice(null);
    try {
      const result = await deleteFarm(session.accessToken, farm.id);
      setFarms((prev) => prev.filter((f) => f.id !== farm.id));
      // advice is matched to the crops on the remaining parcels
      setAdvice(await getAdviceForMe(session.accessToken).catch(() => advice));
      setRemoveNotice(result.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `${strings.genericError.en} / ${strings.genericError.te}`);
    } finally {
      setRemovingId(null);
    }
  }

  async function handleAddFarm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session) return;
    const formEl = event.currentTarget;
    const formData = new FormData(formEl);
    const label = String(formData.get('label') ?? '').trim();
    const address = composeLocationAddress(newLocation);
    if (address.length < 5) {
      setError('Please select State, District, Mandal and Village / దయచేసి రాష్ట్రం, జిల్లా, మండలం మరియు గ్రామం ఎంచుకోండి');
      return;
    }
    const landSizeAcres = computeAcresDecimal(newSizeParts);
    if (landSizeAcres <= 0) {
      setError('Please enter a valid land size / దయచేసి సరైన భూమి పరిమాణం నమోదు చేయండి');
      return;
    }
    const primaryCrops = newCrops;
    if (primaryCrops.length === 0) {
      setError(`${strings.cropsRequired.en} / ${strings.cropsRequired.te}`);
      return;
    }

    const cropDetails = cropDetailsPayload(primaryCrops, newDetails);
    try {
      const farm = await createFarm(session.accessToken, {
        label,
        address,
        landSizeAcres,
        primaryCrops,
        landType: newLandType,
        state: newLocation.state,
        district: newLocation.district,
        mandal: newLocation.mandal,
        village: newLocation.village,
        surveyNumber: newSurveyUnknown ? undefined : newSurveyNumber.trim() || undefined,
        surveyNumberUnknown: newSurveyUnknown,
        ...(cropDetails.length > 0 ? { cropDetails } : {}),
        ...(coords ? { latitude: coords.latitude, longitude: coords.longitude } : {}),
      });
      setFarms((prev) => [farm, ...prev]);
      setSelectedParcelId(farm.id);
      setShowAddForm(false);
      setCoords(null);
      setNewLandType('MAGANI');
      setNewLocation({ state: '', district: '', mandal: '', village: '' });
      setNewSurveyNumber('');
      setNewSurveyUnknown(false);
      setNewSizeParts({ acres: '', cents: '', guntalu: '' });
      setNewCrops([]);
      setNewDetails({});
      formEl.reset();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `${strings.couldNotAddParcel.en} / ${strings.couldNotAddParcel.te}`);
    }
  }

  function handleUseLocation() {
    setError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({ latitude: position.coords.latitude, longitude: position.coords.longitude });
        setLocating(false);
      },
      () => {
        setError(`${strings.locationDeniedError.en} / ${strings.locationDeniedError.te}`);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  return (
    <>
      <div>
        <Bi id="dashboardEyebrow" as="span" className="eyebrow" />
        <Bi id="yourFarms" as="h1" />
      </div>

      {needsAddress && (
        <>
          <BiValue value={strings.updateProfileAddressNotice} as="p" className="hint" />
          <PostalAddressCard initial="" onSaved={(a) => setNeedsAddress(a === '')} />
        </>
      )}

      <div className="stat-row">
        <div className="stat-tile">
          <div className="value">{farms.length}</div>
          <BiValue value={strings.farmLandParcelsStat} as="div" className="label" />
        </div>
        <div className="stat-tile">
          <div className="value">{askedCount}</div>
          <BiValue value={strings.casesAskedStat} as="div" className="label" />
        </div>
        <div className="stat-tile">
          <div className="value">{pendingCount}</div>
          <BiValue value={strings.casesPendingStat} as="div" className="label" />
        </div>
        <div className="stat-tile">
          <div className="value">{closedCount}</div>
          <BiValue value={strings.casesClosedStat} as="div" className="label" />
        </div>
      </div>

      <Link to="/cases">
        <button type="button">
          <Bi id="reportProblemButton" />
        </button>
      </Link>

      <Link to="/knowledge">
        <button type="button" className="secondary">
          <Bi id="browseKnowledgeButton" />
        </button>
      </Link>

      {error && <div className="error-banner">{error}</div>}

      {advice && (advice.items.length > 0 || !advice.hasParcels) && (
        <div className="card">
          <Bi id="recentKnowledgeHeading" as="h2" />
          {advice.hasParcels ? (
            <BiValue value={strings.adviceForYourHint} as="p" className="hint" />
          ) : (
            <BiValue value={strings.adviceNoParcelsHint} as="p" className="hint" />
          )}
          {advice.items.map((a) => (
            <Link to={`/knowledge/${a.id}`} key={a.id} className="case-item advice-item">
              <div className="label">{a.title}</div>
              <div className="meta">
                {[a.crop?.name ?? a.cropName, a.category ? `${caseCategoryLabel(a.category.name).en} / ${caseCategoryLabel(a.category.name).te}` : null, a.publishedAt ? new Date(a.publishedAt).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : null]
                  .filter(Boolean)
                  .join(' · ')}
              </div>
              {a.why !== 'LATEST' && (
                <span className="priority-badge">
                  {a.why === 'YOUR_CASE' ? `${strings.adviceWhyYourCase.en} / ${strings.adviceWhyYourCase.te}` : `${strings.adviceWhyYourCrop.en} / ${strings.adviceWhyYourCrop.te}`}
                </span>
              )}
              <p className="advice-snippet">{a.expertSolution.length > 140 ? `${a.expertSolution.slice(0, 140)}…` : a.expertSolution}</p>
            </Link>
          ))}
        </div>
      )}

      {loading ? (
        <BiValue value={strings.loading} as="p" className="hint" />
      ) : (
        <div className="card">
          <div className="top-bar">
            <Bi id="farmLandParcelsHeading" as="h2" />
            <button type="button" className="secondary" onClick={() => setShowAddForm((v) => !v)}>
              {showAddForm ? <Bi id="cancelButton" /> : <Bi id={farms.length > 0 ? 'addAnotherLandButton' : 'addParcelButton'} />}
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleAddFarm}>
              <label>
                <Bi id="parcelLabelField" />
                <input
                  name="label"
                  placeholder={biInline('parcelLabelField')}
                  onChange={clearCustomValidity}
                  onInvalid={bilingualInvalidHandler}
                  required
                />
              </label>
              <div>
                <Bi id="landTypeLabel" />
                <div className="land-type-row" role="radiogroup">
                  <label className={`option-card${newLandType === 'MAGANI' ? ' selected' : ''}`}>
                    <input type="radio" name="landType" checked={newLandType === 'MAGANI'} onChange={() => setNewLandType('MAGANI')} />
                    <BiValue value={strings.landTypeMagani} />
                  </label>
                  <label className={`option-card${newLandType === 'MERAKA' ? ' selected' : ''}`}>
                    <input type="radio" name="landType" checked={newLandType === 'MERAKA'} onChange={() => setNewLandType('MERAKA')} />
                    <BiValue value={strings.landTypeMeraka} />
                  </label>
                </div>
              </div>
              <LandLocationSelect value={newLocation} onChange={setNewLocation} required />
              <div>
                <Bi id="landSurveyNumberLabel" />
                <div className="survey-row">
                  <input
                    type="text"
                    name="surveyNumber"
                    value={newSurveyUnknown ? '' : newSurveyNumber}
                    disabled={newSurveyUnknown}
                    onChange={(e) => setNewSurveyNumber(e.target.value)}
                    placeholder={newSurveyUnknown ? strings.landSurveyUnknownLabel.te : '123/A'}
                  />
                  <label className="checkbox-label">
                    <input type="checkbox" checked={newSurveyUnknown} onChange={(e) => setNewSurveyUnknown(e.target.checked)} />
                    <BiValue value={strings.landSurveyUnknownLabel} />
                  </label>
                </div>
                <BiValue value={strings.landSurveyHint} as="p" className="hint" />
              </div>
              {/* optional: the place is saved with the parcel and shown right here once captured */}
              <div className="location-row">
                {coords ? (
                  <>
                    <BiValue value={strings.locationCapturedNotice} as="p" className="hint" />
                    <p className="location-value">
                      <Bi id="locationCapturedLabel" />: <strong>{coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}</strong>
                    </p>
                    <button type="button" className="secondary" onClick={() => setCoords(null)}>
                      <Bi id="removeLocationButton" />
                    </button>
                  </>
                ) : (
                  <button type="button" className="secondary" onClick={handleUseLocation} disabled={locating}>
                    {locating ? <BiValue value={strings.locatingButton} /> : <Bi id="useLocationButton" />}
                  </button>
                )}
              </div>
              <BiValue value={strings.locationSharedHint} as="p" className="hint" />
              <LandSizeInput value={newSizeParts} onChange={setNewSizeParts} />
              <div>
                <Bi id="landSizeCropsLabel" />
                <CropChips crops={cropList} value={newCrops} onChange={setNewCrops} />
              </div>
              <CropDetailsFields crops={newCrops} known={cropList} value={newDetails} onChange={setNewDetails} />
              <button type="submit">
                <Bi id="saveParcelButton" />
              </button>
            </form>
          )}

          {removeNotice && (
            <div className="hint" role="status">
              {removeNotice}
            </div>
          )}
          {farms.length === 0 && !showAddForm && <BiValue value={strings.noParcelsYet} as="p" className="hint" />}

          {farms.length > 1 && (
            <ListBar
              search={parcelSearch}
              onSearch={setParcelSearch}
              sort={parcelSort}
              onSort={setParcelSort}
              sorts={[
                { value: 'newest', label: strings.sortNewestFirst },
                { value: 'oldest', label: strings.sortOldestFirst },
                { value: 'name', label: strings.sortNameAZ },
                { value: 'size', label: strings.sortLargestFirst },
              ]}
            />
          )}
          {farms.length > 0 && shownFarms.length === 0 && <BiValue value={strings.noMatchesNotice} as="p" className="hint" />}
          {shownFarms.length > 0 && (
            <div className="parcel-grid" role="list">
              {shownFarms.map((farm) => {
                const isSelected = selectedParcelId === farm.id;
                const formatted = formatAcresAndCents(farm.landSizeAcres);
                const icon = farm.landType === 'MAGANI' ? '🌾' : farm.landType === 'MERAKA' ? '🏜️' : '📍';
                return (
                  <button
                    type="button"
                    key={farm.id}
                    className={`parcel-tile${isSelected ? ' selected' : ''}`}
                    onClick={() => setSelectedParcelId((curr) => (curr === farm.id ? null : farm.id))}
                    aria-expanded={isSelected}
                  >
                    <span className="parcel-tile-icon" aria-hidden="true">
                      {icon}
                    </span>
                    <span className="parcel-tile-name">{farm.label}</span>
                    <span className="parcel-tile-meta">{formatted.en}</span>
                    {farm.landType && (
                      <span className="parcel-tile-badge">{farm.landType === 'MAGANI' ? 'మాగాణి' : 'మెట్ట'}</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
          {shownFarms
            .filter((farm) => farm.id === selectedParcelId)
            .map((farm) => (
              <ParcelCard
                key={farm.id}
                farm={farm}
                samples={samples.filter((x) => x.farmLandId === farm.id)}
                crops={cropList}
                removing={removingId === farm.id}
                onUpdated={(updated) => {
                  setFarms((prev) => prev.map((f) => (f.id === updated.id ? updated : f)));
                  // advice is matched to the crops on the parcels
                  if (session) void getAdviceForMe(session.accessToken).then(setAdvice).catch(() => undefined);
                }}
                onDelete={(target) => {
                  void handleRemoveFarm(target);
                  setSelectedParcelId((curr) => (curr === target.id ? null : curr));
                }}
              />
            ))}
        </div>
      )}
    </>
  );
}
