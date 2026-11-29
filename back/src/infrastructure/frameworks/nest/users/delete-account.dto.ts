import { IsNotEmpty, IsString } from 'class-validator';

export class DeleteAccountDto {
  @IsString({ message: 'Le mot de passe actuel est requis' })
  @IsNotEmpty({
    message: 'Le mot de passe actuel est requis pour supprimer le compte',
  })
  currentPassword!: string;
}

