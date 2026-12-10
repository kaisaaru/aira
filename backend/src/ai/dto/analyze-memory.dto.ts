import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class AnalyzeMemoryDto {
  @IsString({ message: 'rawText harus berupa teks' })
  @IsNotEmpty({ message: 'Teks catatan tidak boleh kosong' })
  @MinLength(5, { message: 'Teks catatan minimal 5 karakter' })
  @MaxLength(500, { message: 'Teks catatan maksimal 500 karakter' })
  rawText: string;
}
