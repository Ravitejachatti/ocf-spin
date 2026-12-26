import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { bi } from '../../common/i18n';

const MAX_AUTH_AGE_SECONDS = 10 * 60;

// Lazily loads & initializes firebase-admin only when OTP_PROVIDER=firebase so
// local dev, CI tests (CJS Jest), and cold starts stay fast without Firebase creds.
@Injectable()
export class FirebaseAuthService {
  private initialized = false;

  constructor(private readonly config: ConfigService) {}

  private async ensureApp() {
    const { cert, getApps, initializeApp } = await import('firebase-admin/app');
    if (this.initialized || getApps().length > 0) {
      this.initialized = true;
      return;
    }
    const projectId = this.config.get<string>('FIREBASE_PROJECT_ID');
    const clientEmail = this.config.get<string>('FIREBASE_CLIENT_EMAIL');
    const rawKey = this.config.get<string>('FIREBASE_PRIVATE_KEY');
    if (!projectId || !clientEmail || !rawKey) {
      throw new ServiceUnavailableException(
        bi('Firebase OTP is not configured on the server', 'సర్వర్‌లో Firebase OTP కాన్ఫిగర్ చేయబడలేదు'),
      );
    }
    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: rawKey.replace(/\\n/g, '\n'),
      }),
    });
    this.initialized = true;
  }

  async verifyPhoneToken(idToken: string): Promise<string> {
    await this.ensureApp();
    const { getAuth } = await import('firebase-admin/auth');
    let decoded: DecodedIdToken;
    try {
      decoded = await getAuth().verifyIdToken(idToken);
    } catch {
      throw new UnauthorizedException(
        bi('Invalid or expired verification token', 'చెల్లని లేదా గడువు ముగిసిన ధృవీకరణ టోకెన్'),
      );
    }

    if (!decoded.phone_number) {
      throw new UnauthorizedException(
        bi('Verification token has no phone number', 'ధృవీకరణ టోకెన్‌లో ఫోన్ నంబర్ లేదు'),
      );
    }

    const ageSeconds = Math.floor(Date.now() / 1000) - (decoded.auth_time ?? 0);
    if (ageSeconds > MAX_AUTH_AGE_SECONDS) {
      throw new UnauthorizedException(
        bi('Verification expired — please verify your mobile number again', 'ధృవీకరణ గడువు ముగిసింది — దయచేసి మీ మొబైల్ నంబర్‌ను మళ్ళీ ధృవీకరించండి'),
      );
    }

    // Normalize +91XXXXXXXXXX -> 10-digit Indian mobile number
    return decoded.phone_number.replace(/^\+91/, '').replace(/\D/g, '');
  }
}
