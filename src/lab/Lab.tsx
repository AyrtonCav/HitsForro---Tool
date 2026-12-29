import type { ReactElement } from 'react';
import { BUILT_IN_LOGO } from '../features/brand/defaults';
import { useImage } from '../features/brand/useImage';
import { DirectionA } from './DirectionA';
import { DirectionB } from './DirectionB';
import { DirectionC } from './DirectionC';
import './lab.css';

interface Item {
  name: string;
  intent: string;
  render: (logo: HTMLImageElement | null) => ReactElement;
}

/**
 * As três direções. A frase de cada uma diz o que ela faz e o que prioriza —
 * não como ela "se sente".
 */
const ITEMS: Item[] = [
  {
    name: 'Prancheta',
    intent:
      'Prévia fixa no topo, controles atrás de três abas, e cada ajuste fino marca onde está o valor padrão do design. Prioriza ver o desvio em relação ao original sem sair da tela.',
    render: (logo) => <DirectionA logo={logo} />,
  },
  {
    name: 'Documento',
    intent:
      'A tela é uma folha: a prévia mostra o retângulo da margem transparente e cada medida abre no próprio lugar, com o número e o padrão à vista. Prioriza leitura e precisão; a cor fica reservada ao PNG.',
    render: (logo) => <DirectionB logo={logo} />,
  },
  {
    name: 'Bancada',
    intent:
      'Uma tela sem rolagem: prévia em cima, os dez ajustes como grade de instrumentos e as opções liga/desliga como teclas; texto e nome abrem uma folha sobre a grade. Prioriza alcance do polegar e não esconder controle atrás de aba.',
    render: (logo) => <DirectionC logo={logo} />,
  },
];

/**
 * Rota `/lab` da SPEC-02, passo 2 — comparação de direções, fora do app.
 * Cada direção tem estado próprio; exportar aqui gera o PNG de verdade pelo
 * motor, mas nada é salvo no IndexedDB.
 */
export function Lab() {
  const logo = useImage(BUILT_IN_LOGO.card);

  return (
    <div className="lab">
      <header className="lab-head">
        <h1>Três direções do estúdio de cartão</h1>
        <p>
          Mesma tela, mesmo conteúdo, 390 × 844. Cada direção tem estado próprio: mexer em uma não
          muda as outras. A exportação é a real, feita pelo motor — o nome e o tamanho do PNG são os
          do arquivo final.
        </p>
        <a href="/cartao">Voltar ao app</a>
      </header>

      <div className="lab-row">
        {ITEMS.map((item) => (
          <section className="lab-item" key={item.name}>
            <div className="lab-note">
              <h2>{item.name}</h2>
              <p>{item.intent}</p>
            </div>
            <div className="lab-phone">{item.render(logo)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
