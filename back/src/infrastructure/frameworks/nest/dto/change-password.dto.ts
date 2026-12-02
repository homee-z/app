import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MinLength,
} from 'class-validator';

export class ChangePasswordDto {
  @IsString({ message: 'Le mot de passe actuel est requis' })
  @IsNotEmpty({ message: 'Le mot de passe actuel est requis' })
  currentPassword!: string;

  @IsString({ message: 'Le nouveau mot de passe doit être une chaîne' })
  @MinLength(12, {
    message: 'Le nouveau mot de passe doit comporter au moins 12 caractères',
  })
  @IsNotEmpty({ message: 'Le nouveau mot de passe est requis' })
  newPassword!: string;

  @IsOptional()
  @IsString()
  @Length(6, 6, {
    message: 'Le code 2FA doit comporter exactement 6 chiffres',
  })
  twoFactorCode?: string;
}

