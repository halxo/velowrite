# Code Signing & Notarization Guide

VeloWrite's GitHub Actions release pipeline (`.github/workflows/release.yml`) is pre-wired for automated code signing on **Windows** and **macOS**. When the secrets below are absent, builds remain unsigned; as soon as you add them under **GitHub Repository → Settings → Secrets and variables → Actions**, every tagged release is signed automatically.

## Windows (Remove SmartScreen Warning)

Add these repository secrets for standard EV/OV `.pfx` signing (or configure Azure Trusted Signing):

- `WIN_CSC_LINK` — Base64-encoded `.pfx` certificate (or HTTPS URL to the certificate)
- `WIN_CSC_KEY_PASSWORD` — Password for the `.pfx` private key

## macOS (Developer ID + Apple Notarization)

Add these repository secrets to sign and notarize the Universal `.dmg` for Gatekeeper:

- `CSC_LINK` — Base64-encoded Developer ID Application `.p12` certificate
- `CSC_KEY_PASSWORD` — Password for the `.p12` certificate
- `APPLE_ID` — Apple Developer account email
- `APPLE_APP_SPECIFIC_PASSWORD` — App-specific password generated at appleid.apple.com
- `APPLE_TEAM_ID` — 10-character Apple Developer Team ID
