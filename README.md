# Farbora - Social Fashion App

[![iOS](https://img.shields.io/badge/iOS-13.0+-blue.svg)](https://www.apple.com/ios/)
[![React Native](https://img.shields.io/badge/React%20Native-0.81.5-61DAFB.svg)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-54.0-000020.svg)](https://expo.dev/)

En **native mobile app** der kombinerer **Farbora's feed-følelse**, **Fits' digitale outfit-bygning**, og **Instagram's rigtige mennesker i tøj**.

En **native mobile app** der kombinerer **Farbora's feed-følelse**, **Fits' digitale outfit-bygning**, og **Instagram's rigtige mennesker i tøj**.

## 🎯 Kerneidé

Brugere kan enten:
- 📸 **Poste rigtige billeder** af sig selv i outfits ("Outfit on me")
- 🧩 **Bygge digitale outfits** fra links ("Build outfit")

Begge typer vises i **samme feed** og konkurrerer om likes og engagement.

## ✨ Features

### MVP Features
- ✅ **To post-typer**: Real photos vs. digital outfits
- ✅ **Unified feed**: Begge typer i samme scroll
- ✅ **Likes & engagement**: Farbora-style interaction
- ✅ **Affiliate links**: Klikbare items med links
- ✅ **Remix functionality**: Remix digitale outfits
- ✅ **Item tagging**: Tag items i både rigtige og digitale outfits
- ✅ **Image picker**: Upload billeder fra galleri
- ✅ **Native UI**: React Native komponenter

### Kommende Features
- AI-forslag (billigere alternativer, lignende styles)
- Creator rewards
- Sponsored challenges
- Moderation & reporting
- User profiles
- Comments
- Push notifications

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 eller nyere)
- npm eller yarn
- Expo CLI: `npm install -g expo-cli`
- Expo Go app på din iPhone (til testing)

### Installation

```bash
npm install
```

### Development

```bash
npm start
```

Dette starter Expo development server. Du kan derefter:

1. **Scan QR-koden** med Expo Go app på din iPhone
2. **Tryk 'i'** for at åbne iOS Simulator (kræver Mac)
3. **Tryk 'a'** for at åbne Android Emulator

### Test på iPhone Simulator (Mac)

```bash
npm run ios
```

Dette åbner automatisk iOS Simulator og kører appen.

### Test på rigtig iPhone

1. Sørg for at din iPhone og computer er på samme WiFi
2. Kør `npm start`
3. Åbn Expo Go app på iPhone
4. Scan QR-koden fra terminalen
5. Appen loader automatisk!

## 📁 Projektstruktur

```
Farbora/
├── App.tsx                 # Root component
├── app.json                # Expo config
├── screens/
│   └── FeedScreen.tsx      # Main feed screen
├── components/
│   ├── Header.tsx          # Top navigation
│   ├── PostCreator.tsx     # Post creation trigger
│   ├── PostCard.tsx        # Individual post display
│   └── modals/
│       ├── RealPostModal.tsx    # Upload real photo
│       ├── DigitalPostModal.tsx # Build digital outfit
│       └── RemixModal.tsx       # Remix digital outfit
├── types/
│   └── post.ts             # TypeScript types
└── lib/
    └── mockData.ts         # Mock data for MVP
```

## 🎨 Design Philosophy

- **Modern & Clean**: Gradient accents (pink → purple)
- **Mobile-first**: Native feel, smooth scrolling
- **Visual Hierarchy**: Klar forskel mellem real/digital posts
- **Engagement-focused**: Likes, remix, save prominent

## 🔮 Tech Stack

- **React Native** - Native mobile framework
- **Expo** - Development platform
- **TypeScript** - Type safety
- **Expo Image Picker** - Image upload
- **Expo Linear Gradient** - Gradient effects
- **Ionicons** - Icon library
- **date-fns** - Date formatting

## 📱 Platform Support

- ✅ iOS (iPhone & iPad)
- ✅ Android
- ⚠️ Web (ikke optimalt - brug native app)

## 💡 Næste Steps

1. **Backend Integration**
   - API endpoints for posts
   - User authentication
   - Image upload (Cloudinary/S3)
   - Outfit generation API

2. **AI Features**
   - Product extraction fra links
   - Outfit generation
   - Style suggestions

3. **Social Features**
   - User profiles
   - Follow system
   - Comments
   - Notifications

4. **Monetization**
   - Affiliate tracking
   - Creator dashboard
   - Brand partnerships

5. **App Store**
   - Build med EAS Build
   - Submit til App Store & Google Play

## 📝 Notes

- MVP bruger mock data
- Image upload virker med Expo Image Picker
- Outfit generation er simulated (kræver AI service)
- Remix fungerer, men genererer ikke nye posts endnu

## 🛠️ Build for Production

### iOS

```bash
eas build --platform ios --profile production
```

### Android

```bash
eas build --platform android --profile production
```

(Kræver EAS account - gratis tier tilgængelig)

## 🤝 Contributing

Dette er et MVP projekt. Feedback og forslag er velkomne!

---

**Built with ❤️ for Gen Z fashion lovers**
