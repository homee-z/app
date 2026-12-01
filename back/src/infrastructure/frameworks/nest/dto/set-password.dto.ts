import { IsOptional, IsString, Length, MinLength } from 'class-validator';

export class SetPasswordDto {
  @IsString()
  @MinLength(12, {
    message: 'Le mot de passe doit contenir au moins 12 caractères',
  })
  newPassword: string;

  @IsOptional()
  @IsString()
  @Length(6, 6, { message: 'Le code 2FA doit contenir exactement 6 chiffres' })
  twoFactorCode?: string;
}

