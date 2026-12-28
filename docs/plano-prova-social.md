# Plano de Implementação: Prova Social (Google Meu Negócio) + Limpeza de Copy

**Referência Google Meu Negócio:** <https://maps.app.goo.gl/bFQAbJkQPjmuLg7Y9>  
**Referência visual/ideias:** <https://arteemcestas.com.br/>  
**Diretrizes UX aplicadas (`ui-ux-pro-max`):** `product-review-ratings-focused`, `hero-testimonials-cta` e `Auto-Rotating Content Controls`

---

## 1. Limpeza de Texto (Meta-Commentary)

- **Arquivo:** [js/cesta-detalhes.js](../js/cesta-detalhes.js)
- **Ajuste:** substituir o subtítulo da seção *"Compare também"*:
  - **Atual:** `"Outras opções para ajudar na sua escolha sem precisar voltar ao topo do catálogo:"`
  - **Proposto:** `"Outras cestas que também podem encantar:"` (ou remover o subtítulo e manter apenas o título *"Compare também"*).

---

## 2. Fonte de Dados Estática e Gratuita (`products/reviews.js`)

Em vez de widgets de terceiros pagos/com marca d'água (ex.: Elfsight) ou API paga do Google Places, criar um módulo JS simples e leve:

```js
export const googleProfile = {
  rating: "5,0",
  totalReviews: 0, // preencher com o número real
  updatedAt: "12/2026",
  mapsUrl: "https://maps.app.goo.gl/bFQAbJkQPjmuLg7Y9",
};

export const reviews = [
  {
    author: "Nome do Cliente",
    rating: 5,
    date: "Dezembro 2026",
    text: "Texto real copiado da avaliação no Google.",
  },
];
```

**Vantagens:** custo zero, carregamento instantâneo no GitHub Pages, 100% na identidade visual da Amo Você e fácil de atualizar manualmente.

---

## 3. Onde a Prova Social Entra no Fluxo (Visual Clean)

### 3.1 Sinal discreto no Hero de `index.html` *(opcional)*
Uma linha tipográfica leve abaixo dos botões do Hero (sem caixa nem chip):
- `★★★★★ 5,0 no Google (XX avaliações) · Ver avaliações`
- Ao clicar, rola suave para `#avaliacoes`.

### 3.2 Seção dedicada `#avaliacoes` em `index.html`
- **Ordem na página inicial (`ui-ux-pro-max`: *social proof before CTA*):**
  1. Vitrine (`#vitrine`)
  2. Adicionais (`#extras`)
  3. **Avaliações no Google (`#avaliacoes`)** ← *quebra a insegurança antes do Pix/pedido*
  4. Como Fazer seu Pedido (`#instrucoes`)
  5. Feito à mão em Juiz de Fora (`#confianca`)
  6. Rodapé
- **Estrutura da seção:**
  - **Resumo no topo:** nota em `Playfair Display` + 5 estrelas douradas suaves (`#D4A039`) + total real de avaliações + link `"Ver todas no Google →"` abrindo `https://maps.app.goo.gl/bFQAbJkQPjmuLg7Y9`.
  - **Cards minimalistas:** 3 colunas no desktop e **scroll horizontal com snap + setas `<` `>` no mobile** (sem auto-rotação automática, respeitando acessibilidade e `prefers-reduced-motion`).
  - **Conteúdo por card:** estrelas, trecho real da avaliação (3–4 linhas) e nome do cliente — sem fotos falsas nem selos excessivos.
  - **Rodapé discreto da seção:** link `"Já presenteou com a Amo Você? Deixe sua avaliação no Google"` para estimular novas avaliações orgânicas.

### 3.3 Micro-confiança em `cesta.html` *(opcional)*
Para visitantes que chegam direto no link de uma cesta pelo WhatsApp, adicionar uma linha discreta junto ao bloco de entrega:
- `★★★★★ 5,0 no Google • Ver avaliações` (link direto para o Google Maps).

### 3.4 Adaptação para pedidos à distância
Incluir uma menção objetiva na seção de instruções/confiança:
- *"Mora fora de Juiz de Fora? Você encomenda de qualquer lugar pelo WhatsApp e entregamos para quem você ama na cidade."*

---

## 4. Espaço para Preencher Antes da Implementação

**Implementado em 27/12/2026.** Os textos das avaliações ficam em `products/reviews.js`; atualize nota, total e `updatedAt` por lá.

### Dados do Google Meu Negócio
- **Nota atual:** 5,0
- **Total de avaliações:** 52 (27/12/2026)
- **Onde exibir:** `[x] Hero + Seção #avaliacoes + Página da cesta` | `[ ] Só na seção #avaliacoes`

### Avaliações em destaque
Ana Júlia F., Danielle, Deise L., Milena F. e Davi E. (textos em `products/reviews.js`).

### Ideias de `arteemcestas.com.br` para adaptar
- [x] Avaliação de quem comprou de longe, junto da mensagem para pedidos à distância.
- [x] Nome abreviado do cliente e origem ("Avaliação no Google") em cada card.
- [x] Perguntas frequentes (prazo, bairros, horário, pagamento, cartão).
- [x] Faixa de fatos logo abaixo do Hero (entrega, 24h, cartão incluso).
- [ ] Lista de bairros atendidos.
