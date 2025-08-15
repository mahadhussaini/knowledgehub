import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { InputType, Field } from '@nestjs/graphql';
import { NotificationType } from '../entities/notification.entity';

@InputType()
export class CreateNotificationDto {
  @Field(() => NotificationType)
  @IsEnum(NotificationType)
  type: NotificationType;

  @Field()
  @IsUUID()
  userId: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  actorId?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  title?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  message?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsString()
  entityType?: string;

  @Field({ nullable: true })
  @IsOptional()
  @IsUUID()
  entityId?: string;

  @Field({ nullable: true })
  @IsOptional()
  metadata?: any;
}