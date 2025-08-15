import { IsString, IsOptional, IsEnum, IsUUID, MinLength, MaxLength } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';
import { CommentType } from '../entities/comment.entity';

@InputType()
export class CreateCommentDto {
  @Field()
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  content: string;

  @Field()
  @IsUUID()
  pageId: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  parentId?: string;

  @Field(() => CommentType)
  @IsEnum(CommentType)
  type: CommentType;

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