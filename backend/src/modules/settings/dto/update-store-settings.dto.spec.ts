import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateStoreSettingsDto } from './update-store-settings.dto';

async function errorsFor(payload: Record<string, unknown>) {
  const dto = plainToInstance(UpdateStoreSettingsDto, payload);
  const errors = await validate(dto, { whitelist: true });
  return errors.map((e) => e.property);
}

describe('UpdateStoreSettingsDto image lists', () => {
  it('accepts site paths and https URLs', async () => {
    expect(
      await errorsFor({
        heroBanners: ['/parner.jpg', 'https://cdn.example.com/a.jpg'],
        storeImages: ['/store/1.jpg'],
        promoBanners: [],
      }),
    ).toEqual([]);
  });

  it.each([
    ['relative path', 'abc.jpg'],
    ['protocol-relative URL', '//evil.example.com/a.jpg'],
    ['plain http', 'http://example.com/a.jpg'],
    ['javascript URL', 'javascript:alert(1)'],
    ['path with spaces', '/a b.jpg'],
  ])('rejects %s', async (_label, src) => {
    expect(await errorsFor({ promoBanners: [src] })).toEqual(['promoBanners']);
    expect(await errorsFor({ heroBanners: [src] })).toEqual(['heroBanners']);
    expect(await errorsFor({ storeImages: [src] })).toEqual(['storeImages']);
  });

  it('enforces list sizes', async () => {
    expect(await errorsFor({ heroBanners: [] })).toEqual(['heroBanners']);
    expect(await errorsFor({ storeImages: [] })).toEqual(['storeImages']);
    expect(
      await errorsFor({
        promoBanners: Array.from({ length: 11 }, () => '/a.jpg'),
      }),
    ).toEqual(['promoBanners']);
  });

  it('rejects a non-object metadata', async () => {
    expect(await errorsFor({ metadata: 'oops' })).toEqual(['metadata']);
    expect(await errorsFor({ metadata: ['a'] })).toEqual(['metadata']);
  });
});

describe('UpdateStoreSettingsDto productMenu', () => {
  const validMenu = () => ({
    showUnassigned: true,
    unassignedTitle: 'DANH MỤC MỚI',
    sections: [
      {
        id: 'Smart',
        title: 'KÉT SẮT THÔNG MINH',
        icon: 'vault',
        items: [
          { id: 'ket-kassler', name: 'Két Kassler', categories: ['ket-sat'], brand: 'kassler' },
          { id: 'ket-mini', name: 'Két mini', categories: ['ket-mini'] },
        ],
      },
    ],
  });

  it('accepts a valid menu and null (reset to default)', async () => {
    expect(await errorsFor({ productMenu: validMenu() })).toEqual([]);
    expect(await errorsFor({ productMenu: null })).toEqual([]);
  });

  it.each([
    ['item without categories', (m: any) => (m.sections[0].items[0].categories = [])],
    ['id with spaces', (m: any) => (m.sections[0].items[0].id = 'ket kassler')],
    ['blank item name', (m: any) => (m.sections[0].items[0].name = '   ')],
    ['blank section title', (m: any) => (m.sections[0].title = '')],
    ['bad category slug', (m: any) => (m.sections[0].items[1].categories = ['../x'])],
    ['bad brand slug', (m: any) => (m.sections[0].items[0].brand = 'a b')],
    ['missing showUnassigned', (m: any) => delete m.showUnassigned],
    ['sections not an array', (m: any) => (m.sections = {})],
  ])('rejects %s', async (_label, mutate) => {
    const menu = validMenu();
    mutate(menu);
    expect(await errorsFor({ productMenu: menu })).toEqual(['productMenu']);
  });
});
