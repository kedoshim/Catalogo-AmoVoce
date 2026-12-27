# Como Otimizar Imagens para WebP (Guia Rápido)

Este projeto mantém as fotos originais (`.jpg`, `.jpeg`, `.png`) dentro de `img/` para prévia de links (`og:image` no WhatsApp) e compatibilidade, e serve automaticamente versões leves em **WebP** a partir de `img/webp/`.

Para cada imagem, o script gera:
- `img/webp/<caminho>.webp` — lado maior até **1080px**, qualidade **72** (galeria e lightbox)
- `img/webp/<caminho>-600.webp` — largura até **600px**, qualidade **68** (cards, miniaturas e mobile)
- `img/webp/icons/logo.webp` — apenas 1 versão leve para a logo (`<= 380px`, mantendo transparência)

---

## Jeito mais fácil (3 passos)

### 1. Coloque as fotos em `img/`
Crie uma pasta para a nova cesta ou novo catálogo sazonal, por exemplo:
- `img/catalogo/novaCesta/1.jpg`
- ou `img/pascoa-27/ovo_1.jpeg`

**Não apague as fotos originais.**

### 2. Rode o otimizador
Escolha uma das opções abaixo:

- **Sem digitar comandos (Windows):**
  - Dê **duplo-clique** em `scripts/otimizar-imagens.bat` para atualizar todo o catálogo ativo de uma vez.
  - Ou **arraste a pasta nova** (ex.: `img\pascoa-27`) direto em cima de `scripts/otimizar-imagens.bat` no Windows Explorer.
- **Pelo terminal:**
  ```powershell
  python scripts/otimizar-imagens.py
  ```

> O script é **incremental**: ele pula automaticamente as fotos que já têm WebP atualizado e só converte as novas ou modificadas. Além disso, ele lê automaticamente `products/products-catalogo.js` para descobrir qualquer pasta nova cadastrada lá.

### 3. Cadastre o caminho original normalmente
No `products/products-catalogo.js`, use **o caminho da foto original**:
```js
images: [
  "img/pascoa-27/ovo_1.jpeg",
  "img/pascoa-27/ovo_2.jpeg"
]
```
O catálogo principal (`index.html`), a página de detalhes (`cesta.html`) e o Especial de Natal (`natal.html`) trocam automaticamente para `.webp` / `-600.webp` usando `createPictureElement()` de `js/media.js`.

---

## Comandos úteis

| Objetivo | Comando |
| --- | --- |
| Atualizar catálogo ativo (rápido/incremental) | `python scripts/otimizar-imagens.py` |
| Converter uma pasta específica (novo catálogo) | `python scripts/otimizar-imagens.py img/pascoa-27` |
| Verificar se falta algum WebP antes de publicar | `python scripts/otimizar-imagens.py --check` |
| Reconverter tudo do zero | `python scripts/otimizar-imagens.py --force` |

---

## Como usar em uma página HTML nova

### Via JavaScript (recomendado)
```js
import { createPictureElement } from "./js/media.js";

const picture = createPictureElement("img/pascoa-27/ovo_1.jpeg", {
  alt: "Cesta de Páscoa",
  className: "basket-card-image",
  sizes: "(max-width: 768px) 92vw, 360px",
  width: 600,
  height: 800,
  loading: "lazy"
});
container.appendChild(picture);
```

### Via HTML puro (`<picture>`)
```html
<picture>
  <source
    type="image/webp"
    srcset="img/webp/pascoa-27/ovo_1-600.webp 600w, img/webp/pascoa-27/ovo_1.webp 1080w"
    sizes="(max-width: 768px) 92vw, 360px"
  />
  <img src="img/pascoa-27/ovo_1.jpeg" alt="Cesta de Páscoa" width="600" height="800" loading="lazy" />
</picture>
```

---

## Checklist rápido antes de publicar um novo catálogo

```powershell
python scripts/otimizar-imagens.py --check
node tests/verify-products.js
node tests/verify-catalog-integration.js
```

---

## Se algo não funcionar

- **Erro `biblioteca Pillow não encontrada`:** rode `pip install pillow` no terminal e tente novamente.
- **Erro `python não é reconhecido`:** confirme que o Python 3 está instalado e marcado na opção *Add Python to PATH*.
- **Foto aparece de lado:** não se preocupe — o script aplica correção automática de rotação (`exif_transpose`) antes de salvar o WebP.
