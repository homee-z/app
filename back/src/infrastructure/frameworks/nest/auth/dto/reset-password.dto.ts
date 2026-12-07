import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ResetPasswordDto {
  @IsString({ message: 'Le token est requis' })
  @IsNotEmpty({ message: 'Le token est requis' })
  token!: string;

  @IsString({ message: 'Le mot de passe doit être une chaîne' })
  @MinLength(12, { message: 'Le mot de passe doit comporter au moins 12 caractères' })
  @IsNotEmpty({ message: 'Le mot de passe est requis' })
  password!: string;
}

