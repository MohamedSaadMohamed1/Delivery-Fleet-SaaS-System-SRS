import {
  Body,
  Controller,
  Get,
  Post,
  Put,
  Req,
  Res,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import {
  LoginDto,
  RegisterCompanyDto,
  SwitchTenantModeDto,
} from './dto/auth.dto';
import {
  AuthenticatedUser,
  CurrentUser,
  Public,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('login')
  login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.authService.login(dto, res);
  }

  @Public()
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('register')
  register(
    @Body() dto: RegisterCompanyDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    return this.authService.registerCompany(dto, res);
  }

  @Public()
  @Post('refresh')
  refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.authService.refresh(req.cookies?.asateel_refresh_token, res);
  }

  @Public()
  @Post('logout')
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.authService.logout(req.cookies?.asateel_refresh_token, res);
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getMe(user);
  }

  @Roles('SUPER_ADMIN')
  @Put('tenant-mode')
  switchTenantMode(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SwitchTenantModeDto,
  ) {
    return this.authService.switchTenantMode(user, dto);
  }
}
