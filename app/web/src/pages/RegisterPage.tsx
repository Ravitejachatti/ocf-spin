import { limitMobile } from '../lib/mobile';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import { Bi, BiValue } from '../i18n/Bi';
import { strings, otpSentTo } from '../i18n/strings';
import { PasswordInput } from '../components/PasswordInput';
import { bilingualInvalidHandler, clearCustomValidity } from '../i18n/validation';
import { clearFirebaseRecaptcha, confirmFirebaseOtp, isFirebaseOtpEnabled, sendFirebaseOtp } from '../lib/firebase';

// Two steps only, per 01-Product/05-Target-Users.md — Ravi's journey has no
// patience for a long form: name/mobile/password, then a single OTP field.
// There is one account type (Member) — no role picker, no second entry point.
export function RegisterPage() {
  const { register, verifyRegistrationOtp, verifyRegistrationFirebaseOtp } = useAuth();
  const navigate = useNavigate();
  const useFirebaseOtp = isFirebaseOtpEnabled();

  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [name, setName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleDetailsSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await register(mobileNumber, password, name);
      if (useFirebaseOtp) {
        await sendFirebaseOtp(mobileNumber, 'recaptcha-container');
        setDevOtpHint(null);
      } else {
        setDevOtpHint(result.devOtp ?? null);
      }
      setStep('otp');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `${strings.genericError.en} / ${strings.genericError.te}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOtpSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (useFirebaseOtp) {
        const idToken = await confirmFirebaseOtp(otp);
        await verifyRegistrationFirebaseOtp(idToken);
      } else {
        await verifyRegistrationOtp(mobileNumber, otp);
      }
      // A brand-new member has not paid yet: go straight to the Pay page (they can still
      // browse and fill a cart afterwards; checkout and farm advice unlock on payment).
      navigate('/hariharaa/subscription');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : `${strings.incorrectCodeError.en} / ${strings.incorrectCodeError.te}`,
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (step === 'otp') {
    return (
      <div className="screen">
        <div>
          <Bi id="registerStep2" as="span" className="eyebrow" />
          <Bi id="enterCodeTitle" as="h1" />
        </div>
        <BiValue value={otpSentTo(mobileNumber)} as="p" className="hint" />
        {devOtpHint && (
          <div className="error-banner">
            <Bi id="devOtpPrefix" /> <strong>{devOtpHint}</strong>
          </div>
        )}
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleOtpSubmit}>
          <label>
            <Bi id="otpCodeLabel" />
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                setOtp(e.target.value);
                clearCustomValidity(e);
              }}
              onInvalid={bilingualInvalidHandler}
              required
            />
          </label>
          <button type="submit" disabled={submitting}>
            {submitting ? <BiValue value={strings.verifying} /> : <Bi id="verifyButton" />}
          </button>
          <button type="button" className="secondary" onClick={() => { clearFirebaseRecaptcha(); setStep('details'); }}>
            <Bi id="backButton" />
          </button>
        </form>
        <div id="recaptcha-container" />
      </div>
    );
  }

  return (
    <div className="screen">
      <div>
        <Bi id="registerStep1" as="span" className="eyebrow" />
        <Bi id="createAccountTitle" as="h1" />
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleDetailsSubmit}>
        <label>
          <Bi id="nameLabel" />
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              clearCustomValidity(e);
            }}
            onInvalid={bilingualInvalidHandler}
            required
          />
        </label>
        <label>
          <Bi id="mobileNumberLabel" />
          <input
            type="tel"
            inputMode="numeric"
            value={mobileNumber}
            onChange={(e) => {
              const cleaned = limitMobile(e.target.value);
              e.target.value = cleaned;
              setMobileNumber(cleaned);
              clearCustomValidity(e);
            }}
            onInvalid={bilingualInvalidHandler}
            placeholder="98765 43210"
            pattern="[6-9][0-9]{9}"
            maxLength={14}
            required
          />
        </label>
        <label>
          <Bi id="passwordLabel" />
          <PasswordInput
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearCustomValidity(e);
            }}
            onInvalid={bilingualInvalidHandler}
            required
          />
        </label>
        <div className="card fee-caution">
          <BiValue value={strings.registerPledgeTitle} as="strong" />
          <BiValue value={strings.registerPledgeText} as="p" />
          <label className="checkbox-label">
            <input type="checkbox" checked={understood} required onChange={(e) => setUnderstood(e.target.checked)} />
            <BiValue value={strings.registerPledgeTick} />
          </label>
        </div>
        <button type="submit" disabled={submitting || !understood}>
          {submitting ? <BiValue value={strings.creating} /> : <Bi id="sendCodeButton" />}
        </button>
      </form>

      <p className="hint">
        <BiValue value={strings.alreadyRegistered} />{' '}
        <Link to="/login" className="link-button">
          <Bi id="loginLink" />
        </Link>
      </p>
      <div id="recaptcha-container" />
    </div>
  );
}
