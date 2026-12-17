# Security Policy

## Status and scope

Sutton Markets is a browser-only educational simulation. It uses generated prices and browser-local state. It does not connect to a brokerage, execute real trades, or process payments. The supported development line is `main`.

## Report a vulnerability

Do not publish exploit details in a public issue. Use GitHub's private vulnerability reporting feature from the repository's **Security** tab when enabled. Otherwise contact the repository owner privately through GitHub before disclosure.

## Initial review findings

- The inspected application stores the simulated account in `localStorage`. A visitor can edit that data in their own browser, so balances, positions, and trade history are not trustworthy records.
- Order validation rejects non-positive and fractional share quantities in the UI logic. Preserve server-side validation if a backend is ever added; browser validation alone is not a security boundary.
- This branch validates restored local state, discards malformed or inconsistent pending orders, and neutralizes spreadsheet formula prefixes in untrusted CSV text columns. Keep the export protection in place if new text columns are added.
- There is no real payment, brokerage, account, or admin service in the inspected implementation. Do not describe this prototype as handling real funds or live market orders.

## Required controls before expanding scope

- Continue to validate and normalize restored local state to avoid crashes from malformed or tampered browser data.
- If accounts or real trading are ever introduced, move balances, prices, order validation, authorization, and execution to a trusted backend. Never trust a client-supplied price, quantity, role, or payment status.
- Add idempotency, audit logs, fraud controls, and independent financial/legal review before any real-money functionality.

Only test systems and accounts you own or are explicitly authorized to assess.
