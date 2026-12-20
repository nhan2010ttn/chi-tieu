@echo off
echo Dang tao cau truc du an...

REM ===== Thu muc =====
mkdir .github\workflows 2>nul
mkdir public 2>nul
mkdir src\db 2>nul
mkdir src\types 2>nul
mkdir src\utils 2>nul
mkdir src\hooks 2>nul
mkdir src\components 2>nul
mkdir src\pages 2>nul

REM ===== File goc =====
type nul > package.json
type nul > vite.config.ts
type nul > tsconfig.json
type nul > tsconfig.node.json
type nul > tailwind.config.js
type nul > postcss.config.js
type nul > pwa-assets.config.ts
type nul > index.html
type nul > README.md

REM ===== GitHub Actions =====
type nul > .github\workflows\deploy.yml

REM ===== Public =====
type nul > public\favicon.svg

REM ===== src =====
type nul > src\main.tsx
type nul > src\index.css
type nul > src\App.tsx

REM ===== types / db / utils / hooks =====
type nul > src\types\index.ts
type nul > src\db\database.ts
type nul > src\db\defaults.ts
type nul > src\utils\date.ts
type nul > src\utils\format.ts
type nul > src\utils\pin.ts
type nul > src\hooks\useDB.ts
type nul > src\hooks\useNotification.ts

REM ===== components =====
type nul > src\components\Layout.tsx
type nul > src\components\BottomNav.tsx
type nul > src\components\TransactionItem.tsx
type nul > src\components\CategoryPicker.tsx
type nul > src\components\Modal.tsx

REM ===== pages =====
type nul > src\pages\Home.tsx
type nul > src\pages\AddTransaction.tsx
type nul > src\pages\Reports.tsx
type nul > src\pages\Budget.tsx
type nul > src\pages\Calendar.tsx
type nul > src\pages\Settings.tsx
type nul > src\pages\PinLock.tsx

echo.
echo === XONG! Cay thu muc: ===
tree /F
echo.
pause