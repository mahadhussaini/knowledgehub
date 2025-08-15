import { IsEmail } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';

@InputType()
export class AddMemberDto {
  @Field()
  @IsEmail()
  email: string;
} 