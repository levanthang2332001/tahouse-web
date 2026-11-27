import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

/** Id dùng trên URL (?cat=...) và slug danh mục/hãng: chữ, số, gạch ngang */
const MENU_SLUG_REGEX = /^[A-Za-z0-9][A-Za-z0-9-]{0,79}$/;
const MENU_SLUG_MESSAGE = 'chỉ gồm chữ không dấu, số và dấu gạch ngang (tối đa 80 ký tự)';

export class ProductMenuItemDto {
  @ApiProperty({ example: 'ket-kassler', description: 'Giá trị ?cat= trên trang /products' })
  @IsString()
  @Matches(MENU_SLUG_REGEX, { message: `id mục menu ${MENU_SLUG_MESSAGE}` })
  id: string;

  @ApiProperty({ example: 'Két Kassler' })
  @IsString()
  @MaxLength(80)
  @Matches(/\S/, { message: 'Tên mục menu không được để trống' })
  name: string;

  @ApiPropertyOptional({ example: 'vault' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;

  @ApiProperty({
    type: [String],
    example: ['ket-sat'],
    description: 'Slug danh mục hoặc danh mục con; sản phẩm khớp bất kỳ slug nào sẽ thuộc mục này',
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'Mỗi mục menu cần ít nhất 1 danh mục' })
  @ArrayMaxSize(50)
  @IsString({ each: true })
  @Matches(MENU_SLUG_REGEX, { each: true, message: `slug danh mục ${MENU_SLUG_MESSAGE}` })
  categories: string[];

  @ApiPropertyOptional({ example: 'kassler', description: 'Chỉ lấy sản phẩm của hãng này' })
  @IsOptional()
  @IsString()
  @Matches(MENU_SLUG_REGEX, { message: `slug hãng ${MENU_SLUG_MESSAGE}` })
  brand?: string;
}

export class ProductMenuSectionDto {
  @ApiProperty({ example: 'Smart', description: 'Giá trị ?cat= khi bấm tiêu đề nhóm' })
  @IsString()
  @Matches(MENU_SLUG_REGEX, { message: `id nhóm menu ${MENU_SLUG_MESSAGE}` })
  id: string;

  @ApiProperty({ example: 'KÉT SẮT THÔNG MINH' })
  @IsString()
  @MaxLength(80)
  @Matches(/\S/, { message: 'Tên nhóm menu không được để trống' })
  title: string;

  @ApiPropertyOptional({ example: 'vault' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  icon?: string;

  @ApiProperty({ type: [ProductMenuItemDto] })
  @IsArray()
  @ArrayMaxSize(80)
  @ValidateNested({ each: true })
  @Type(() => ProductMenuItemDto)
  items: ProductMenuItemDto[];
}

export class ProductMenuDto {
  @ApiProperty({ type: [ProductMenuSectionDto] })
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => ProductMenuSectionDto)
  sections: ProductMenuSectionDto[];

  @ApiProperty({
    example: true,
    description: 'Tự hiện nhóm cuối cho các danh mục có sản phẩm nhưng chưa được xếp vào menu',
  })
  @IsBoolean()
  showUnassigned: boolean;

  @ApiProperty({ example: 'DANH MỤC MỚI' })
  @IsString()
  @MaxLength(80)
  unassignedTitle: string;
}
