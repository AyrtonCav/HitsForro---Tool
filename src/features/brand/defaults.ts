/**
 * Valores de marca na primeira execução.
 *
 * Sobre a logo: cada ferramenta original embutia a sua própria cópia do mesmo
 * desenho, em resoluções diferentes — 512 px no cartão, 1024 px no selo. O
 * `drawImage` do avatar do cartão não faz downscale progressivo, então trocar a
 * fonte 512 pela 1024 muda pixels (medido: ~62 mil px diferentes num cartão
 * 2×). Por isso as duas cópias ficam em `public/brand/` e a marca aponta para a
 * certa enquanto o usuário não escolher uma logo própria.
 */
export const DEFAULT_NAME = 'Hits Forró';
export const DEFAULT_HANDLE = '@hitsforro';

/** Usada quando `brand.logoAssetId` é null. */
export const BUILT_IN_LOGO = {
  card: '/brand/logo-card.png',
  seal: '/brand/logo.png',
} as const;

export type LogoKind = keyof typeof BUILT_IN_LOGO;
