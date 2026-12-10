import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateDriverDto {
  @IsString()
  @IsNotEmpty({ message: 'اسم السائق مطلوب' })
  @MaxLength(140)
  full_name!: string;

  @IsString()
  @IsNotEmpty({ message: 'رقم الهوية أو الإقامة مطلوب' })
  @MaxLength(40)
  national_id_iqama!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  nationality?: string;

  @IsOptional()
  @IsString()
  sponsorship_type?: string;

  @IsOptional()
  @IsString()
  assigned_partner_id?: string;

  @IsOptional()
  @IsString()
  assigned_partner_name?: string;

  @IsOptional()
  @IsString()
  scheme_type?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  base_salary?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  monthly_target_orders?: number;

  @IsOptional()
  @IsString()
  iban?: string;

  @IsOptional()
  @IsString()
  iqama_expiry_date?: string;

  @IsOptional()
  @IsString()
  license_expiry_date?: string;

  @IsOptional()
  @IsString()
  iqama_image_base64?: string;

  @IsOptional()
  @IsString()
  license_image_base64?: string;
}

export class BulkImportDriversDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateDriverDto)
  drivers!: CreateDriverDto[];
}

export class UpdateDriverDocumentsDto {
  @IsOptional()
  @IsString()
  iqama_expiry_date?: string;

  @IsOptional()
  @IsString()
  license_expiry_date?: string;

  @IsOptional()
  @IsString()
  iqama_image_base64?: string;

  @IsOptional()
  @IsString()
  license_image_base64?: string;
}
