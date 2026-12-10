import { BusinessType } from '../types/database';

export type BrandTheme = 'default' | 'butterman';

export interface ThemeResolveInput {
  userTheme?: string | null;
  userEmail?: string | null;
  shopName?: string | null;
}

/**
 * Resolve the visual brand theme for the active shop account.
 * Keeps existing HCT (blue) and Stereotype (red) accounts intact while
 * applying the yellow-black theme to BƠ by butterman accounts.
 */
export function resolveShopTheme(input: ThemeResolveInput): BrandTheme {
  if (input.userTheme === 'butterman') {
    return 'butterman';
  }

  const email = (input.userEmail || '').trim().toLowerCase();
  if (email.includes('butterman') || email.startsWith('bo@') || email.startsWith('bo.') || email.includes('tiembo')) {
    return 'butterman';
  }

  const name = (input.shopName || '').trim().toLowerCase();
  if (
    name.includes('butterman') ||
    name.includes('tiệm bơ') ||
    name.includes('tiem bo') ||
    name === 'bơ' ||
    name.startsWith('bơ ')
  ) {
    return 'butterman';
  }

  return 'default';
}

export function getShopLogo(options: { businessType?: BusinessType; theme: BrandTheme }): string {
  if (options.theme === 'butterman') {
    return '/bo-logo.jpg';
  }
  return options.businessType === 'fashion' ? '/stereotype-logo.jpg' : '/hct-logo.jpg';
}
