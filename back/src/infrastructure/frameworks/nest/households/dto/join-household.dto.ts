import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class JoinHouseholdDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code: string;
}
