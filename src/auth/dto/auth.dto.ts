import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'يرجى إدخال بريد إلكتروني صحيح' })
  email!: string;

  @IsString({ message: 'كلمة المرور مطلوبة' })
  @MinLength(6, { message: 'كلمة المرور يجب أن لا تقل عن 6 أحرف' })
  password!: string;
}

export class RegisterCompanyDto {
  @IsString()
  @IsNotEmpty({ message: 'اسم الشركة الرسمي مطلوب' })
  @MaxLength(160)
  company_name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  brand_short?: string;

  @IsIn(['DIRECT_FLEET', 'BROKERS_ONLY', 'HYBRID'], {
    message: 'نمط التشغيل يجب أن يكون DIRECT_FLEET أو BROKERS_ONLY أو HYBRID',
  })
  operating_mode!: 'DIRECT_FLEET' | 'BROKERS_ONLY' | 'HYBRID';

  @IsOptional()
  @IsString()
  @MaxLength(40)
  commercial_reg?: string;

  @IsString()
  @IsNotEmpty({ message: 'اسم المدير التنفيذي مطلوب' })
  @MaxLength(120)
  admin_name!: string;

  @IsEmail({}, { message: 'البريد الإلكتروني الرسمي غير صالح' })
  admin_email!: string;

  @IsString()
  @MinLength(8, { message: 'كلمة المرور يجب أن لا تقل عن 8 أحرف' })
  @MaxLength(128)
  password!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  admin_phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  slug_code?: string;
}

export class SwitchTenantModeDto {
  @IsIn(['DIRECT_FLEET', 'BROKERS_ONLY', 'HYBRID'])
  operating_mode!: 'DIRECT_FLEET' | 'BROKERS_ONLY' | 'HYBRID';
}
