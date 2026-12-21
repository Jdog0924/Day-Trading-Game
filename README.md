# Sutton Markets

A browser-based day trading simulator built as a learning and portfolio project.

## Current features

- $100,000 starting virtual balance
- Simulated stock prices that update rapidly during regular market hours
- Separate Stocks and Crypto modes
- Crypto practice available 24/7, including BTC, ETH, SOL, XRP, DOGE, SHIB, and meme coins PEPE, BONK, WIF, and FLOKI
- Stock trading disabled outside the regular U.S. market session and on recognized market holidays
- Fast simulated crypto price and ticker updates
- Watchlist with eight fictionalized, illustrative price feeds for well-known ticker symbols
- Whole-share market buy and sell orders
- Limit buy and sell orders that wait for the simulated price to reach the user's limit
- Reserved buying power and shares to prevent pending orders from being double-spent or double-sold
- Pending-order review and cancellation
- Automatic simulated limit fills, recorded in recent trade history
- Cash, buying power, portfolio value, and return tracking
- Average cost basis and unrealized profit/loss for open positions
- Recent trade history
- One-click CSV export of the full completed trade history, including order type and execution totals
- Local browser save state, including positions and trade history
- Responsive layout for desktop and mobile
- Resettable virtual account

## Run locally

No build tools or dependencies are required.

1. Clone or download this repository.
2. Open `index.html` in a modern browser.

The simulator stores account data in the browser's local storage. Clearing site data or using a different browser/device will not transfer the account.

## Deploy to Vercel

The repository includes a `vercel.json` configuration for a static HTML deployment. Connect this GitHub repository to Vercel, choose the **Other** framework preset, and use the repository root as the output directory. No build command or environment variables are required.

## Validation

GitHub Actions checks the inline JavaScript syntax and patch whitespace on pushes and pull requests. The simulator should still be tested in a browser on desktop and mobile before release.

## Important

This is an educational simulation. Stock and crypto prices are generated locally and are not live quotes. Crypto practice is available 24/7. Stock trading is restricted to the regular U.S. session, 9:30 AM-4:00 PM Eastern, on weekdays excluding market holidays. Orders are simulated, no real money or brokerage account is connected, and this project is not investment advice.

## Roadmap

- Add richer market sessions and historical chart ranges
- Add stop orders and additional risk controls
- Add learning challenges and performance analytics
- Add optional live market data through a properly configured data provider
