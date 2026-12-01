import { IsNotEmpty, IsString, Length } from 'class-validator';

export class DisableTwoFactorDto {
  @IsString()
  @IsNotEmpty({ message: 'Le code de confirmation est requis' })
  @Length(6, 6, { message: 'Le code doit comporter exactement 6 chiffres' })
  code: string;
}

