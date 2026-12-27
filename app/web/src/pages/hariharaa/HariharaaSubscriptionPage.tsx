import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { ApiError } from '../../api/client';
import { claimPayment, getMySubscription, startPayment, type MySubscription, type StartedPayment } from '../../api/hariharaa';
import { Bi, BiValue } from '../../i18n/Bi';
import { strings, hariharaaSubscriptionStatusLabel } from '../../i18n/strings';
import { periodText, planTitle } from '../../membership/plans';
import { bilingualInvalidHandler, clearCustomValidity } from '../../i18n/validation';
import { TestimonialsGrid } from './TestimonialsGrid';
import { PostalAddressCard } from '../../components/PostalAddressCard';
import { getMe } from '../../api/admin';
import { UpiPaymentCard } from './UpiPaymentCard';
import { clearFirebaseRecaptcha, confirmFirebaseOtp, isFirebaseOtpEnabled, sendFirebaseOtp } from '../../lib/firebase';

// The customer's Pay page. Flow: see status -> "Pay now" (creates the payment, shows the
// QR) -> pay in any UPI app -> type the UTR -> "waiting for verification" -> an
// Administrator verifies it against the bank -> the shop unlocks. Abandoning at any
// point simply leaves them unpaid; they can come back to this page and continue.
export function HariharaaSubscriptionPage() {
  const { session, logout } = useAuth();
  const [status, setStatus] = useState<MySubscription | null>(null);
  const [payment, setPayment] = useState<StartedPayment | null>(null);
  const [planId, setPlanId] = useState('');
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // the member's postal address, asked for once at the first payment (optional)
  const [postalAddress, setPostalAddress] = useState<string | null>(null);
  const [mobileNumber, setMobileNumber] = useState<string | null>(null);
  const useFirebaseOtp = isFirebaseOtpEnabled();
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpBusy, setOtpBusy] = useState<'send' | 'verify' | null>(null);

  useEffect(() => {
    if (!session) return;
    getMySubscription(session.accessToken)
      .then((st) => {
        setStatus(st);
        setPlanId((current) => current || st?.plans[0]?.id || '');
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          logout();
          return;
        }
        setError(err instanceof ApiError ? err.message : `${strings.couldNotLoadHariharaaSubscription.en} / ${strings.couldNotLoadHariharaaSubscription.te}`);
      })
      .finally(() => setLoading(false));
    getMe(session.accessToken)
      .then((me) => {
        setPostalAddress(me.postalAddress ?? '');
        setMobileNumber(me.mobileNumber ?? null);
      })
      .catch(() => setPostalAddress(null));
    return () => clearFirebaseRecaptcha();
  }, [session, logout]);

  async function handleSendOtp() {
    if (!mobileNumber) return;
    setError(null);
    setOtpBusy('send');
    try {
      await sendFirebaseOtp(mobileNumber, 'sub-recaptcha-container');
      setOtpSent(true);
      setOtpVerified(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : `${strings.genericError.en} / ${strings.genericError.te}`);
    } finally {
      setOtpBusy(null);
    }
  }

  async function handleVerifyOtp() {
    if (otpCode.trim().length !== 6) return;
    setError(null);
    setOtpBusy('verify');
    try {
      await confirmFirebaseOtp(otpCode.trim());
      setOtpVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : `${strings.incorrectCodeError.en} / ${strings.incorrectCodeError.te}`);
    } finally {
      setOtpBusy(null);
    }
  }

  async function handleStart() {
    if (!session) return;
    setStarting(true);
    setError(null);
    try {
      setPayment(await startPayment(session.accessToken, planId || undefined));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `${strings.couldNotStartPayment.en} / ${strings.couldNotStartPayment.te}`);
    } finally {
      setStarting(false);
    }
  }

  async function handleClaim(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !payment) return;
    const formEl = event.currentTarget;
    const formData = new FormData(formEl);
    const utr = String(formData.get('utr') ?? '').trim();
    const teamCode = String(formData.get('teamCode') ?? '').trim();
    const typedNote = String(formData.get('note') ?? '').trim();
    if (useFirebaseOtp && !otpVerified) {
      setError(`${strings.hariharaaOtpRequiredError.en} / ${strings.hariharaaOtpRequiredError.te}`);
      return;
    }
    const note = [
      otpVerified ? 'Mobile OTP verified' : '',
      teamCode ? `Team code (OTP): ${teamCode}` : '',
      typedNote,
    ]
      .filter(Boolean)
      .join('\n');

    setSubmitting(true);
    setError(null);
    try {
      await claimPayment(session.accessToken, payment.paymentId, { utr, ...(note ? { note } : {}) });
      setPayment(null);
      // Re-read so the state comes from the server, not a guess made here.
      setStatus(await getMySubscription(session.accessToken));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `${strings.couldNotSubmitHariharaaClaim.en} / ${strings.couldNotSubmitHariharaaClaim.te}`);
    } finally {
      setSubmitting(false);
    }
  }

  const state = status?.state ?? 'NOT_PAID';
  const open = status ? !status.membershipRequired : false; // membership switched off by an Administrator
  const plans = status?.plans ?? [];
  const awaiting = state === 'AWAITING_VERIFICATION';
  const isRenewal = state === 'ACTIVE' || state === 'EXPIRED' || state === 'FREE';
  const daysLeft = status?.membershipRequired ? status.daysLeft : null;
  // Paying opens shortly before access ends; the server refuses earlier payments too.
  const renewalOpensOn = status?.renewalOpensOn ? new Date(status.renewalOpensOn) : null;
  const daysLeftText = (n: number) => (n === 1 ? strings.hariharaaDayLeftValue : { en: strings.hariharaaDaysLeftValue.en.replace('{n}', String(n)), te: strings.hariharaaDaysLeftValue.te.replace('{n}', String(n)) });
  const renewDueNotice =
    daysLeft === null
      ? null
      : daysLeft === 1
        ? strings.hariharaaRenewDueOneNotice
        : { en: strings.hariharaaRenewDueNotice.en.replace('{n}', String(daysLeft)), te: strings.hariharaaRenewDueNotice.te.replace('{n}', String(daysLeft)) };
  const opensNotice = renewalOpensOn
    ? (() => {
        const tpl = strings.hariharaaRenewOpensNotice;
        // an Indian calendar date, the same one the server uses in its own message
        const date = renewalOpensOn.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' });
        const window = String(status?.renewalWindowDays ?? 0);
        return { en: tpl.en.replace('{date}', date).replace('{window}', window), te: tpl.te.replace('{date}', date).replace('{window}', window) };
      })()
    : null;

  return (
    <>
      <div>
        <Bi id="hariharaaSubscriptionNavTitle" as="span" className="eyebrow" />
        <Bi id="hariharaaSubscriptionTitle" as="h1" />
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <BiValue value={strings.loading} as="p" className="hint" />
      ) : (
        <>
          <div className="card">
            {status?.userCode && (
              <div>
                <div className="field-label">
                  <Bi id="hariharaaYourIdLabel" />
                </div>
                <div>
                  <strong>{status.userCode}</strong>
                </div>
              </div>
            )}

            <div className="field-label">
              <Bi id="hariharaaStatusLabel" />
            </div>
            <BiValue value={hariharaaSubscriptionStatusLabel(state)} as="p" />

            {state === 'REJECTED' && status?.latestPayment?.rejectionReason && (
              <div>
                <div className="field-label">
                  <Bi id="hariharaaLastRejectionLabel" />
                </div>
                <div>{status.latestPayment.rejectionReason}</div>
              </div>
            )}

            {status?.activeUntil && (
              <div>
                <div className="field-label">
                  <Bi id={status.hasAccess ? (status.accessKind === 'FREE' ? 'hariharaaFreeUntilLabel' : 'hariharaaActiveUntilLabel') : 'hariharaaExpiredOnLabel'} />
                </div>
                <div>{new Date(status.activeUntil).toLocaleDateString()}</div>
                {status.freeNote && (
                  <div className="hint">
                    {strings.memberFreeReasonPrefix.en} {status.freeNote}
                  </div>
                )}
              </div>
            )}

            {daysLeft !== null && daysLeft > 0 && (
              <div>
                <div className="field-label">
                  <Bi id="hariharaaDaysLeftLabel" />
                </div>
                <BiValue value={daysLeftText(daysLeft)} as="div" />
              </div>
            )}
          </div>

          {open && <BiValue value={strings.membershipOpenNotice} as="p" className="hint" />}

          {!isRenewal && !awaiting && !open && postalAddress === '' && (
            <>
              <BiValue value={strings.postalAddressAtPaymentHint} as="p" className="hint" />
              <PostalAddressCard initial="" />
            </>
          )}

          {awaiting ? (
            <div className="card">
              <BiValue value={strings.hariharaaPayVerifyingNotice} as="p" />
            </div>
          ) : open ? null : (
            <div className="card">
              <Bi id={isRenewal ? 'hariharaaRenewHeading' : 'hariharaaPayHeading'} as="h2" />

              {opensNotice ? (
                <BiValue value={opensNotice} as="p" className="hint" />
              ) : !payment ? (
                <>
                  {renewDueNotice && <BiValue value={renewDueNotice} as="p" className="hint" />}
                  {plans.length === 0 ? (
                    <BiValue value={strings.noPlansAvailableNotice} as="p" className="hint" />
                  ) : (
                    <div className="option-list" role="radiogroup" aria-label={strings.choosePlanHeading.en}>
                      {plans.map((p) => (
                        <label className={`option-card${planId === p.id ? ' selected' : ''}`} key={p.id}>
                          <input type="radio" name="plan" checked={planId === p.id} onChange={() => setPlanId(p.id)} />
                          <span>
                            <span className="label">{planTitle(p)}</span>
                            <span>
                              <strong>₹{p.priceInr.toFixed(2)}</strong> · {periodText(p.periodDays)}
                            </span>
                            {p.description && <span className="hint">{p.description}</span>}
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                  <button type="button" onClick={handleStart} disabled={starting || plans.length === 0}>
                    {starting ? <BiValue value={strings.hariharaaStartingPayment} /> : <Bi id="hariharaaPayNowButton" />}
                  </button>
                </>
              ) : (
                <>
                  <UpiPaymentCard payment={payment} />
                  <BiValue value={strings.hariharaaPayThenSubmitHint} as="p" className="hint" />
                  {payment.userCode && <BiValue value={strings.hariharaaYourIdHint} as="p" className="hint" />}

                  <form onSubmit={handleClaim}>
                    <label>
                      <Bi id="hariharaaPaymentReferenceField" />
                      <input name="utr" required minLength={6} maxLength={40} onInvalid={bilingualInvalidHandler} onChange={clearCustomValidity} />
                    </label>
                    <BiValue value={strings.hariharaaPaymentReferenceHint} as="p" className="hint" />
                    {useFirebaseOtp && mobileNumber ? (
                      <div className="field-group">
                        <div className="field-label">
                          <Bi id="hariharaaOtpHeading" />
                        </div>
                        {otpVerified ? (
                          <div className="payment-strip" role="status">
                            ✅ <Bi id="hariharaaOtpVerifiedBadge" />
                          </div>
                        ) : (
                          <>
                            <div className="button-row">
                              <button type="button" className="secondary" onClick={handleSendOtp} disabled={otpBusy !== null}>
                                {otpBusy === 'send'
                                  ? <BiValue value={strings.hariharaaOtpSending} />
                                  : <Bi id={otpSent ? 'hariharaaOtpResendButton' : 'hariharaaOtpSendButton'} />}
                              </button>
                            </div>
                            {otpSent && (
                              <>
                                <p className="hint">
                                  {strings.hariharaaOtpSentHint.en.replace('{mobile}', mobileNumber)} / {strings.hariharaaOtpSentHint.te.replace('{mobile}', mobileNumber)}
                                </p>
                                <div className="button-row">
                                  <input
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    value={otpCode}
                                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    placeholder="6-digit OTP"
                                    aria-label={strings.otpCodeLabel.en}
                                  />
                                  <button type="button" onClick={handleVerifyOtp} disabled={otpBusy !== null || otpCode.length !== 6}>
                                    {otpBusy === 'verify' ? <BiValue value={strings.hariharaaOtpVerifying} /> : <Bi id="hariharaaOtpVerifyButton" />}
                                  </button>
                                </div>
                              </>
                            )}
                          </>
                        )}
                        <div id="sub-recaptcha-container" />
                      </div>
                    ) : (
                      <>
                        <label>
                          <Bi id="hariharaaTeamCodeField" />
                          <input
                            name="teamCode"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            placeholder="6-digit OTP"
                            onChange={clearCustomValidity}
                            onInvalid={bilingualInvalidHandler}
                          />
                        </label>
                        <Bi id="hariharaaTeamCodeHint" as="p" className="hint" />
                      </>
                    )}
                    <label>
                      <Bi id="hariharaaNoteField" />
                      <textarea name="note" rows={2} />
                    </label>
                    <button type="submit" disabled={submitting || (useFirebaseOtp && !!mobileNumber && !otpVerified)}>
                      {submitting ? <BiValue value={strings.hariharaaSubmittingClaim} /> : <Bi id="hariharaaSubmitClaimButton" />}
                    </button>
                  </form>
                </>
              )}
            </div>
          )}

          {!status?.hasAccess && <TestimonialsGrid />}
        </>
      )}

      {status?.hasAccess && (
        <Link to="/marketplace" className="link-button">
          {strings.backButton.en} / {strings.backButton.te}
        </Link>
      )}
    </>
  );
}
