import { IsString, IsOptional, IsArray, IsNumber, IsObject, MinLength, Min, Max } from 'class-validator';
import { InputType, Field, Int } from '@nestjs/graphql';

@InputType()
export class SearchDto {
  @Field()
  @IsString()
  @MinLength(1)
  query: string;

  @Field(() => [String], { nullable: true })
  @IsOptional()
  @IsArray()
  types?: string[];

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  workspaceId?: string;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number;

  @Field(() => Int, { nullable: true })
  @IsOptional()
  @IsNumber()
  @Min(0)
  offset?: number;

  @Field({ nullable: true })
  @IsOptional()
  @IsObject()
  filters?: any;
} 