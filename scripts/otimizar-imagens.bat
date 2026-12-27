@echo off
chcp 65001 >nul
cd /d "%~dp0.."

echo ========================================================
echo   Amo Voce Cestas - Otimizador de Imagens para WebP
echo ========================================================
echo.
echo Dica: voce pode dar duplo-clique para atualizar todo o
echo catalogo ativo, ou arrastar uma pasta de img\ para ca.
echo.

python "%~dp0otimizar-imagens.py" %*

echo.
pause
