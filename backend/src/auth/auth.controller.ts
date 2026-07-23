import { Controller, Post, Body, Get, UseGuards, Request } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private svc: AuthService) {}

  /** POST /api/auth/login */
  @Post('login')
  login(@Body() dto: LoginDto) {
    return this.svc.login(dto);
  }

  /** GET /api/auth/me — Perfil del usuario autenticado */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Request() req) {
    const { password, ...user } = req.user;
    return user;
  }
}
