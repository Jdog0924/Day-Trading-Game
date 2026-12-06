# Sutton Markets

A browser-based day trading simulator built as a learning and portfolio project.

## Current features

- $100,000 starting virtual balance
- Simulated stock prices that update during a session
- Watchlist with eight fictionalized, illustrative price feeds for well-known ticker symbols
- Buy and sell orders using whole shares
- Cash, buying power, portfolio value, and return tracking
- Average cost basis and unrealized profit/loss for open positions
- Recent trade history
- Local browser save state, including positions and trade history
- Responsive layout for desktop and mobile
- Resettable virtual account

## Run locally

No build tools or dependencies are required.

1. Clone or download this repository.
2. Open `index.html` in a modern browser.

The simulator stores account data in the browser's local storage. Clearing site data or using a different browser/device will not transfer the account.

## Important

This is an educational simulation. Market prices are generated locally and are not live quotes. Orders are simulated, no real money or brokerage account is connected, and this project is not investment advice.

## Roadmap

- Add richer market sessions and historical chart ranges
- Add order types and risk controls
- Add learning challenges and performance analytics
- Add optional live market data through a properly configured data provider
