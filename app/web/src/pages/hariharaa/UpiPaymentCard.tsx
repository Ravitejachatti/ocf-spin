import { useState } from 'react';
import QRCode from 'react-qr-code';
import type { StartedPayment } from '../../api/hariharaa';
import { Bi, BiValue } from '../../i18n/Bi';
import { strings } from '../../i18n/strings';
import { periodText } from '../../membership/plans';

const BANK_DETAILS = {
  accountName: 'RUPINENI SAROJKAANTH',
  bankName: 'STATE BANK OF INDIA',
  accountNumber: '44807666885',
  ifsc: 'SBIN0012871',
};

// The payment QR — shown only to a logged-in customer, after they tap Pay, so every
// payment is tied to an account. The link is built by the backend (see upi-link.ts).
export function UpiPaymentCard({ payment }: { payment: Pick<StartedPayment, 'amountInr' | 'upiLink'> & { planName?: string | null; periodDays?: number } }) {
  const [copiedField, setCopiedField] = useState<'account' | 'ifsc' | null>(null);

  function copyValue(field: 'account' | 'ifsc', value: string) {
    navigator.clipboard?.writeText(value).catch(() => undefined);
    setCopiedField(field);
    window.setTimeout(() => setCopiedField((current) => (current === field ? null : current)), 1800);
  }

  return (
    <div>
      <div className="field-label">{payment.planName ? payment.planName : <Bi id="hariharaaPriceLabel" />}</div>
      <div>
        ₹{payment.amountInr.toFixed(2)}
        {payment.periodDays ? ` · ${periodText(payment.periodDays)}` : ''}
      </div>

      <div style={{ background: '#fff', padding: 16, width: 'fit-content', margin: '16px 0' }}>
        {/* level="Q" (~25% damage tolerance) — usually scanned off a phone or laptop
            screen rather than paper, where the library's default "L" is thin. */}
        <QRCode value={payment.upiLink} size={200} level="Q" />
      </div>
      <BiValue value={strings.hariharaaScanToPayHint} as="p" className="hint" />

      <div className="bank-details">
        <BiValue value={strings.hariharaaBankDetailsHeading} as="strong" />
        <div>
          <span className="hint">{strings.hariharaaBankAccountName.en} / {strings.hariharaaBankAccountName.te}: </span>
          <strong>{BANK_DETAILS.accountName}</strong>
        </div>
        <div>
          <span className="hint">{strings.hariharaaBankName.en} / {strings.hariharaaBankName.te}: </span>
          <strong>{BANK_DETAILS.bankName}</strong>
        </div>
        <div className="bank-details-row">
          <div>
            <span className="hint">{strings.hariharaaBankAccountNumber.en} / {strings.hariharaaBankAccountNumber.te}: </span>
            <strong>{BANK_DETAILS.accountNumber}</strong>
          </div>
          <button
            type="button"
            className="secondary bank-copy-btn"
            onClick={() => copyValue('account', BANK_DETAILS.accountNumber)}
          >
            {copiedField === 'account' ? `${strings.tempPasswordCopied.en} / ${strings.tempPasswordCopied.te}` : `${strings.tempPasswordCopy.en} / ${strings.tempPasswordCopy.te}`}
          </button>
        </div>
        <div className="bank-details-row">
          <div>
            <span className="hint">{strings.hariharaaBankIfsc.en} / {strings.hariharaaBankIfsc.te}: </span>
            <strong>{BANK_DETAILS.ifsc}</strong>
          </div>
          <button
            type="button"
            className="secondary bank-copy-btn"
            onClick={() => copyValue('ifsc', BANK_DETAILS.ifsc)}
          >
            {copiedField === 'ifsc' ? `${strings.tempPasswordCopied.en} / ${strings.tempPasswordCopied.te}` : `${strings.tempPasswordCopy.en} / ${strings.tempPasswordCopy.te}`}
          </button>
        </div>
      </div>
    </div>
  );
}
