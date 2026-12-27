# Client birthdays

A private web app that reads a client list from Excel, works out birthdays from Malaysian MyKad numbers, and shows them on a dashboard. It runs entirely in the browser. **This repository holds only code. Never add client data to it.**

## How the data is protected

- The Excel file is read on the device. The page's security policy blocks it from sending data to any server.
- The list is stored only in encrypted form: AES-256-GCM, with a key made from the passphrase by Argon2id (64 MB, 3 passes).
- The copy saved to Google Drive is the same encrypted file. Google never receives the passphrase.
- The app locks after inactivity and when it is left in the background, and clears the decrypted data from memory. If "Never" is chosen, the key is kept in that browser's storage, and the device's own screen lock is the only protection there.
- Sensitive columns are covered until tapped, or can be left out completely.

What it cannot protect against: a passphrase that someone else knows, a device with malware, or someone who can change this repository. Keep two-factor sign-in on for GitHub and Google.

## Changing the app

    npm install
    npm test
    npm run build

The build writes the finished app to `docs/`, which GitHub Pages serves.
