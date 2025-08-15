import { IsString, IsOptional, MinLength, MaxLength } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class UpdateCommentDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  excerpt?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  annotationData?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  metadata?: string;
} 