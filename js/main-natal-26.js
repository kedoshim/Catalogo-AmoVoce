import { products } from "../products/products-catalogo.js";

const WHATSAPP_PHONE = "5532991162238";

function setImageWithFallback(img, src) {
  img.src = src;
  img.onerror = function () {
    img.onerror = null;
    if (this.src.endsWith(".jpg")) {
      this.src = this.src.replace(/\.jpg$/, ".jpeg");
    } else if (this.src.endsWith(".jpeg")) {
      this.src = this.src.replace(/\.jpeg$/, ".jpg");
    }
  };
}

function initTopbarScroll() {
  const topbar = document.getElementById("topbar");
  if (!topbar) return;

  let lastScroll = 0;
  const scrollThreshold = 30;
  const appearTopBarThreshold = 420;

  window.addEventListener("scroll", () => {
    const currentScroll = window.scrollY;
    const scrollAmount = Math.abs(currentScroll - lastScroll);

    if (currentScroll < appearTopBarThreshold) {
      topbar.classList.remove("hidden");
      topbar.classList.add("clear");
      lastScroll = currentScroll;
      return;
    }

    if (scrollAmount < scrollThreshold) {
      lastScroll = currentScroll;
      return;
    }

    if (currentScroll > lastScroll) {
      topbar.classList.add("hidden");
    } else {
      topbar.classList.remove("hidden");
      topbar.classList.remove("clear");
    }
    lastScroll = currentScroll;
  });
}

function populateTwinkleLights(containerId, count) {
  const container = document.getElementById(containerId);
  if (!container) return;

  container.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const star = document.createElement("span");
    star.className = "natal-twinkle-star";

    const x = ((i * 37 + 11) % 94) + 3;
    const y = ((i * 53 + 7) % 86) + 6;
    const size = 10 + (i % 4) * 4;
    const duration = (2.8 + (i % 5) * 0.55).toFixed(2);
    const delay = ((i * 0.35) % 3.2).toFixed(2);
    const rotation = ((i * 19) % 30) - 15;

    star.style.left = `${x}%`;
    star.style.top = `${y}%`;
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.setProperty("--twinkle-duration", `${duration}s`);
    star.style.setProperty("--twinkle-delay", `${delay}s`);
    star.style.setProperty("--star-rotate", `${rotation}deg`);

    star.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5L14.4 9.6L22.5 12L14.4 14.4L12 22.5L9.6 14.4L1.5 12L9.6 9.6Z"/></svg>`;
    container.appendChild(star);
  }
}

function createChristmasBasketCard(product) {
  const isFeatured = product.id === "encanto-de-natal";
  const card = document.createElement("article");
  card.className = `natal-basket-card${isFeatured ? " natal-basket-card-featured" : ""}`;
  card.id = `card-${product.id}`;

  // Media (foto limpa e clicável para abrir os detalhes)
  const media = document.createElement("div");
  media.className = "natal-basket-media";

  const mediaLink = document.createElement("a");
  mediaLink.className = "natal-basket-media-link";
  mediaLink.href = `cesta.html?id=${product.id}&from=natal`;
  mediaLink.setAttribute("aria-label", `Ver detalhes de ${product.title}`);

  const img = document.createElement("img");
  img.className = "natal-basket-image";
  img.alt = product.title;
  img.loading = "lazy";
  setImageWithFallback(img, product.images[0]);
  mediaLink.appendChild(img);
  media.appendChild(mediaLink);

  // Body
  const body = document.createElement("div");
  body.className = "natal-basket-body";

  if (product.tag) {
    const kicker = document.createElement("span");
    kicker.className = "natal-basket-kicker";
    kicker.textContent = product.tag;
    body.appendChild(kicker);
  }

  const title = document.createElement("h3");
  title.className = "natal-basket-title";
  title.textContent = product.title;

  const tagline = document.createElement("p");
  tagline.className = "natal-basket-tagline";
  tagline.textContent = `“${product.tagline}”`;

  // Resumo dos itens-chave
  const itemsBox = document.createElement("div");
  itemsBox.className = "natal-basket-items-box";

  const itemsLabel = document.createElement("span");
  itemsLabel.className = "natal-basket-items-label";
  itemsLabel.textContent = "O que acompanha:";

  const itemsList = document.createElement("ul");
  itemsList.className = "natal-basket-items-list";

  const previewLimit = 4;
  const itemsToPreview = product.items.slice(0, previewLimit);
  itemsToPreview.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item.text;
    itemsList.appendChild(li);
  });

  itemsBox.appendChild(itemsLabel);
  itemsBox.appendChild(itemsList);

  if (product.items.length > previewLimit) {
    const remaining = product.items.length - previewLimit;
    const more = document.createElement("div");
    more.className = "natal-basket-items-more";
    more.innerHTML = `+ ${remaining} ${remaining === 1 ? "item" : "itens"} · <a href="cesta.html?id=${product.id}&from=natal" class="natal-items-more-link">Ver mais</a>`;
    itemsBox.appendChild(more);
  }

  // Preço
  const priceRow = document.createElement("div");
  priceRow.className = "natal-basket-price-row";

  const price = document.createElement("span");
  price.className = "natal-basket-price";
  price.textContent = `R$ ${product.price}`;

  const paymentNote = document.createElement("span");
  paymentNote.className = "basket-card-payment-note";
  paymentNote.textContent = "Pix à vista ou cartão de crédito*";

  priceRow.appendChild(price);
  priceRow.appendChild(paymentNote);

  // Ações
  const actions = document.createElement("div");
  actions.className = "natal-basket-actions";

  const whatsappMsg = encodeURIComponent(
    `Olá! Quero saber sobre a disponibilidade da cesta de Natal ${product.title} (R$ ${product.price}). 🎄`
  );
  const whatsappBtn = document.createElement("a");
  whatsappBtn.className = "natal-btn-whatsapp-card";
  whatsappBtn.href = `https://api.whatsapp.com/send?phone=${WHATSAPP_PHONE}&text=${whatsappMsg}`;
  whatsappBtn.target = "_blank";
  whatsappBtn.rel = "noopener noreferrer";
  whatsappBtn.innerHTML = `<img src="img/icons/whatsapp.svg" alt="WhatsApp" /><span>Encomendar no WhatsApp</span>`;

  const detailsBtn = document.createElement("a");
  detailsBtn.className = "natal-btn-details-link";
  detailsBtn.href = `cesta.html?id=${product.id}&from=natal`;
  detailsBtn.innerHTML = `Ver detalhes e fotos <span aria-hidden="true">→</span>`;

  actions.appendChild(whatsappBtn);
  actions.appendChild(detailsBtn);

  body.appendChild(title);
  body.appendChild(tagline);
  body.appendChild(itemsBox);
  body.appendChild(priceRow);
  body.appendChild(actions);

  card.appendChild(media);
  card.appendChild(body);
  return card;
}

document.addEventListener("DOMContentLoaded", () => {
  initTopbarScroll();
  populateTwinkleLights("natal-hero-lights", 26);
  populateTwinkleLights("natal-bulk-lights", 10);

  const root = document.getElementById("natal-baskets-root") || document.getElementById("vitrine-natal");
  if (!root) {
    console.error("Container #natal-baskets-root não encontrado");
    return;
  }

  const natalProducts = products.filter((p) => p.category === "natal");
  root.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "natal-baskets-grid";

  natalProducts.forEach((product) => {
    grid.appendChild(createChristmasBasketCard(product));
  });

  const disclaimer = document.createElement("p");
  disclaimer.className = "catalog-payment-disclaimer";
  disclaimer.textContent = "*Pagamento no cartão sujeito a acréscimo de 6%.";

  root.appendChild(grid);
  root.appendChild(disclaimer);
});
