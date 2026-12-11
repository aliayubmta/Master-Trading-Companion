# AI Forex Scalper — Step-by-Step Deployment Guide (Demo & Live)

This guide walks you step by step through deploying **AI Forex Scalper** on your **Exness MT5 Standard** account—from initial setup and **Demo forward testing** (`Exness-MT5Trial*`, including `Exness-MT5Trial10`) all the way to **Live trading authorization** (`Exness-MT5Real*`).

> **Important Risk & Performance Notice**: Trading Forex and Gold (`XAUUSD`) involves substantial risk of loss. Automated tools never guarantee profits, zero losses, fixed daily returns, or 100% accuracy. Always validate on Demo first and begin Live trading in **Live-Validation Mode (`0.10%` risk per trade)**.

---

## Before You Start: How Execution Works (One-APK & 24/5 VPS Architecture)

MetaTrader 5 for Android cannot execute MQL5 Expert Advisors natively. To ensure reliable 24/5 automated trading without needing a PC left on at home:

1. **You control everything** from the **AI Forex Scalper Web Dashboard, Desktop App, or single Android APK**.
2. **All automated execution** runs inside an isolated **Windows VPS** running the official **MetaTrader 5 Desktop Terminal**, the **MQL5 Expert Advisor**, and the **Python AI Engine**.
3. Even if you close the app or turn off your phone, your **Windows VPS continues monitoring markets, enforcing stop-losses, and executing trades 24/5**.

![AI Forex Scalper System Architecture](/src/assets/images/deploy_step1_architecture_1796317406566.jpg)

---

## Step 1: Create Your Account & Launch Easy Mode

1. Open **AI Forex Scalper** in your browser or Android APK.
2. Click **Create Trader Account** (or **Continue with Guided Beginner Sandbox** to test immediately).
3. Keep **Easy Mode** enabled (default) to start in the **9-Step Guided Setup Wizard**.

---

## Step 2: Connect Your Exness MT5 Standard Account

1. In **Step 2 (Exness MT5 Connection)**, open **Exness MT5 Server**:
   - Choose your Demo server (`Exness-MT5Trial` through `Exness-MT5Trial20`, including **`Exness-MT5Trial10`**), or Live server (`Exness-MT5Real` through `Exness-MT5Real40`).
   - For any unlisted server, pick **Other / Enter Custom Exness MT5 Server...** and type it directly.
2. Enter your **MT5 Account Login Number** and **MT5 Trading Password** *(never your Personal Area password)*.
3. Click **Verify Compatibility & Connect** (auto-detects symbol suffixes like `XAUUSDm` and checks hedging/leverage).

![Exness MT5 Connection Wizard](/src/assets/images/deploy_step2_exness_mt5_1796317408203.jpg)

---

## Step 3: Select Instruments & Configure RiskGuard Capital Protection

1. Select **XAUUSD (Gold)** and any of the 7 Major Forex pairs (`EURUSD`, `GBPUSD`, `USDJPY`, `USDCHF`, `USDCAD`, `AUDUSD`, `NZDUSD`).
2. Keep default **RiskGuard** protection enabled:
   - `0.25%` default risk/trade (`0.50%` hard max), `0.10%` Live-Validation mode, `2.0%` daily loss limit, `6.0%` max drawdown, max `3` open positions, Correlation Guard, and High-Impact News Blackout filter.

![Instruments and RiskGuard Capital Protection](/src/assets/images/deploy_step3_risk_instruments_1796317408498.jpg)

---

## Step 4: Deploy Your Windows VPS (Option A or Option B)

- **Option A — Managed Cloud Windows VPS (Recommended for Beginners)**: Choose a region near your Exness server and click **Provision Managed VPS**. MT5 Desktop, MQL5 EA, Python AI, and 24/5 Health Monitor install automatically.
- **Option B — Customer-Owned Windows VPS**: Generate and download the signed `.ps1` setup assistant on your own Windows VPS and select **Run with PowerShell** (no manual config editing).

![Managed vs Customer-Owned Windows VPS Hosting](/src/assets/images/deploy_step4_vps_hosting_1796317409289.jpg)

---

## Step 5: Run Resilience Checks, OOS Backtests & Demo Forward Testing

1. Run the **Resilience & Failover Check** (Broker Reconnect, VPS Restart Recovery, Emergency Stop).
2. Run a 30–90 day backtest in **Backtesting Lab** and confirm Out-of-Sample Profit Factor and Drawdown pass acceptance gates.
3. Run your scalper in **DEMO** mode on `Exness-MT5Trial*` (recommended **14–28 days**) while reviewing trades in the **Self-Learning AI** Knowledge Base.

![Out-of-Sample Backtest and Resilience Verification](/src/assets/images/deploy_step5_demo_backtest_1796317410719.jpg)

---

## Step 6: Pass All 6 Safety Gates & Authorize Live Trading

1. Update Step 2 with your Live Exness MT5 server (`Exness-MT5Real*`), Live login, and Live trading password.
2. Verify all **6 Readiness Gates** show **Passed**, keep **Live-Validation Mode (`0.10%` risk)** active initially, acknowledge the risk notice, and click **Authorize Live Trading**.
3. Start trading on your **Trading Dashboard** and optionally link **Telegram Alerts** in **Alerts & Billing**. Use **Emergency Stop** anytime to flatten positions immediately.

![Live Trading Authorization and Emergency Controls](/src/assets/images/deploy_step6_live_activation_1796317410134.jpg)
