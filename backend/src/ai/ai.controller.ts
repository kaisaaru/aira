import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from '../auth/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { AnalyzeMemoryDto } from './dto/analyze-memory.dto.js';
import { ChatDto } from './dto/chat.dto.js';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('analyze-memory')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  analyzeMemory(@Body() dto: AnalyzeMemoryDto) {
    return this.aiService.analyzeMemory(dto);
  }

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  chat(@Body() dto: ChatDto, @Req() req: AuthenticatedRequest) {
    return this.aiService.chat(dto, req.user?.name);
  }
}
