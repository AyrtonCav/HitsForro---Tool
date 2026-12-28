/**
 * Os 10 ajustes finos, gerados a partir desta tabela (SPEC-01 §4).
 * O `id` é a chave em `CardConfig` e o mesmo nome do input original.
 */
export interface CardSliderSpec {
  id:
    | 'width'
    | 'avatar'
    | 'nameFont'
    | 'sideMargin'
    | 'nameSpacing'
    | 'textFont'
    | 'textSpacing'
    | 'lineHeight'
    | 'vPadding'
    | 'blockGap';
  label: string;
  min: number;
  max: number;
  step: number;
  unit: 'px' | '%';
}

export const CARD_SLIDERS: readonly CardSliderSpec[] = [
  { id: 'width', label: 'Largura do cartão', min: 700, max: 1080, step: 1, unit: 'px' },
  { id: 'avatar', label: 'Tamanho da logo', min: 60, max: 180, step: 1, unit: 'px' },
  { id: 'nameFont', label: 'Fonte do nome', min: 24, max: 60, step: 1, unit: 'px' },
  { id: 'sideMargin', label: 'Margem branca lateral', min: 0, max: 200, step: 1, unit: 'px' },
  { id: 'nameSpacing', label: 'Espaço entre letras do nome', min: -2, max: 6, step: 0.5, unit: '%' },
  { id: 'textFont', label: 'Fonte do texto', min: 28, max: 72, step: 1, unit: 'px' },
  { id: 'textSpacing', label: 'Espaço entre letras do texto', min: -2, max: 6, step: 0.5, unit: '%' },
  { id: 'lineHeight', label: 'Altura da linha do texto', min: 100, max: 180, step: 1, unit: '%' },
  { id: 'vPadding', label: 'Margem superior e inferior', min: 0, max: 40, step: 1, unit: 'px' },
  { id: 'blockGap', label: 'Espaço entre perfil e texto', min: 0, max: 40, step: 1, unit: 'px' },
];
