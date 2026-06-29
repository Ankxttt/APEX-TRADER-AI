<div align="center">

# 📈 ApexTrader AI

### Zero-Loss Stock Predictor & Portfolio Simulator

**A real-time stock trading dashboard with AI-powered price prediction engines, simulated portfolio management, and live market sentiment analysis — built entirely with vanilla JavaScript.**

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript_ES6+-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Chart.js](https://img.shields.io/badge/Chart.js-FF6384?style=for-the-badge&logo=chartdotjs&logoColor=white)](https://www.chartjs.org/)

[Live Demo](#-quick-start) · [Features](#-features-at-a-glance) · [Architecture](#-architecture) · [Algorithms](#-prediction-engines--algorithms)

</div>

---

## 🎯 Project Overview

ApexTrader AI is a **full-featured stock trading simulator** that combines real-time market simulation with **three quantitative prediction models** — all implemented from scratch without any ML libraries or frontend frameworks.

The application tracks **6 major stocks** (AAPL, TSLA, NVDA, AMZN, MSFT, GOOGL) with live-updating prices, allows users to trade with simulated funds, and forecasts future prices using **Monte Carlo simulation**, **Polynomial Regression**, and a **Technical Indicator Ensemble**.

> **Why vanilla JavaScript?** To demonstrate strong fundamentals — DOM manipulation, state management, event-driven architecture, and complex mathematical algorithms — without hiding behind framework abstractions.

---

## ✨ Features at a Glance

<table>
<tr>
<td width="50%">

### 🤖 AI Prediction Engines
- **Monte Carlo Simulator** — 100-path GBM simulation with confidence bands
- **Polynomial Regression** — Quadratic curve fitting via Cramer's Rule
- **Technical Indicator Ensemble** — RSI, MACD, SMA/EMA composite signals

</td>
<td width="50%">

### 📊 Real-Time Market Simulation
- Live price ticking every 2.5 seconds using random walk models
- 180-day historical data generation on initialization
- Per-stock configurable volatility and drift parameters

</td>
</tr>
<tr>
<td width="50%">

### 💼 Simulated Trading System
- Virtual $10,000 portfolio with buy/sell execution
- Average cost basis tracking across multiple purchases
- Real-time P&L calculations with percentage returns
- Portfolio persisted to `localStorage`

</td>
<td width="50%">

### 📰 News Sentiment Engine
- Event-driven news generation with bullish/bearish classification
- Impact scores that dynamically influence stock drift (~45s effect)
- Creates realistic market behavior and price reactions

</td>
</tr>
<tr>
<td width="50%">

### 🎨 Premium UI/UX
- Dark glassmorphism design with `backdrop-filter` effects
- Animated pulse indicators and toast notifications
- Responsive CSS Grid layout with custom scrollbars

</td>
<td width="50%">

### ⚡ Performance
- Selective DOM re-renders on price ticks
- Chart.js `update('none')` for animation-free live updates
- Zero-framework overhead — pure browser APIs

</td>
</tr>
</table>

---

## 🏗️ Architecture

```
stock-predictor/
│
├── index.html          # Semantic HTML5 dashboard layout (308 lines)
├── app.js              # Application engine — state, logic & engines (1,250 lines)
├── style.css           # Complete design system & responsive styles (1,266 lines)
├── package.json        # Project metadata & dev server config
└── README.md           # You are here
```

### System Design

```
┌─────────────────────────────────────────────────────────────────────┐
│                        ApexTrader AI                                │
├──────────────┬──────────────┬──────────────┬───────────────────────┤
│   UI Layer   │  Data Layer  │  Engine Layer│  Simulation Layer     │
├──────────────┼──────────────┼──────────────┼───────────────────────┤
│ Dashboard    │ Stock DB     │ Monte Carlo  │ Price Ticker Loop     │
│ Watchlist    │ Portfolio    │ Polynomial   │ Random Walk Model     │
│ Chart.js     │ News Feed    │ RSI/MACD/SMA │ News Event Generator  │
│ Trading Desk │ localStorage │ Consensus    │ Sentiment Overrides   │
│ Toast System │ State Mgmt   │ Scoring      │ Drift Adjustments     │
└──────────────┴──────────────┴──────────────┴───────────────────────┘
```

### Data Flow

```
User Selects Stock
       │
       ▼
┌──────────────┐     ┌───────────────┐     ┌──────────────────┐
│  Stock DB    │────▶│  Technical    │────▶│  Prediction      │
│  (6 stocks)  │     │  Analysis     │     │  Engine (x3)     │
└──────────────┘     │  RSI/MACD/SMA │     │  Monte Carlo     │
       │             └───────────────┘     │  Polynomial      │
       │                    │              │  AI Indicators    │
       ▼                    ▼              └────────┬─────────┘
┌──────────────┐     ┌───────────────┐              │
│  Real-Time   │     │  AI Consensus │              ▼
│  Price Feed  │────▶│  Signal       │     ┌──────────────────┐
│  (2.5s tick) │     │  BUY/SELL/HOLD│     │  Chart.js        │
└──────────────┘     └───────────────┘     │  Visualization   │
       │                                   │  + Forecast Bands│
       ▼                                   └──────────────────┘
┌──────────────┐
│  News Event  │──── Sentiment Override ──▶ Stock Drift Modifier
│  Generator   │     (18 ticks ≈ 45s)
└──────────────┘
```

---

## 🧠 Prediction Engines & Algorithms

### 1. Monte Carlo Simulator (Geometric Brownian Motion)

Simulates 100 potential price paths using the stochastic differential equation:

```
dS = S × (μdt + σdW)

Where:
  S = current stock price
  μ = expected return (estimated from last 20 closing prices)
  σ = stock volatility parameter
  dW = Wiener process increment (Box-Muller transform)
```

- Generates normally distributed random numbers via **Box-Muller Transform**
- Outputs the **mean trajectory** with **15th/85th percentile** confidence bands
- 15-day forward projection

### 2. Polynomial Regression (Curve Fitting)

Fits a **second-degree polynomial** to the last 30 data points:

```
y = ax² + bx + c
```

- Solves the **3×3 linear system** using **Cramer's Rule** (analytical matrix solution)
- Falls back to **linear regression** if the determinant is near-zero (degenerate case)
- Uncertainty bands expand over time using historical standard deviation

### 3. AI Technical Indicator Ensemble

Combines four classic technical indicators into a composite signal:

| Indicator | Period | Signal Logic |
|-----------|--------|-------------|
| **RSI** (Relative Strength Index) | 14-day | < 30 → Bullish (+1.5) · > 70 → Bearish (−1.5) |
| **SMA** (Simple Moving Average) | 14-day | Price > SMA → Bullish (+1.0) · Price < SMA → Bearish (−1.0) |
| **MACD** (EMA-12 − EMA-26) | 12/26-day | Positive → Bullish (+0.5) · Negative → Bearish (−0.5) |

**Consensus Score** ranges from −3 to +3 and maps to:

```
Score ≥ +2.0  →  STRONG BUY   (Confidence: 75-95%)
Score ≥ +0.5  →  BUY          (Confidence: 55-75%)
Score ≤ −2.0  →  STRONG SELL  (Confidence: 75-95%)
Score ≤ −0.5  →  SELL         (Confidence: 55-75%)
Otherwise     →  HOLD         (Confidence: ~50%)
```

---

## 🛠️ Tech Stack

| Technology | Role | Why This Choice |
|-----------|------|----------------|
| **Vanilla JavaScript (ES6+)** | Application logic & state management | Demonstrates pure JS mastery without framework overhead |
| **HTML5** | Semantic document structure | Accessible, SEO-friendly markup |
| **CSS3** | Design system & responsive layout | Custom properties, CSS Grid, glassmorphism, animations |
| **Chart.js** | Data visualization | Performant canvas-based charting with real-time update support |
| **Font Awesome 6.4** | Iconography | Professional icon set for dashboard UI |
| **Google Fonts (Outfit)** | Typography | Modern, clean typeface for financial data display |
| **localStorage API** | Client-side persistence | Portfolio state survives page refresh with error recovery |
| **http-server** | Development server | Lightweight local serving via npm |

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v14 or higher)
- npm (comes with Node.js)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/stock-predictor.git

# Navigate to the project directory
cd stock-predictor

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at **`http://localhost:3000`**

### Alternative (No Node.js Required)
Simply open `index.html` in any modern browser — the app works completely client-side with CDN dependencies.

---

## 📂 Code Walkthrough

### `app.js` — The Application Engine (1,250 lines)

| Lines | Module | Description |
|-------|--------|-------------|
| 1–50 | **Configuration** | Stock database (6 stocks with metadata), constants, news templates |
| 56–76 | **Initialization** | Boots historical data, portfolio, event listeners, starts ticker |
| 79–165 | **Data Generation** | 180-day random walk history & localStorage portfolio management |
| 166–288 | **Event System** | Search, reset, model selector, timeline tabs, buy/sell, quantity controls |
| 290–566 | **Render Pipeline** | Watchlist, header, stats, trading desk, news feed, holdings, balance |
| 568–652 | **Ticker Loop** | Real-time price updates & random news generation (10% per tick) |
| 654–712 | **Trading Logic** | Buy/sell execution with average cost basis tracking |
| 714–813 | **Technical Analysis** | RSI-14, SMA-14, EMA-12/26, MACD, consensus scoring engine |
| 815–1007 | **Prediction Engines** | Monte Carlo (GBM), Polynomial Regression, Indicator Ensemble |
| 1009–1219 | **Visualization** | Chart.js config, dataset construction, prediction overlays, live updates |
| 1221–1250 | **Utilities** | Toast notification system with auto-dismiss |

### `style.css` — The Design System (1,266 lines)

- **CSS Custom Properties** — Centralized color palette, shadows, transitions
- **Glassmorphism** — `backdrop-filter: blur(16px)` with translucent card backgrounds
- **Animations** — Pulse, fade-in/out, slide-in keyframes
- **Responsive Grid** — `grid-template-columns: 2fr 1fr` dashboard layout
- **Custom Controls** — Toggle switches, quantity spinners, segmented tabs

---

## 💡 Key Technical Highlights

<details>
<summary><b>🔢 Mathematical Algorithms Implemented</b></summary>

| Algorithm | Application |
|-----------|-------------|
| Geometric Brownian Motion (GBM) | Monte Carlo price path simulation |
| Box-Muller Transform | Normal distribution random number generation |
| Cramer's Rule | 3×3 matrix solution for polynomial coefficients |
| Exponential Moving Average | EMA-12 and EMA-26 for MACD signal |
| Relative Strength Index | 14-period overbought/oversold detection |
| Standard Deviation | Uncertainty band calculations |
| Weighted Consensus Scoring | Multi-indicator signal aggregation |
| Random Walk Model | Real-time price tick simulation |

</details>

<details>
<summary><b>⚡ Performance Optimizations</b></summary>

- **Selective rendering** — Only the selected stock triggers full chart updates
- **Animation-free chart updates** — `chartInstance.update('none')` avoids layout thrashing
- **Efficient DOM updates** — Targeted `innerHTML` updates instead of full page re-renders
- **Deep clone on init** — `JSON.parse(JSON.stringify())` ensures stock database immutability
- **Capped data structures** — News feed limited to 10 items to prevent memory growth

</details>

<details>
<summary><b>🏛️ Design Patterns Used</b></summary>

- **Observer-like pattern** — Event listeners respond to user interactions and trigger render cascades
- **State machine** — Trading mode toggles between BUY/SELL with corresponding UI state changes
- **Module pattern** — Grouped functions by concern (render, compute, trade, simulate)
- **Template method** — News generation uses template pools with configurable parameters
- **Strategy pattern** — Prediction model selector dynamically dispatches to different forecast engines

</details>

---

## 🎨 UI Design Details

| Design Element | Implementation |
|---|---|
| **Color Scheme** | Dark theme with indigo primary (`#6366f1`), emerald success (`#10b981`), red danger (`#ef4444`) |
| **Glassmorphism** | `backdrop-filter: blur(16px)` with `rgba` backgrounds and subtle borders |
| **Typography** | Outfit font family with tabular-nums for financial data alignment |
| **Animations** | CSS keyframes for pulse, fadeIn, fadeOut, slideIn transitions |
| **Layout** | CSS Grid (2fr 1fr) with flexbox sidebar — fully responsive |
| **Micro-interactions** | Hover transforms (`translateX(3px)`), glow shadows, active state indicators |

---

## 📌 Roadmap & Future Enhancements

- [ ] WebSocket integration for real market data feeds
- [ ] Candlestick chart visualization (OHLC)
- [ ] Additional prediction models (LSTM neural network, ARIMA)
- [ ] Multi-currency support
- [ ] Portfolio analytics dashboard with historical performance charts
- [ ] Mobile-responsive layout
- [ ] User authentication with cloud-synced portfolios

---

## 🤝 Contributing

Contributions are welcome! Feel free to:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

<div align="center">

**Built with ❤️ and vanilla JavaScript**

*If you found this project interesting, please consider giving it a ⭐*

</div>
