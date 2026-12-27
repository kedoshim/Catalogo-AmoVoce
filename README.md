# Catálogo Amo Você Cestas e Presentes

Catálogo digital da **Amo Você Cestas e Presentes** (Juiz de Fora - MG), com vitrine filtrável (`index.html`), página de detalhes com mini-montador para WhatsApp (`cesta.html`) e landing sazonal de Natal (`natal.html`).

## Rodar localmente

```powershell
python -m http.server 8080 --bind 127.0.0.1
```

Acesse:
- Catálogo principal: `http://127.0.0.1:8080/index.html`
- Especial de Natal: `http://127.0.0.1:8080/natal.html`
- Página de detalhes (ex.): `http://127.0.0.1:8080/cesta.html?id=amo-cafezinho`

## Otimizar novas imagens para WebP

Sempre que adicionar novas fotos ou criar um catálogo sazonal:

- **Windows (1 clique):** dê duplo-clique em `scripts/otimizar-imagens.bat` (ou arraste a nova pasta dentro de `img\` em cima dele).
- **Terminal:**
  ```powershell
  python scripts/otimizar-imagens.py
  ```
- **Verificar pendências antes de publicar:**
  ```powershell
  python scripts/otimizar-imagens.py --check
  ```

Veja o passo a passo completo em [docs/otimizacao-imagens.md](docs/otimizacao-imagens.md).

## Validar o catálogo

```powershell
node tests/verify-products.js
node tests/verify-catalog-integration.js
```
