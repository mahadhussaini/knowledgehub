import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

@Injectable()
export class AiService {
  private client: OpenAI;
  private readonly chatModel: string;
  private readonly embeddingModel: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      throw new BadRequestException('OPENAI_API_KEY is not configured');
    }

    this.client = new OpenAI({ apiKey });
    this.chatModel = this.configService.get<string>('OPENAI_CHAT_MODEL', 'gpt-4o-mini');
    this.embeddingModel = this.configService.get<string>('OPENAI_EMBEDDING_MODEL', 'text-embedding-3-small');
  }

  async generateEmbedding(text: string): Promise<number[]> {
    if (!text || text.trim().length === 0) {
      throw new BadRequestException('Text is required for embeddings');
    }

    const response = await this.client.embeddings.create({
      model: this.embeddingModel,
      input: text,
    });

    return response.data?.[0]?.embedding || [];
  }

  async generateSearchSuggestions(query: string): Promise<string[]> {
    const prompt = `You are a helpful search assistant. Suggest 5 alternative search queries for: "${query}". Return them as a simple bullet list without numbering.`;

    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: 'You are a concise assistant.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 150,
    });

    const text = response.choices?.[0]?.message?.content || '';
    const suggestions = text
      .split('\n')
      .map(s => s.replace(/^[-*]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, 5);

    return suggestions;
  }

  async suggestContent(input: { title?: string; content?: string; type?: string }): Promise<{ outline: string[]; suggestions: string[]; tags: string[] }> {
    const { title = '', content = '', type = 'Document' } = input;

    const prompt = `Given the following ${type} content, generate:\n1) A concise outline (5-8 bullet points)\n2) 5 improvement suggestions\n3) 8 short, SEO-friendly tags\n\nTitle: ${title}\nContent:\n${content}`;

    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: 'You help users improve knowledge base content.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.6,
      max_tokens: 600,
    });

    const text = response.choices?.[0]?.message?.content || '';
    const sections = text.split(/\n\s*\n/);

    const parseList = (segment: string): string[] =>
      segment
        .split('\n')
        .map(l => l.replace(/^\d+\.|[-*]\s*/,'').trim())
        .filter(Boolean);

    const outline = parseList(sections[0] || '');
    const suggestions = parseList(sections[1] || '');
    const tags = parseList(sections[2] || '').map(t => t.replace(/^#/, '')).slice(0, 8);

    return { outline, suggestions, tags };
  }

  async summarizeText(text: string, targetWords = 120): Promise<string> {
    const prompt = `Summarize the following content in about ${targetWords} words, focusing on key points and clarity.\n\n${text}`;

    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: 'You write clear, accurate summaries.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.4,
      max_tokens: 300,
    });

    return response.choices?.[0]?.message?.content?.trim() || '';
  }

  async extractKeywords(text: string, numKeywords = 10): Promise<string[]> {
    const prompt = `Extract ${numKeywords} concise keywords or key phrases from the following text. Return as a comma-separated list.\n\n${text}`;

    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: 'You extract precise keywords.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 150,
    });

    const textOut = response.choices?.[0]?.message?.content || '';
    return textOut
      .split(/,|\n/)
      .map(k => k.replace(/^[-*]\s*/, '').trim())
      .filter(Boolean)
      .slice(0, numKeywords);
  }

  async rewriteText(text: string, tone: 'concise' | 'formal' | 'casual' | 'professional' = 'concise'): Promise<string> {
    const prompt = `Rewrite the following text in a ${tone} tone, keeping the meaning and improving clarity:\n\n${text}`;

    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: 'You rewrite text preserving meaning and improving clarity.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.5,
      max_tokens: 400,
    });

    return response.choices?.[0]?.message?.content?.trim() || '';
  }

  async translateText(text: string, targetLanguage: string): Promise<string> {
    const prompt = `Translate the following text to ${targetLanguage} while preserving technical meaning:\n\n${text}`;

    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages: [
        { role: 'system', content: 'You translate precisely with correct terminology.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      max_tokens: 400,
    });

    return response.choices?.[0]?.message?.content?.trim() || '';
  }

  async chat(messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>): Promise<string> {
    const response = await this.client.chat.completions.create({
      model: this.chatModel,
      messages,
      temperature: 0.6,
      max_tokens: 600,
    });

    return response.choices?.[0]?.message?.content?.trim() || '';
  }
}