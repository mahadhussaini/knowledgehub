import { IsString, IsUUID } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class RemoveMemberDto {
  @Field()
  @IsString()
  @IsUUID()
  userId: string;
} 