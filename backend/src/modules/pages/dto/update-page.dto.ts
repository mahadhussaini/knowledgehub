import { IsString, IsOptional, IsEnum, MinLength, MaxLength } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';
import { PageType } from '../entities/page.entity';

@InputType()
export class UpdatePageDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  content?: string;

  @Field(() => PageType, { nullable: true })
  @IsOptional()
  @IsEnum(PageType)
  type?: PageType;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  excerpt?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  metadata?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  slug?: string;
} 