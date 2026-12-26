import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterDeviceTokenDto {
  @IsString()
  @MinLength(10)
  @MaxLength(512)
  token!: string;

  @IsIn(['android', 'ios', 'web'])
  platform!: 'android' | 'ios' | 'web';
}

export class RemoveDeviceTokenDto {
  @IsString()
  @MinLength(10)
  @MaxLength(512)
  token!: string;
}
