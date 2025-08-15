import { Resolver, Mutation, Args, Query, Context } from '@nestjs/graphql';
import { UseGuards } from '@nestjs/common';

import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthResponse } from './interfaces/auth-response.interface';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { User } from '../users/entities/user.entity';

@Resolver()
export class AuthResolver {
  constructor(private readonly authService: AuthService) {}

  @Mutation(() => AuthResponse)
  async login(@Args('input') loginDto: LoginDto): Promise<AuthResponse> {
    return this.authService.login(loginDto);
  }

  @Mutation(() => AuthResponse)
  async register(@Args('input') registerDto: RegisterDto): Promise<AuthResponse> {
    return this.authService.register(registerDto);
  }

  @Mutation(() => AuthResponse)
  @UseGuards(JwtAuthGuard)
  async refreshToken(@Context() context): Promise<AuthResponse> {
    return this.authService.refreshToken(context.req.user.id);
  }

  @Mutation(() => String)
  @UseGuards(JwtAuthGuard)
  async changePassword(
    @Context() context,
    @Args('input') changePasswordDto: ChangePasswordDto,
  ): Promise<string> {
    const { currentPassword, newPassword } = changePasswordDto;
    await this.authService.changePassword(context.req.user.id, currentPassword, newPassword);
    return 'Password changed successfully';
  }

  @Mutation(() => String)
  async forgotPassword(@Args('input') forgotPasswordDto: ForgotPasswordDto): Promise<string> {
    await this.authService.forgotPassword(forgotPasswordDto.email);
    return 'If the email exists, a password reset link has been sent';
  }

  @Mutation(() => String)
  async resetPassword(@Args('input') resetPasswordDto: ResetPasswordDto): Promise<string> {
    const { token, newPassword } = resetPasswordDto;
    await this.authService.resetPassword(token, newPassword);
    return 'Password reset successfully';
  }

  @Mutation(() => String)
  async verifyEmail(@Args('token') token: string): Promise<string> {
    await this.authService.verifyEmail(token);
    return 'Email verified successfully';
  }

  @Query(() => User)
  @UseGuards(JwtAuthGuard)
  async me(@Context() context): Promise<User> {
    return context.req.user;
  }

  @Mutation(() => String)
  @UseGuards(JwtAuthGuard)
  async logout(): Promise<string> {
    return 'Logged out successfully';
  }
} 