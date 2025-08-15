import { IsString, IsOptional, IsEnum, IsUUID, MinLength, MaxLength } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';
import { PageType } from '../entities/page.entity';

@InputType()
export class CreatePageDto {
  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title: string;

  @Field()
  @IsUUID()
  workspaceId: string;

  @Field()
  @IsString()
  @MinLength(1)
  content: string;

  @Field(() => PageType)
  @IsEnum(PageType)
  type: PageType;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  excerpt?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  metadata?: string;
} 