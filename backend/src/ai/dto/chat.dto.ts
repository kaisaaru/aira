import {
  IsArray,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ChatHistoryItemDto {
  @IsString()
  @IsIn(['user', 'aira'])
  role: 'user' | 'aira';

  @IsString()
  @MaxLength(500)
  text: string;
}

export class ChatDto {
  @IsString({ message: 'Pesan harus berupa teks' })
  @IsNotEmpty({ message: 'Pesan tidak boleh kosong' })
  @MaxLength(500, { message: 'Pesan maksimal 500 karakter' })
  message: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ChatHistoryItemDto)
  history?: ChatHistoryItemDto[];
}
