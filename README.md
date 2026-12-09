# Tapdrop website

The product site for [Tapdrop](https://github.com/sabny1/tapdrop): about, docs and the Android/Seeker download.

Plain HTML, CSS and a little JavaScript. No build step and no dependencies.

```
index.html           About: hero tap demo, how it works, fees, CoinGecko and Seeker
docs/index.html      Documentation
download/index.html  Download page (APK link, checksum, Android and Seeker install paths)
assets/              styles.css, main.js, images
```

## Preview locally

Any static file server works, for example:

```bash
npx serve .
```

## Deploy

Import the repository on Vercel or Netlify. There is no build command, and the output directory is the repository root.

## When the APK changes

The download page links to `releases/latest/download/tapdrop.apk` on the app repository, so a new release is picked up automatically. Update the SHA-256 and size on `download/index.html` (and the size in `index.html`) when you publish a different APK. Get the hash with:

```powershell
Get-FileHash .\tapdrop.apk -Algorithm SHA256
```

After the site has its final domain, change the `og:image` URL in each page to an absolute one (for example `https://your-domain/assets/img/og.png`), because social cards need an absolute URL.

## Notes

- Fonts (Bricolage Grotesque, IBM Plex Sans and Mono) load from Google Fonts. Self-host them if you don't want that request.
- The screenshots are from the app repository (`docs/screenshots`).
- Tapdrop can be used anywhere in the world where paying with crypto is allowed. In Indonesia, crypto assets can't be used as a means of payment.
