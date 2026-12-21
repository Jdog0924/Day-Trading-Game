# Sutton Markets

A browser-based day trading simulator built as a learning and portfolio project.

## Current features

- $100,000 starting virtual balance
- Simulated stock prices that update during a session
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
- Validated local browser save state, including positions, pending orders, and trade history
- Daily return baseline that resets on the local calendar day
- Market simulation pauses while the browser tab is hidden
- Chart ranges labeled by the actual number of retained data points
- Responsive layout for desktop and mobile
- Resettable virtual account

## Run locally

No build tools or dependencies are required.

1. Clone or download this repository.
2. Open `index.html` in a modern browser.

The simulator stores account data in the browser's local storage. Clearing site data or using a different browser/device will not transfer the account.

## Tests

Run the dependency-free JavaScript and interface smoke test with `node tests/smoke.mjs`.

## Deploy to Vercel

The repository includes a `vercel.json` configuration for a static HTML deployment. Connect this GitHub repository to Vercel, choose the **Other** framework preset, and use the repository root as the output directory. No build command or environment variables are required.

## Important

This is an educational simulation. Market prices are generated locally and are not live quotes. Orders are simulated, no real money or brokerage account is connected, and this project is not investment advice.

## Roadmap

- Add richer market sessions and historical chart ranges
- Add stop orders and additional risk controls
- Add learning challenges and performance analytics
- Add optional live market data through a properly configured data provider


## Simulation only

This is a local educational simulator. It does not connect to a broker, place real orders, or provide live market data. Prices are generated for gameplay and are not investment information.
