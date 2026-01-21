# ⚡ Quick Start - GitHub & Xcode

## 🚀 Hurtig Guide (3 Steps)

### 1️⃣ Installer Git
- Windows: https://git-scm.com/download/win
- Mac: Allerede installeret (tjek med `git --version`)

### 2️⃣ Opret GitHub Repository
1. Gå til [github.com](https://github.com) → **New repository**
2. Navn: `Farbora`
3. Klik **Create**

### 3️⃣ Upload Koden
Åbn **Terminal/PowerShell** i projektmappen:

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/DIT-BRUGERNAVN/Farbora.git
git branch -M main
git push -u origin main
```

**Erstat `DIT-BRUGERNAVN` med dit GitHub brugernavn!**

---

## 🍎 Åbn i Xcode

```bash
# Klon projektet (hvis på ny computer)
git clone https://github.com/DIT-BRUGERNAVN/Farbora.git
cd Farbora

# Installer dependencies
npm install

# Generer iOS projekt
npx expo prebuild --platform ios

# Åbn i Xcode
open ios/Farbora.xcworkspace
```

---

## ✅ Det er det!

Se `GITHUB_SETUP.md` for detaljeret guide.
