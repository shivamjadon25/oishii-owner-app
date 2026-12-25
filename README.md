# Oishii Owner App (Android APK)

Standalone owner management app for **Oishii Cloud Box**, connected live to `https://oishiicloud-lge1.onrender.com`.

## Features
- **Same logo** as the customer website (used in lock screen, header, and Android app icon)
- **Notification / Status bar safe-area handling** (native Capacitor `StatusBar` plugin + `env(safe-area-inset-*)` CSS insets)
- **PIN lock screen** (default `1234`, configurable via `VITE_OWNER_PIN`)
- **Live Orders:** Real-time Socket.io updates with chime & vibration on new orders, Accept/Preparing/Out for Delivery/Delivered/Decline controls, tap-to-call, and tap-to-open Maps
- **Menu Manager:** Add/edit dishes, price, prep time, description, photo URL, instant **In Stock / Sold Out** and **Visible / Hidden** toggles synced live to the customer website
- **Kitchen & Accounts:** Big **Open / Closed** toggle, operating hours editor, today's sales vs expenses, and quick expense logger

## How to Get Your Installable APK (Free, No Android Studio Needed)
1. Push this `owner-app/` folder to a new GitHub repository (`main` branch).
2. Open the **Actions** tab in GitHub — `Build Oishii Owner APK` runs automatically (~3 mins).
3. Click the finished workflow run → download **`OishiiOwner-APK`** → unzip and install `OishiiOwner.apk` on your Android phone.

## Local Preview
```bash
npm install
npm run dev
```
# oishii-owner-app
