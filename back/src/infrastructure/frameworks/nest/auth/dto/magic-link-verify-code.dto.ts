import { IsEmail, IsNotEmpty, Matches } from 'class-validator';

export class MagicLinkVerifyCodeDto {
  @IsEmail({}, { message: 'Veuillez renseigner une adresse email valide' })
  @IsNotEmpty({ message: 'L adresse email est requise' })
  email!: string;

  @Matches(/^\d{6}$/, {
    message: 'Le code de connexion doit contenir 6 chiffres',
  })
  @IsNotEmpty({ message: 'Le code de connexion est requis' })
  code!: string;
}

