# Guide til at uploade projektet til GitHub

## Trin 1: Installer Git (hvis ikke allerede installeret)

1. Download Git fra: https://git-scm.com/download/win
2. Installer Git med standard indstillinger
3. Genstart terminalen efter installation

## Trin 2: Opret GitHub repository

1. Gå til https://github.com og log ind
2. Klik på "+" i øverste højre hjørne
3. Vælg "New repository"
4. Navn: `FitsV2` (eller hvad du vil)
5. Vælg "Private" eller "Public"
6. **IKKE** tilføj README, .gitignore eller license (vi har dem allerede)
7. Klik "Create repository"

## Trin 3: Upload projektet til GitHub

Åbn PowerShell eller Command Prompt i projektmappen og kør:

```bash
# Naviger til projektmappen
cd "c:\Users\willi\OneDrive\Skrivebord\FitsV2"

# Initialiser git (hvis ikke allerede gjort)
git init

# Tilføj alle filer
git add .

# Commit filerne
git commit -m "Initial commit - Farbora app"

# Tilføj GitHub remote (erstatt YOUR_USERNAME med dit GitHub brugernavn)
git remote add origin https://github.com/YOUR_USERNAME/FitsV2.git

# Push til GitHub
git branch -M main
git push -u origin main
```

## Trin 4: Clone på din Mac

Når projektet er på GitHub, kan du clone det på din Mac:

```bash
# Åbn Terminal på din Mac
cd ~/Desktop  # eller hvor du vil have projektet

# Clone repository
git clone https://github.com/YOUR_USERNAME/FitsV2.git

# Gå ind i projektmappen
cd FitsV2

# Installer dependencies
npm install
```

## Vigtige noter:

- **API_KEYS.md** er i .gitignore, så den uploades IKKE til GitHub
- Du skal manuelt oprette API_KEYS.md på din Mac med dine keys
- Alle andre filer bliver uploadet

## Hvis du får fejl:

**"fatal: not a git repository"**
- Kør `git init` først

**"Permission denied"**
- Du skal logge ind på GitHub via Git
- Kør: `git config --global user.name "Dit Navn"`
- Kør: `git config --global user.email "din@email.com"`

**"remote origin already exists"**
- Kør: `git remote remove origin`
- Derefter: `git remote add origin https://github.com/YOUR_USERNAME/FitsV2.git`

## Alternativ: Brug GitHub Desktop

Hvis du foretrækker en GUI:

1. Download GitHub Desktop: https://desktop.github.com/
2. Log ind med din GitHub konto
3. File > Add Local Repository
4. Vælg projektmappen
5. Publish repository til GitHub
