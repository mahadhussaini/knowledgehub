import { IsString, IsOptional, IsEnum, MinLength, MaxLength } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';
import { WorkspaceVisibility } from '../entities/workspace.entity';

@InputType()
export class UpdateWorkspaceDto {
  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  logo?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  banner?: string;

  @Field(() => WorkspaceVisibility, { nullable: true })
  @IsOptional()
  @IsEnum(WorkspaceVisibility)
  visibility?: WorkspaceVisibility;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  slug?: string;
} 