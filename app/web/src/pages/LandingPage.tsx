import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FeeCaution } from '../components/FeeCaution';
import { Bi, BiValue } from '../i18n/Bi';
import { strings } from '../i18n/strings';

export function LandingPage() {
  const [understood, setUnderstood] = useState(false);
  return (
    <div>
      <section className="hero">
        <div className="hero-inner">
          <img className="hero-logo" src="/logo-512.webp" width="200" height="200" alt="" />
          <Bi id="brand" as="h1" />
          <BiValue value={strings.landingTagline} as="p" className="hero-tagline" />
          <div className="hero-actions">
            <div className="hero-choice">
              <BiValue value={strings.landingLoginCaption} as="p" className="hero-caption" />
              <Link to="/login">
                <button type="button">
                  <Bi id="loginButton" />
                </button>
              </Link>
            </div>
            <div className="hero-choice">
              <BiValue value={strings.landingRegisterCaption} as="p" className="hero-caption" />
              {understood ? (
                <Link to="/register">
                  <button type="button" className="secondary">
                    <Bi id="createAccountLink" />
                  </button>
                </Link>
              ) : (
                <button type="button" className="secondary" disabled>
                  <Bi id="createAccountLink" />
                </button>
              )}
            </div>
          </div>
          <FeeCaution checked={understood} onChange={setUnderstood} />
        </div>
      </section>

      <div className="landing-body">
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon" aria-hidden="true">🩺</div>
            <Bi id="landingFeature1Title" as="h2" />
            <BiValue value={strings.landingFeature1Desc} as="p" />
          </div>
          <div className="feature-card">
            <div className="feature-icon" aria-hidden="true">📚</div>
            <Bi id="landingFeature2Title" as="h2" />
            <BiValue value={strings.landingFeature2Desc} as="p" />
          </div>
          <div className="feature-card">
            <div className="feature-icon" aria-hidden="true">📍</div>
            <Bi id="landingFeature3Title" as="h2" />
            <BiValue value={strings.landingFeature3Desc} as="p" />
          </div>
        </div>
      </div>

      <div className="landing-footer">
        <BiValue value={strings.landingFooterNote} />
      </div>
    </div>
  );
}
