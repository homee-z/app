import { IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';

export class AuthenticateTwoFactorDto {
  @IsOptional()
  @IsString()
  tempToken?: string;

  @IsString()
  @IsNotEmpty({ message: 'Le code à 6 chiffres est requis' })
  @Length(6, 6, { message: 'Le code doit comporter exactement 6 chiffres' })
  code: string;
}

