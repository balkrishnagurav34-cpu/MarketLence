# MarketLens — Pune Supermarket Profit Intelligence

A dataset-driven, responsive frontend dashboard built with HTML, CSS and vanilla JavaScript.

## Run
1. Extract the ZIP.
2. Open this folder in VS Code.
3. Use Live Server on `index.html` (recommended), or open the HTML file in a modern browser.
4. The dashboard loads all 3,840 records from `data.js`.

## Features
- Branch and month filters
- Revenue, net sales, profit, margin and average order value KPIs
- Branch revenue/profit comparison
- Monthly revenue and profit trend
- Lowest-profit products
- Category profit margin comparison
- Payment method popularity
- Repeat-customer analysis (>5 orders)
- Discount-band profit impact
- Management action recommendations
- Transaction search, loss/profit filter and CSV export
- Responsive layout and persistent dark mode

## Data
`data.js` contains the supplied CSV records for fast client-side loading. The original CSV is also included for reference. Amounts are in INR.

## Definitions
- Gross revenue = sum of Revenue (before discounts).
- Net sales = sum of Net Sales (after discounts).
- Profit = sum of Profit from the provided dataset.
- Profit margin = total profit / total net sales × 100.
- Average order value (AOV) = total net sales / distinct Order ID count.
- Payment popularity = count of transaction records per payment mode.
- Repeat customer = customer with more than 5 distinct order IDs.

## Note
This is a frontend analytics project using the provided dataset. It is not connected to a live supermarket database. For production use, add authentication, backend APIs, database storage, validation and access control.
