# Hurtig GitHub Upload Guide

## Metode 1: Brug PowerShell Scriptet (Nemtest)

1. **Opret GitHub repository først:**
   - Gå til https://github.com
   - Klik "+" → "New repository"
   - Navn: `FitsV2`
   - Vælg Private/Public
   - **IKKE** tilføj README
   - Klik "Create repository"
   - Kopier repository URL'en (fx: `https://github.com/dit-brugernavn/FitsV2.git`)

2. **Kør scriptet:**
   - Højreklik på `setup-github.ps1` i projektmappen
   - Vælg "Run with PowerShell"
   - Indtast din GitHub repository URL når du bliver bedt om det
   - Følg instruktionerne

## Metode 2: GitHub Desktop (Mest Nemt - Anbefalet!)

1. **Download GitHub Desktop:**
   - https://desktop.github.com/
   - Installer og log ind med din GitHub konto

2. **Upload projektet:**
   - File → Add Local Repository
   - Vælg projektmappen: `c:\Users\willi\OneDrive\Skrivebord\FitsV2`
   - Klik "Publish repository"
   - Vælg navn og om det skal være private/public
   - Klik "Publish Repository"

3. **Færdig!** Projektet er nu på GitHub

## Metode 3: Manuelt i PowerShell

```powershell
# 1. Gå til projektmappen
cd "c:\Users\willi\OneDrive\Skrivebord\FitsV2"

# 2. Initialiser git
git init

# 3. Tilføj filer
git add .

# 4. Commit
git commit -m "Initial commit"

# 5. Tilføj GitHub remote (erstatt med din URL)
git remote add origin https://github.com/DIT-BRUGERNAVN/FitsV2.git

# 6. Push
git branch -M main
git push -u origin main
```

## På din Mac:

```bash
# Clone projektet
cd ~/Desktop
git clone https://github.com/DIT-BRUGERNAVN/FitsV2.git
cd FitsV2

# Installer dependencies
npm install

# Kør appen
npm start
```

## Vigtigt:

- **API_KEYS.md** uploades IKKE (er i .gitignore)
- Opret `API_KEYS.md` manuelt på din Mac med dine keys
- Alle andre filer bliver uploadet
