import { ProductRetrieverService } from './product-retriever.service';
import { ProductsService } from '../../products/products.service';
import { ConfigService } from '@nestjs/config';

describe('ProductRetrieverService', () => {
  let service: ProductRetrieverService;
  let productsService: jest.Mocked<ProductsService>;
  let configService: jest.Mocked<ConfigService>;

  const mockProducts = [
    {
      id: '1',
      code: 'KL-989F',
      slug: 'kl-989f',
      name: 'Khóa cửa vân tay Kassler KL-989F',
      brand: 'Kassler',
      categoryName: 'Khóa Face ID',
      description: 'Khóa nhận diện khuôn mặt cao cấp',
      features: ['Face ID 3D', 'Vân tay', 'Mã số'],
      specs: { 'Chất liệu': 'Hợp kim nhôm' },
      priceRange: '32.450.000 VNĐ',
      imageUrl: '/products/kl-989f.jpg',
    },
    {
      id: '2',
      code: 'PL-7000',
      slug: 'pl-7000',
      name: 'Khóa cửa Philips Alpha-V',
      brand: 'Philips',
      categoryName: 'Khóa Thông Minh',
      description: 'Khóa cửa kéo đẩy',
      features: ['Wifi', 'Vân tay'],
      specs: {},
      priceRange: '15.000.000 VNĐ',
      imageUrl: '/products/pl-7000.jpg',
    },
  ];

  beforeEach(() => {
    productsService = {
      getRawProducts: jest.fn().mockResolvedValue(mockProducts),
    } as unknown as jest.Mocked<ProductsService>;

    configService = {
      get: jest.fn().mockReturnValue('https://cdn.tahouse.vn'),
    } as unknown as jest.Mocked<ConfigService>;

    service = new ProductRetrieverService(productsService, configService);
  });

  it('should return empty message when no products in store', async () => {
    productsService.getRawProducts.mockResolvedValue([]);
    const result = await service.retrieve('khóa vân tay');
    expect(result).toBe('Không có sản phẩm nào trong cửa hàng.');
  });

  it('should retrieve context matching brand inquiry', async () => {
    const result = await service.retrieve('hãng kassler có những sản phẩm nào');
    expect(result).toContain('DANH SÁCH SẢN PHẨM NỔI BẬT CỦA HÃNG KASSLER');
    expect(result).toContain('KL-989F');
  });

  it('should retrieve and rank products by keywords', async () => {
    const result = await service.retrieve('KL-989F Face ID');
    expect(result).toContain('KL-989F');
    expect(result).toContain('Khóa cửa vân tay Kassler KL-989F');
  });

  it('should retrieve product from previous turn when user asks follow-up', async () => {
    const history = [
      { role: 'user', content: 'Mẫu Kassler KL-989F' },
      {
        role: 'assistant',
        content: 'Dạ đây là Khóa cửa vân tay Kassler KL-989F giá tốt ạ',
      },
    ];
    const result = await service.retrieve('cho xme đi', 4, history);
    expect(result).toContain('KL-989F');
  });

  it('should match product code even if user enters space instead of hyphen', async () => {
    const result = await service.retrieve('KL 989F');
    expect(result).toContain('KL-989F');
  });

  it('should prioritize product from current page URL (referer)', async () => {
    const result = await service.retrieve(
      'sản phẩm này có tốt không',
      4,
      [],
      'https://tahouse.vn/product/pl-7000',
    );
    expect(result).toContain('PL-7000');
    expect(result).toContain('Philips');
  });

  it('should match exact product code when user asks in natural language', async () => {
    const result = await service.retrieve(
      'cho mình hỏi mã KL - 989F này có những màu gì',
    );
    expect(result).toContain('KL-989F');
  });

  describe('door type, negations and lock intent', () => {
    const catalog = [
      {
        id: 'w1',
        code: 'HB-WOOD',
        slug: 'hb-wood',
        name: 'Khóa Hubert HB-WOOD',
        brand: 'Hubert',
        categoryName: 'Khóa Cửa Gỗ',
        categorySlug: 'cua-go',
        price: 5000000,
        features: ['Vân tay', 'Thẻ từ'],
      },
      {
        id: 'f1',
        code: 'KS-FACE',
        slug: 'ks-face',
        name: 'Khóa Kassler KS-FACE',
        brand: 'Kassler',
        categoryName: 'Khóa Đại Sảnh',
        categorySlug: 'dai-sanh',
        price: 30000000,
        features: ['Nhận diện khuôn mặt', 'Vân tay'],
      },
      {
        id: 'k1',
        code: 'EG-DRAWER',
        slug: 'eg-drawer',
        name: 'Ngăn kéo gỗ tự nhiên cho cửa tủ bếp',
        brand: 'Eurogold',
        categoryName: 'Phụ kiện nhà bếp',
        categorySlug: 'phu-kien-nha-bep',
        price: 2000000,
        description: 'Ngăn kéo gỗ tự nhiên, cửa tủ nhận diện chạm mở',
      },
    ];

    beforeEach(() => {
      productsService.getRawProducts.mockResolvedValue(catalog as any);
    });

    it('ranks wooden-door locks first when the door type was given in an earlier turn', async () => {
      const result = await service.retrieve(
        'không cần nhận diện, ngân sách linh hoạt',
        4,
        [
          { role: 'user', content: 'tư vấn khóa cửa gỗ tự nhiên' },
          { role: 'assistant', content: 'Dạ Anh/Chị cần tính năng gì ạ?' },
        ],
      );
      expect(result.indexOf('HB-WOOD')).toBeGreaterThan(-1);
      expect(result.indexOf('HB-WOOD')).toBeLessThan(
        result.indexOf('KS-FACE') === -1 ? Infinity : result.indexOf('KS-FACE'),
      );
      // The kitchen drawer shares "gỗ tự nhiên", "cửa", "nhận diện" but is not a lock
      const drawerAt = result.indexOf('EG-DRAWER');
      expect(drawerAt === -1 || drawerAt > result.indexOf('HB-WOOD')).toBe(
        true,
      );
    });

    it('lists real categories, brands and price ranges in the catalog overview', async () => {
      const overview = await service.catalogOverview();
      expect(overview).toContain(
        '- Khóa Cửa Gỗ: Hubert | 1 mẫu | 5.000.000 VNĐ',
      );
      expect(overview).toContain('Khóa Đại Sảnh: Kassler');
      expect(overview).toContain('Phụ kiện nhà bếp: Eurogold');
    });

    it('gives the model a product page link for each matched product', async () => {
      const result = await service.retrieve('khóa cửa gỗ');
      expect(result).toContain(
        'Trang chi tiết sản phẩm (Product URL): /product/hb-wood',
      );
    });
  });
});
