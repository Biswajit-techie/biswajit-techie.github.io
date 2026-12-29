# EgPay — Flat Single-Folder System

Connected deployment ID: `AKfycbzTNpbp4Uaiga-mtSgQC44UZPAD3RhYSULlLe5-SpH6MLxG0j6J3Zu7Pdjn-hBJLMzjMA`  
Default Apps Script Web App URL: `https://script.google.com/macros/s/AKfycbzTNpbp4Uaiga-mtSgQC44UZPAD3RhYSULlLe5-SpH6MLxG0j6J3Zu7Pdjn-hBJLMzjMA/exec`

All files are directly inside one single folder (`egpay/`) with NO subfolders:
- `index.html` — Landing, Merchant Login & Registration
- `dashboard.html` — Metrics, Payment Link Builder, QR Code & Share controls
- `pay.html` — Customer Checkout (`?c=CODE&d=ENCRYPTED_PAYLOAD`) + UPI Intent
- `transactions.html` — Searchable & filterable transaction history
- `settings.html` — API endpoint, encryption key, connection test & profile
- `app.css` — Shared styling
- `api.js`, `auth.js`, `crypto.js` — Shared client logic
- `Code.gs` — Google Sheets backend script
