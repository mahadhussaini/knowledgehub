import { Controller, Post, Body, UseGuards, HttpCode, HttpStatus, Request } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AiService } from './ai.service';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('embed')
  @HttpCode(HttpStatus.OK)
  async embed(@Body() body: { text: string }): Promise<{ embedding: number[] }> {
    const embedding = await this.aiService.generateEmbedding(body.text);
    return { embedding };
  }

  @Post('suggest')
  @HttpCode(HttpStatus.OK)
  async suggest(@Body() body: { title?: string; content?: string; type?: string }): Promise<any> {
    return this.aiService.suggestContent(body);
  }

  @Post('summarize')
  @HttpCode(HttpStatus.OK)
  async summarize(@Body() body: { text: string; targetWords?: number }): Promise<{ summary: string }> {
    const summary = await this.aiService.summarizeText(body.text, body.targetWords || 120);
    return { summary };
  }

  @Post('keywords')
  @HttpCode(HttpStatus.OK)
  async keywords(@Body() body: { text: string; numKeywords?: number }): Promise<{ keywords: string[] }> {
    const keywords = await this.aiService.extractKeywords(body.text, body.numKeywords || 10);
    return { keywords };
  }

  @Post('rewrite')
  @HttpCode(HttpStatus.OK)
  async rewrite(@Body() body: { text: string; tone?: 'concise' | 'formal' | 'casual' | 'professional' }): Promise<{ text: string }> {
    const rewritten = await this.aiService.rewriteText(body.text, body.tone || 'concise');
    return { text: rewritten };
  }

  @Post('translate')
  @HttpCode(HttpStatus.OK)
  async translate(@Body() body: { text: string; targetLanguage: string }): Promise<{ text: string }> {
    const translated = await this.aiService.translateText(body.text, body.targetLanguage);
    return { text: translated };
  }

  @Post('chat')
  @HttpCode(HttpStatus.OK)
  async chat(
    @Body() body: { messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> },
    @Request() req,
  ): Promise<{ reply: string }> {
    const reply = await this.aiService.chat(body.messages);
    return { reply };
  }
}