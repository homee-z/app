import { IsNotEmpty, IsString } from 'class-validator';

export class UnlinkGoogleDto {
  @IsString()
  @IsNotEmpty({ message: 'Le mot de passe actuel est requis' })
  currentPassword: string;
}

