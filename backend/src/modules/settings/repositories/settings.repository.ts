import { Injectable, Inject } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { D1_DATABASE } from '@/database/d1.constants';
import type { D1Database } from '@/database/d1.client';
import {
  storeSettings,
  StoreSettings,
  NewStoreSettings,
} from '../schemas/settings.schema';
import {
  StoreSettingsResponseDto,
  DEFAULT_STORE_SETTINGS,
} from '../dto/store-settings-response.dto';
import { UpdateStoreSettingsDto } from '../dto/update-store-settings.dto';

@Injectable()
export class SettingsRepository {
  constructor(@Inject(D1_DATABASE) private readonly db: D1Database) {}

  /**
   * Lấy cấu hình hệ thống & thông tin cửa hàng
   */
  async getSettings(): Promise<StoreSettingsResponseDto> {
    try {
      const row = await this.db.query.storeSettings?.findFirst?.({
        where: eq(storeSettings.id, 'default'),
      });

      if (row) {
        return StoreSettingsResponseDto.fromEntity(row);
      }

      // Nếu chưa có, tự động tạo cấu hình khởi tạo mặc định
      const now = new Date();
      const initialData: NewStoreSettings = {
        id: 'default',
        storeName: DEFAULT_STORE_SETTINGS.storeName,
        slogan: DEFAULT_STORE_SETTINGS.slogan,
        socialLinks: DEFAULT_STORE_SETTINGS.socialLinks,
        phoneNumbers: DEFAULT_STORE_SETTINGS.phoneNumbers,
        emails: DEFAULT_STORE_SETTINGS.emails,
        addresses: DEFAULT_STORE_SETTINGS.addresses,
        openingHours: DEFAULT_STORE_SETTINGS.openingHours,
        metadata: {
          ...DEFAULT_STORE_SETTINGS.metadata,
          heroBanners: DEFAULT_STORE_SETTINGS.heroBanners,
          storeImages: DEFAULT_STORE_SETTINGS.storeImages,
          promoBanners: DEFAULT_STORE_SETTINGS.promoBanners,
        },
        createdAt: now,
        updatedAt: now,
      };

      try {
        await this.db.insert(storeSettings).values(initialData);
      } catch {
        // Bỏ qua lỗi insert nếu database ở chế độ read-only hoặc mock
      }

      return StoreSettingsResponseDto.fromEntity(initialData as unknown as StoreSettings);
    } catch {
      // Trường hợp bảng chưa khởi tạo hoặc đang test không có DB, fallback về default an toàn
      return StoreSettingsResponseDto.fromEntity(DEFAULT_STORE_SETTINGS as unknown as StoreSettings);
    }
  }

  /**
   * Cập nhật cấu hình hệ thống bởi Admin
   */
  async updateSettings(dto: UpdateStoreSettingsDto): Promise<StoreSettingsResponseDto> {
    const existing = await this.db.query.storeSettings?.findFirst?.({
      where: eq(storeSettings.id, 'default'),
    });

    const now = new Date();

    if (existing) {
      const updateData: Partial<NewStoreSettings> = {
        updatedAt: now,
      };

      if (dto.storeName !== undefined) updateData.storeName = dto.storeName;
      if (dto.slogan !== undefined) updateData.slogan = dto.slogan;
      if (dto.socialLinks !== undefined) updateData.socialLinks = dto.socialLinks;
      if (dto.phoneNumbers !== undefined) updateData.phoneNumbers = dto.phoneNumbers;
      if (dto.emails !== undefined) updateData.emails = dto.emails;
      if (dto.addresses !== undefined) updateData.addresses = dto.addresses;
      if (dto.openingHours !== undefined) updateData.openingHours = dto.openingHours;
      if (
        dto.metadata !== undefined ||
        dto.heroBanners !== undefined ||
        dto.storeImages !== undefined ||
        dto.promoBanners !== undefined ||
        dto.productMenu !== undefined
      ) {
        const currentMeta = (existing.metadata as Record<string, any>) || {};
        updateData.metadata = {
          ...currentMeta,
          ...(dto.metadata !== undefined ? dto.metadata : {}),
          ...(dto.heroBanners !== undefined ? { heroBanners: dto.heroBanners } : {}),
          ...(dto.storeImages !== undefined ? { storeImages: dto.storeImages } : {}),
          ...(dto.promoBanners !== undefined
            ? { promoBanners: dto.promoBanners }
            : {}),
          ...(dto.productMenu !== undefined
            ? { productMenu: dto.productMenu }
            : {}),
        };
      }

      await this.db
        .update(storeSettings)
        .set(updateData)
        .where(eq(storeSettings.id, 'default'));
    } else {
      const insertData: NewStoreSettings = {
        id: 'default',
        storeName: dto.storeName || DEFAULT_STORE_SETTINGS.storeName,
        slogan: dto.slogan || DEFAULT_STORE_SETTINGS.slogan,
        socialLinks: dto.socialLinks || DEFAULT_STORE_SETTINGS.socialLinks,
        phoneNumbers: dto.phoneNumbers || DEFAULT_STORE_SETTINGS.phoneNumbers,
        emails: dto.emails || DEFAULT_STORE_SETTINGS.emails,
        addresses: dto.addresses || DEFAULT_STORE_SETTINGS.addresses,
        openingHours: dto.openingHours || DEFAULT_STORE_SETTINGS.openingHours,
        metadata: {
          ...(dto.metadata || DEFAULT_STORE_SETTINGS.metadata),
          heroBanners: dto.heroBanners || DEFAULT_STORE_SETTINGS.heroBanners,
          storeImages: dto.storeImages || DEFAULT_STORE_SETTINGS.storeImages,
          promoBanners: dto.promoBanners ?? DEFAULT_STORE_SETTINGS.promoBanners,
          ...(dto.productMenu ? { productMenu: dto.productMenu } : {}),
        },
        createdAt: now,
        updatedAt: now,
      };

      await this.db.insert(storeSettings).values(insertData);
    }

    const updated = await this.db.query.storeSettings?.findFirst?.({
      where: eq(storeSettings.id, 'default'),
    });

    return StoreSettingsResponseDto.fromEntity(updated || (dto as any));
  }
}
