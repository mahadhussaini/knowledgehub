import { Resolver, Query, Mutation, Args, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AiService } from './ai.service';

@Resolver()
@UseGuards(JwtAuthGuard)
export class AiResolver {
  constructor(private readonly aiService: AiService) {}

  @Mutation(() => [Number])
  async generateEmbedding(@Args('text') text: string): Promise<number[]> {
    return this.aiService.generateEmbedding(text);
  }

  @Mutation(() => Object)
  async suggestContent(
    @Args('title', { nullable: true }) title: string,
    @Args('content', { nullable: true }) content: string,
    @Args('type', { nullable: true }) type: string,
  ): Promise<any> {
    return this.aiService.suggestContent({ title, content, type });
  }

  @Mutation(() => String)
  async summarizeText(
    @Args('text') text: string,
    @Args('targetWords', { nullable: true }) targetWords?: number,
  ): Promise<string> {
    return this.aiService.summarizeText(text, targetWords || 120);
  }

  @Mutation(() => [String])
  async extractKeywords(
    @Args('text') text: string,
    @Args('numKeywords', { nullable: true }) numKeywords?: number,
  ): Promise<string[]> {
    return this.aiService.extractKeywords(text, numKeywords || 10);
  }

  @Mutation(() => String)
  async rewriteText(
    @Args('text') text: string,
    @Args('tone', { nullable: true }) tone?: string,
  ): Promise<string> {
    const normalizedTone = (tone as any) || 'concise';
    return this.aiService.rewriteText(text, normalizedTone);
  }

  @Mutation(() => String)
  async translateText(
    @Args('text') text: string,
    @Args('targetLanguage') targetLanguage: string,
  ): Promise<string> {
    return this.aiService.translateText(text, targetLanguage);
  }

  @Mutation(() => String)
  async aiChat(
    @Args('messages', { type: () => [Object] }) messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
  ): Promise<string> {
    return this.aiService.chat(messages);
  }
}