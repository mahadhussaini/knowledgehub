import { IsString, IsOptional, IsEnum, MinLength, MaxLength } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';
import { WorkspaceVisibility } from '../entities/workspace.entity';

@InputType()
export class CreateWorkspaceDto {
  @Field()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name: string;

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

  @Field(() => WorkspaceVisibility)
  @IsEnum(WorkspaceVisibility)
  visibility: WorkspaceVisibility;
} 