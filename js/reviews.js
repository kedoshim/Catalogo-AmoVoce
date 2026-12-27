import { googleProfile, reviews } from "../products/reviews.js";
import { icon } from "./icons.js";

export function starsMarkup(count = 5) {
  return `<span class="review-stars" aria-hidden="true">${"★".repeat(count)}</span>`;
}

function createReviewCard(review) {
  const card = document.createElement("li");
  card.className = "review-card";
  card.innerHTML = `
    ${starsMarkup(review.rating)}
    <span class="sr-only">Nota ${review.rating} de 5</span>
    <blockquote class="review-text"></blockquote>
    <p class="review-author"><strong></strong><span></span></p>
  `;
  card.querySelector(".review-text").textContent = `“${review.text}”`;
  card.querySelector(".review-author strong").textContent = review.author;
  card.querySelector(".review-author span").textContent = `${review.date} · Avaliação no Google`;
  return card;
}

function initHeroRating() {
  const link = document.getElementById("hero-rating");
  if (!link) return;
  link.innerHTML = `${starsMarkup()}<span>${googleProfile.rating} no Google (${googleProfile.totalReviews} avaliações)</span><span class="hero-rating-cta">Ver avaliações</span>`;
}

function initReviewsSection() {
  const section = document.getElementById("avaliacoes");
  if (!section) return;

  section.querySelector("#reviews-summary").innerHTML = `
    <span class="reviews-score">${googleProfile.rating}</span>
    <span class="reviews-summary-info">
      ${starsMarkup()}
      <span>${googleProfile.totalReviews} avaliações no Google</span>
    </span>
    <a class="reviews-link" href="${googleProfile.mapsUrl}" target="_blank" rel="noopener noreferrer">Ver todas no Google ${icon("arrowRight")}</a>
  `;

  const track = section.querySelector("#reviews-track");
  track.replaceChildren(...reviews.map(createReviewCard));

  const prev = section.querySelector("#reviews-prev");
  const next = section.querySelector("#reviews-next");
  prev.innerHTML = icon("chevronLeft");
  next.innerHTML = icon("chevronRight");

  const step = () => {
    const [first, second] = track.children;
    return second ? second.offsetLeft - first.offsetLeft : track.clientWidth;
  };
  const move = (direction) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    track.scrollBy({ left: direction * step(), behavior: reduced ? "auto" : "smooth" });
  };
  const syncArrows = () => {
    const max = track.scrollWidth - track.clientWidth;
    // aria-disabled (e não disabled) mantém o foco do teclado no botão ao chegar na ponta
    prev.setAttribute("aria-disabled", String(track.scrollLeft <= 4));
    next.setAttribute("aria-disabled", String(track.scrollLeft >= max - 4));
  };

  prev.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  track.addEventListener("scroll", syncArrows, { passive: true });
  window.addEventListener("resize", syncArrows, { passive: true });
  syncArrows();
}

initHeroRating();
initReviewsSection();
