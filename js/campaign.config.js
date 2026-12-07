/**
 * Configuração Centralizada de Campanhas e Eventos Sazonais do Catálogo Amo Você
 * 
 * Para ativar/desativar uma campanha, basta alterar a flag `enabled: true/false`.
 * Em datas comemorativas futuras (ex: Natal, Dia das Mães, Namorados),
 * basta atualizar as propriedades deste objeto.
 */
export const activeCampaign = {
  enabled: true,
  id: "natal-2026",
  name: "Natal",
  theme: "natal",
  dates: "Edição Limitada",
  landingPageUrl: "natal.html",

  // Pílula acima do título principal do catálogo (desativada para evitar repetição)
  heroPill: {
    enabled: false
  },

  // Banner no topo da página
  topBanner: {
    enabled: true,
    badge: "Natal 2026",
    text: "Cestas especiais a partir de R$ 49,90",
    ctaText: "Ver Especial",
    ctaUrl: "natal.html",
    targetCardId: "cat-natal"
  },

  // Destaque visual na barra de atalhos rápidos (Category Nav)
  categoryNavHighlight: {
    categorySlug: "natal",
    badgeText: "Especial 🎄",
    chipText: "🎄 Especial de Natal"
  },

  // IDs dos produtos sazonais vinculados
  seasonalProductIds: [
    "vila-encantada",
    "doce-lembranca",
    "abraco-de-natal",
    "encanto-de-natal"
  ]
};
