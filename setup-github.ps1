# PowerShell script til at uploade projektet til GitHub
# Kør dette script i PowerShell efter du har oprettet GitHub repository

Write-Host "=== GitHub Upload Script ===" -ForegroundColor Cyan
Write-Host ""

# Tjek om git er installeret
try {
    $gitVersion = git --version
    Write-Host "Git fundet: $gitVersion" -ForegroundColor Green
} catch {
    Write-Host "FEJL: Git er ikke installeret!" -ForegroundColor Red
    Write-Host "Download Git fra: https://git-scm.com/download/win" -ForegroundColor Yellow
    exit 1
}

# Spørg om GitHub repository URL
Write-Host ""
$repoUrl = Read-Host "Indtast din GitHub repository URL (fx: https://github.com/username/FitsV2.git)"

if ([string]::IsNullOrWhiteSpace($repoUrl)) {
    Write-Host "FEJL: Ingen URL indtastet!" -ForegroundColor Red
    exit 1
}

# Tjek om vi er i rigtig mappe
$currentDir = Get-Location
Write-Host "Nuværende mappe: $currentDir" -ForegroundColor Cyan

# Tjek om git repository allerede eksisterer
if (Test-Path ".git") {
    Write-Host "Git repository findes allerede" -ForegroundColor Yellow
    $continue = Read-Host "Vil du fortsætte? (y/n)"
    if ($continue -ne "y") {
        exit 0
    }
} else {
    Write-Host "Initialiserer git repository..." -ForegroundColor Cyan
    git init
}

# Tilføj alle filer
Write-Host ""
Write-Host "Tilføjer filer..." -ForegroundColor Cyan
git add .

# Commit
Write-Host "Laver commit..." -ForegroundColor Cyan
$commitMessage = Read-Host "Indtast commit besked (eller tryk Enter for standard)"
if ([string]::IsNullOrWhiteSpace($commitMessage)) {
    $commitMessage = "Initial commit - Farbora app"
}
git commit -m $commitMessage

# Tjek om remote allerede eksisterer
$existingRemote = git remote get-url origin 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "Remote 'origin' findes allerede: $existingRemote" -ForegroundColor Yellow
    $update = Read-Host "Vil du opdatere den? (y/n)"
    if ($update -eq "y") {
        git remote set-url origin $repoUrl
    }
} else {
    Write-Host "Tilføjer remote..." -ForegroundColor Cyan
    git remote add origin $repoUrl
}

# Sæt branch til main
Write-Host "Sætter branch til main..." -ForegroundColor Cyan
git branch -M main

# Push til GitHub
Write-Host ""
Write-Host "Pusher til GitHub..." -ForegroundColor Cyan
Write-Host "Du bliver muligvis bedt om at logge ind på GitHub" -ForegroundColor Yellow
git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "✅ SUCCESS! Projektet er nu på GitHub!" -ForegroundColor Green
    Write-Host "Repository URL: $repoUrl" -ForegroundColor Cyan
} else {
    Write-Host ""
    Write-Host "❌ FEJL ved push til GitHub" -ForegroundColor Red
    Write-Host "Tjek at du er logget ind på GitHub og har adgang til repository" -ForegroundColor Yellow
}
