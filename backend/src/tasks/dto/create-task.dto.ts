import {
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { VALID, type Priority } from '../../ai/ai.utils.js';

export class CreateTaskDto {
  @IsString()
  @MinLength(3, { message: 'Judul task minimal 3 karakter' })
  @MaxLength(200, { message: 'Judul task maksimal 200 karakter' })
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Deskripsi maksimal 500 karakter' })
  description?: string;

  @IsOptional()
  @IsString()
  @IsIn(VALID, { message: 'Prioritas harus salah satu dari: low, medium, high' })
  priority?: Priority;
}
