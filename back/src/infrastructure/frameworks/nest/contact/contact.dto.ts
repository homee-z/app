import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export const CONTACT_SUBJECTS = [
  'Question générale',
  'Aide sur mon foyer',
  'Données personnelles et RGPD',
  'Suggestion ou remarque',
] as const;

export class ContactMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string;

  @IsEmail()
  @MaxLength(255)
  email!: string;

  @IsString()
  @IsIn(CONTACT_SUBJECTS)
  subject!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(1500)
  message!: string;

  // Champ honeypot anti-bot : doit rester vide pour un utilisateur humain.
  @IsOptional()
  @IsString()
  @MaxLength(200)
  website?: string;
}

