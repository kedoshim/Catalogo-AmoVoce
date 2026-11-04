/**
 * Configuração Centralizada de Campanhas e Eventos Sazonais do Catálogo Amo Você
 * 
 * Para ativar/desativar uma campanha, basta alterar a flag `enabled: true/false`.
 * Em datas comemorativas futuras (ex: Natal, Dia das Mães, Namorados),
 * basta atualizar as propriedades deste objeto.
 */
export const activeCampaign = {
  enabled: false,
  id: "campanha-sazonal",
  name: "Campanha Sazonal",
  dates: "",

  // Banner no topo da página
  topBanner: {
    enabled: false,
    badge: "Edição Especial",
    text: "",
    ctaText: "Ver Cesta Especial",
    targetCardId: ""
  },

  // Destaque visual na barra de atalhos rápidos (Category Nav)
  categoryNavHighlight: {
    categorySlug: "",
    badgeText: "",
    chipText: ""
  },

  // IDs dos produtos sazonais vinculados
  seasonalProductIds: []
};
