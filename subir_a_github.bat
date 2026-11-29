@echo off
chcp 65001 > nul
echo ========================================================
echo   SUBIR PUBLICACION CODEAUDIT-AI A GITHUB PAGES
echo ========================================================
echo.

set /p REPO_URL="Pega la URL de tu repositorio de GitHub (ej. https://github.com/gabrielcabanac/codeaudit-ia.git): "

if "%REPO_URL%"=="" (
    echo [ERROR] No ingresaste ninguna URL. Operacion cancelada.
    pause
    exit /b
)

echo.
echo [1/3] Vinculando repositorio remoto...
git remote remove origin 2>nul
git remote add origin %REPO_URL%

echo [2/3] Verificando rama principal...
git branch -M main

echo [3/3] Subiendo archivos a GitHub...
git push -u origin main

if %ERRORLEVEL% EQU 0 (
    echo.
    echo ========================================================
    echo   ¡SUBIDO CON EXITO A GITHUB!
    echo ========================================================
    echo.
    echo Pasos finales para activar GitHub Pages:
    echo 1. Abre tu repositorio en GitHub.
    echo 2. Ve a Settings (Pestaña superior) -^> Pages (Menu lateral izquierdo).
    echo 3. En 'Build and deployment' -^> 'Branch': selecciona 'main' y carpeta '/(root)'.
    echo 4. Haz clic en 'Save'. En 1 minuto tu web estara online en:
    echo    https://gabrielcabanac.github.io/^<nombre-de-tu-repo^>/
    echo.
) else (
    echo.
    echo [ERROR] Hubo un problema al subir. Revisa tus permisos o si el repositorio fue creado en GitHub.
)

pause
