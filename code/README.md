# Rangtali Garba Pass Desk

**Live website:** Add your GitHub Pages URL here after publishing.

A responsive, one-page Garba pass desk for Rangtali Garba, Sola, Ahmedabad. It supports pass inventory, sales, cancellations, search, daily reporting and a schedule.

## Screenshot
Add a screenshot of the completed website here.

## Technologies
- HTML5 and CSS3
- JavaScript ES6 modules
- Browser localStorage
- Fetch API and async/await
- GitHub Pages

## Features
- Single, Couple and Kids pass inventory with remaining places
- 10% discount for sales of five or more passes
- ₹100 parking charge per sale
- Maximum six passes per sale
- Cancellation fee of ₹50 per pass and refund calculation
- Search by customer name or phone number
- Daily collection and cancellation-fee report
- Persistent sales saved under `rangtaliSales`
- Four-entry event schedule loaded from `schedule.json`

## Run locally
ES modules and fetch require a local web server; do not open `index.html` using a `file://` URL.

1. Open this folder in Visual Studio Code.
2. Install the Live Server extension.
3. Right-click `index.html`.
4. Choose **Open with Live Server**.

## Assessment test sequence
Use Reset day first, then run T1–T10 in order as described in the M1-A1 assessment PDF. Refresh the browser before testing persistence and schedule loading.

## Project structure
```text
rangtali-garba-desk/
├── index.html
├── style.css
├── schedule.json
├── README.md
├── js/
│   ├── desk.js
│   ├── pricing.js
│   ├── storage.js
│   └── main.js
└── planning/
    ├── data-flow.png
    └── checklist.png
```
