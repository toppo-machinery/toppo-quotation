# TOPPO Vercel Quotation Link System

This project turns your quotation HTML files into an online quotation directory.

## Folder rule

Put your quotation HTML files into product category folders:

```text
public/quotes/Corrugated/
public/quotes/CZ-Purlin/
public/quotes/Double/
public/quotes/Embossing/
public/quotes/Floor-Decking/
public/quotes/Glazed/
public/quotes/IBR/
public/quotes/Ridge-Cap/
```

Example:

```text
public/quotes/IBR/nigeria-ibr-machine-quote.html
```

After you upload the new HTML file to GitHub, Vercel will rebuild automatically.
The homepage will show the new quotation link automatically. You do not need to edit code.

## Vercel settings

When importing this repository into Vercel, use:

```text
Framework Preset: Other
Build Command: npm run build
Output Directory: public
Install Command: npm install
```

The included `vercel.json` already sets these values.

## Local test

```bash
npm install
npm run build
npm start
```

Then open the local URL shown in terminal.

## Notes

- Only `.html` files inside `public/quotes` are listed.
- The system reads each file's `<title>` first as quotation name.
- If there is no `<title>`, it uses `<h1>`.
- If neither exists, it uses the file name.
- You may delete the sample quote after testing.
