import { IsEnum, IsString, MinLength } from 'class-validator';
import { OtpPurpose } from '@prisma/client';

export class VerifyFirebaseOtpDto {
  @IsString()
  @MinLength(20)
  firebaseIdToken!: string;

  @IsEnum(OtpPurpose)
  purpose!: OtpPurpose;
}
