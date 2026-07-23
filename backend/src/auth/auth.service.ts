import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Usuario } from './usuario.entity';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario)
    private usersRepo: Repository<Usuario>,
    private jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.usersRepo.findOneBy({ email: dto.email, activo: true });

    if (!user || !(await bcrypt.compare(dto.password, user.password))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const payload = {
      sub:   user.id,
      email: user.email,
      rol:   user.rol,
      nombre: user.nombre,
    };

    const userPayload = {
      id:         user.id,
      nombre:     user.nombre,
      email:      user.email,
      rol:        user.rol,
      hermana_id: user.hermana_id,
      activo:     user.activo,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user:         userPayload,
      usuario:      userPayload,
    };
  }

  async validateUser(payload: any): Promise<Usuario> {
    return this.usersRepo.findOneBy({ id: payload.sub, activo: true });
  }
}
