/**
 * ApexTrader AI - Application Logic
 * Zero-Loss Stock Predictor & Portfolio Simulator
 */

// --- CONSTANTS & CONFIGURATION ---
const INITIAL_BALANCE = 10000.00;
const TICK_INTERVAL = 2500; // 2.5 seconds simulated live ticks
const PREDICTION_DAYS = 15;

// Initial Stocks Definition
const STOCKS_DATABASE = {
    AAPL: { name: 'Apple Inc.', symbol: 'AAPL', price: 175.50, prevClose: 174.20, volatility: 0.015, drift: 0.0002, history: [], info: { marketCap: '2.73T', pe: '28.4', high52: '199.62', low52: '164.08', vol: '52.4M', yield: '0.55%' } },
    TSLA: { name: 'Tesla Inc.', symbol: 'TSLA', price: 180.20, prevClose: 184.50, volatility: 0.035, drift: -0.0005, history: [], info: { marketCap: '573B', pe: '42.1', high52: '299.29', low52: '138.80', vol: '88.1M', yield: 'N/A' } },
    NVDA: { name: 'NVIDIA Corp.', symbol: 'NVDA', price: 875.12, prevClose: 850.00, volatility: 0.040, drift: 0.0015, history: [], info: { marketCap: '2.19T', pe: '75.2', high52: '974.00', low52: '262.20', vol: '41.8M', yield: '0.02%' } },
    AMZN: { name: 'Amazon.com Inc.', symbol: 'AMZN', price: 178.15, prevClose: 176.40, volatility: 0.018, drift: 0.0004, history: [], info: { marketCap: '1.85T', pe: '60.8', high52: '189.77', low52: '97.71', vol: '36.2M', yield: 'N/A' } },
    MSFT: { name: 'Microsoft Corp.', symbol: 'MSFT', price: 415.60, prevClose: 416.42, volatility: 0.012, drift: 0.0003, history: [], info: { marketCap: '3.09T', pe: '36.5', high52: '430.82', low52: '315.18', vol: '22.8M', yield: '0.72%' } },
    GOOGL: { name: 'Alphabet Inc.', symbol: 'GOOGL', price: 151.60, prevClose: 150.10, volatility: 0.016, drift: 0.0001, history: [], info: { marketCap: '1.89T', pe: '26.1', high52: '160.22', low52: '102.63', vol: '28.5M', yield: 'N/A' } }
};

// News Templates pool to generate sentiment articles
const NEWS_TEMPLATES = [
    { text: "announces revolutionary new AI-driven product architecture", impact: 0.03, sentiment: "bullish", type: "product" },
    { text: "earnings report beats analyst expectations across all divisions", impact: 0.045, sentiment: "bullish", type: "earnings" },
    { text: "faces supply chain hurdles leading to short-term delivery delays", impact: -0.025, sentiment: "bearish", type: "supply" },
    { text: "CEO signals optimistic guidance for next fiscal quarter expansion", impact: 0.02, sentiment: "bullish", type: "guidance" },
    { text: "hit with regulatory probe regarding antitrust practices in Europe", impact: -0.035, sentiment: "bearish", type: "regulation" },
    { text: "invests $2 Billion in clean energy manufacturing and infrastructure", impact: 0.015, sentiment: "bullish", type: "investment" },
    { text: "patent filing hints at next-generation wearable consumer device launch", impact: 0.02, sentiment: "bullish", type: "product" },
    { text: "key executive resigns unexpectedly to pursue other opportunities", impact: -0.02, sentiment: "bearish", type: "executive" },
    { text: "secures major enterprise contract from federal agency partners", impact: 0.03, sentiment: "bullish", type: "contract" },
    { text: "unveils strategic partnerships expanding reach into Asian markets", impact: 0.025, sentiment: "bullish", type: "expansion" }
];

// --- APP STATE ---
let stocks = JSON.parse(JSON.stringify(STOCKS_DATABASE)); // deep clone base data
let selectedStockSymbol = "TSLA";
let chartInstance = null;
let currentTimelineDays = 90; // default 3 Months
let tradingMode = "BUY"; // "BUY" or "SELL"

// Simulated Portfolio structure
let portfolio = {
    cash: INITIAL_BALANCE,
    holdings: {} // e.g. { TSLA: { qty: 10, avgPrice: 175.50 } }
};

// News feed history
let newsFeed = [];

// Sentiment override list (applies short-term drift factors from news articles)
// e.g. { TSLA: { factor: 0.008, ticksRemaining: 12 } }
let newsSentimentOverrides = {};

// --- INITIALIZATION ---
window.addEventListener('DOMContentLoaded', () => {
    initPortfolio();
    initHistoricalData();
    generateInitialNews();
    
    // UI Event Listeners
    setupEventListeners();
    
    // Core Render Pass
    renderStockWatchlist();
    renderHeaderInfo();
    renderStats();
    renderTradingDesk();
    renderHoldings();
    renderNewsFeed();
    updateBalanceDisplay();
    updateChart();
    
    // Start Ticking Live Price Feed
    setInterval(stockTickerLoop, TICK_INTERVAL);
});

// Setup Initial Historical Prices (180 days back) using random walk
function initHistoricalData() {
    const today = new Date();
    Object.keys(stocks).forEach(symbol => {
        let stock = stocks[symbol];
        let currentSimPrice = stock.price * 0.90; // start slightly lower 180 days ago
        let prev = currentSimPrice;
        
        for (let i = 180; i >= 0; i--) {
            const date = new Date(today);
            date.setDate(today.getDate() - i);
            
            // Random Walk
            const changePct = (Math.random() - 0.49) * 2 * stock.volatility; // slightly positive drift
            currentSimPrice = currentSimPrice * (1 + changePct + stock.drift);
            
            // High, Low, Open, Close simulation
            const volatilitySpread = currentSimPrice * stock.volatility;
            const high = currentSimPrice + Math.abs(Math.random() * volatilitySpread);
            const low = currentSimPrice - Math.abs(Math.random() * volatilitySpread);
            const open = prev;
            const close = currentSimPrice;
            prev = close;
            
            stock.history.push({
                date: date.toISOString().split('T')[0],
                open: parseFloat(open.toFixed(2)),
                high: parseFloat(high.toFixed(2)),
                low: parseFloat(low.toFixed(2)),
                close: parseFloat(close.toFixed(2))
            });
        }
        
        // Sync current live price to final historical close
        stock.price = stock.history[stock.history.length - 1].close;
        stock.prevClose = stock.history[stock.history.length - 2].close;
    });
}

// Generate pre-loaded news so dashboard isn't empty at load
function generateInitialNews() {
    const symbols = Object.keys(stocks);
    for (let i = 0; i < 4; i++) {
        const symbol = symbols[Math.floor(Math.random() * symbols.length)];
        const template = NEWS_TEMPLATES[Math.floor(Math.random() * NEWS_TEMPLATES.length)];
        const timeAgo = (i * 15) + 5; // minutes ago
        
        newsFeed.unshift({
            id: Date.now() - i * 60000,
            symbol: symbol,
            companyName: stocks[symbol].name,
            headline: `${stocks[symbol].name} ${template.text}`,
            sentiment: template.sentiment,
            impact: template.impact,
            time: `${timeAgo}m ago`
        });
    }
}

// Initialize Virtual Portfolio from LocalStorage or Default
function initPortfolio() {
    const saved = localStorage.getItem('apex_trader_portfolio');
    if (saved) {
        try {
            portfolio = JSON.parse(saved);
        } catch (e) {
            console.error("Failed to parse local storage portfolio, resetting.", e);
            resetPortfolioData();
        }
    } else {
        resetPortfolioData();
    }
}

function savePortfolio() {
    localStorage.setItem('apex_trader_portfolio', JSON.stringify(portfolio));
}

function resetPortfolioData() {
    portfolio = {
        cash: INITIAL_BALANCE,
        holdings: {}
    };
    savePortfolio();
    showToast("Portfolio reset! $10,000.00 virtual cash credited.", "info");
}

// --- EVENT LISTENERS ---
function setupEventListeners() {
    // Stock Search Screener
    document.getElementById('stock-search').addEventListener('input', (e) => {
        renderStockWatchlist(e.target.value.trim());
    });
    
    // Reset Balance Trigger
    document.getElementById('reset-portfolio-btn').addEventListener('click', () => {
        if(confirm("Are you sure you want to reset your virtual portfolio? This will clear all holdings and reset cash to $10,000.00.")) {
            resetPortfolioData();
            updateBalanceDisplay();
            renderHoldings();
            renderTradingDesk();
            showToast("Virtual funds successfully reset.", "success");
        }
    });

    // Predictor Model Change
    document.getElementById('model-selector').addEventListener('change', () => {
        updateChart();
        renderHeaderInfo(); // update AI signal since model changed
    });

    // Toggle Prediction Overlay
    document.getElementById('toggle-prediction').addEventListener('change', () => {
        updateChart();
    });

    // Timeline Switcher tabs
    const timelineTabs = document.querySelectorAll('#chart-timeline .time-tab');
    timelineTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            timelineTabs.forEach(t => t.classList.remove('active'));
            e.target.classList.add('active');
            currentTimelineDays = parseInt(e.target.dataset.days);
            updateChart();
        });
    });

    // Buy/Sell Order desk tabs
    const buyTab = document.getElementById('tab-buy');
    const sellTab = document.getElementById('tab-sell');
    const executeBtn = document.getElementById('execute-trade-btn');
    
    buyTab.addEventListener('click', () => {
        tradingMode = "BUY";
        buyTab.classList.add('active');
        sellTab.classList.remove('active');
        executeBtn.classList.remove('btn-danger');
        executeBtn.classList.add('btn-primary');
        executeBtn.innerText = `BUY ${selectedStockSymbol} (Simulated)`;
        updateTradeCalculations();
    });

    sellTab.addEventListener('click', () => {
        tradingMode = "SELL";
        sellTab.classList.add('active');
        buyTab.classList.remove('active');
        executeBtn.classList.remove('btn-primary');
        executeBtn.classList.add('btn-danger');
        executeBtn.innerText = `SELL ${selectedStockSymbol} (Simulated)`;
        updateTradeCalculations();
    });

    // Trade quantity spinners
    const qtyInput = document.getElementById('trade-quantity');
    document.getElementById('qty-plus').addEventListener('click', () => {
        qtyInput.value = parseInt(qtyInput.value) + 1;
        updateTradeCalculations();
    });

    document.getElementById('qty-minus').addEventListener('click', () => {
        const val = parseInt(qtyInput.value);
        if (val > 1) {
            qtyInput.value = val - 1;
            updateTradeCalculations();
        }
    });

    qtyInput.addEventListener('input', () => {
        if(qtyInput.value === "" || parseInt(qtyInput.value) < 1) {
            qtyInput.value = 1;
        }
        updateTradeCalculations();
    });

    // Percent shortcuts hooks
    const percentBtns = document.querySelectorAll('.pct-btn');
    percentBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const pct = parseFloat(btn.dataset.pct);
            const currentStock = stocks[selectedStockSymbol];
            
            if (tradingMode === "BUY") {
                // Buy percentage of cash
                const allocateCash = portfolio.cash * pct;
                const buyQty = Math.floor(allocateCash / currentStock.price);
                qtyInput.value = buyQty > 0 ? buyQty : 1;
            } else {
                // Sell percentage of holding
                const owned = portfolio.holdings[selectedStockSymbol];
                if (owned && owned.qty > 0) {
                    const sellQty = Math.floor(owned.qty * pct);
                    qtyInput.value = sellQty > 0 ? sellQty : 1;
                } else {
                    qtyInput.value = 1;
                    showToast(`You do not own any ${selectedStockSymbol} shares to sell!`, "error");
                }
            }
            updateTradeCalculations();
        });
    });

    // Execute order trigger
    executeBtn.addEventListener('click', () => {
        const qty = parseInt(qtyInput.value);
        if (tradingMode === "BUY") {
            executeBuyOrder(selectedStockSymbol, qty);
        } else {
            executeSellOrder(selectedStockSymbol, qty);
        }
    });
}

// Switch Active Selected Stock
function selectStock(symbol) {
    if(!stocks[symbol]) return;
    selectedStockSymbol = symbol;
    
    // Update Watchlist Styles
    const items = document.querySelectorAll('.stock-item');
    items.forEach(item => {
        if(item.dataset.symbol === symbol) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
    
    // Sync UI elements
    renderHeaderInfo();
    renderStats();
    renderTradingDesk();
    updateChart();
    
    // Reset quantity inputs on stock change
    document.getElementById('trade-quantity').value = 1;
    updateTradeCalculations();
}

// --- RENDER PASSES ---

// Render Watchlist in Sidebar
function renderStockWatchlist(filter = "") {
    const list = document.getElementById('stock-watchlist');
    list.innerHTML = "";
    
    Object.keys(stocks).forEach(symbol => {
        const stock = stocks[symbol];
        
        // Search Filter
        if(filter !== "" && !symbol.toLowerCase().includes(filter.toLowerCase()) && !stock.name.toLowerCase().includes(filter.toLowerCase())) {
            return;
        }
        
        const change = stock.price - stock.prevClose;
        const changePct = (change / stock.prevClose) * 100;
        const isPos = change >= 0;
        
        const item = document.createElement('div');
        item.className = `stock-item ${symbol === selectedStockSymbol ? 'active' : ''}`;
        item.dataset.symbol = symbol;
        item.onclick = () => selectStock(symbol);
        
        item.innerHTML = `
            <div class="stock-item-left">
                <span class="stock-symbol">${symbol}</span>
                <span class="stock-name">${stock.name}</span>
            </div>
            <div class="stock-item-right">
                <span class="stock-price">$${stock.price.toFixed(2)}</span>
                <span class="stock-change ${isPos ? 'pos' : 'neg'}">
                    ${isPos ? '+' : ''}${changePct.toFixed(2)}%
                </span>
            </div>
        `;
        list.appendChild(item);
    });
}

// Render Header Block statistics & meters
function renderHeaderInfo() {
    const stock = stocks[selectedStockSymbol];
    const change = stock.price - stock.prevClose;
    const changePct = (change / stock.prevClose) * 100;
    const isPos = change >= 0;
    
    document.getElementById('header-ticker').innerText = stock.symbol;
    document.getElementById('header-company-name').innerText = stock.name;
    document.getElementById('header-price').innerText = `$${stock.price.toFixed(2)}`;
    
    const changeEl = document.getElementById('header-change');
    changeEl.className = `price-change ${isPos ? 'pos' : 'neg'}`;
    changeEl.innerText = `${isPos ? '+' : ''}${change.toFixed(2)} (${isPos ? '+' : ''}${changePct.toFixed(2)}%)`;
    
    // Compute AI prediction consensus for current stock
    const analysis = calculateTechnicalIndicators(stock.history);
    const signalWidget = document.getElementById('ai-consensus-signal');
    const signalConf = document.getElementById('ai-consensus-confidence');
    
    signalWidget.innerText = analysis.recommendation;
    signalConf.innerText = `Confidence: ${analysis.confidence}%`;
    
    // Style consensus signal badge
    signalWidget.className = "widget-value";
    if (analysis.recommendation.includes("BUY")) {
        signalWidget.classList.add("signal-buy");
    } else if (analysis.recommendation.includes("SELL")) {
        signalWidget.classList.add("signal-sell");
    } else {
        signalWidget.classList.add("signal-hold");
    }
    
    // Update Sentiment meter values
    const sentimentFill = document.getElementById('sentiment-fill-bar');
    const sentimentPercentageText = document.getElementById('sentiment-percentage');
    
    const bullishPct = Math.round(analysis.sentimentScore * 100);
    sentimentFill.style.width = `${bullishPct}%`;
    sentimentPercentageText.innerText = `${bullishPct}% Bullish`;
}

// Render Key Stats Panel
function renderStats() {
    const stock = stocks[selectedStockSymbol];
    document.getElementById('stat-mcap').innerText = stock.info.marketCap;
    document.getElementById('stat-pe').innerText = stock.info.pe;
    document.getElementById('stat-high').innerText = `$${stock.info.high52}`;
    document.getElementById('stat-low').innerText = `$${stock.info.low52}`;
    document.getElementById('stat-volume').innerText = stock.info.vol;
    document.getElementById('stat-yield').innerText = stock.info.yield;
}

// Render Order Desk calculations
function renderTradingDesk() {
    const stock = stocks[selectedStockSymbol];
    document.getElementById('trade-asset-symbol').innerText = stock.symbol;
    document.getElementById('trade-asset-price').innerText = `$${stock.price.toFixed(2)}`;
    
    const btn = document.getElementById('execute-trade-btn');
    if(tradingMode === "BUY") {
        btn.innerText = `BUY ${stock.symbol} (Simulated)`;
    } else {
        btn.innerText = `SELL ${stock.symbol} (Simulated)`;
    }
    
    updateTradeCalculations();
}

function updateTradeCalculations() {
    const price = stocks[selectedStockSymbol].price;
    const qty = parseInt(document.getElementById('trade-quantity').value) || 0;
    const total = price * qty;
    document.getElementById('trade-total-value').innerText = `$${total.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
}

// Render Live news list
function renderNewsFeed() {
    const list = document.getElementById('news-feed-list');
    list.innerHTML = "";
    
    if (newsFeed.length === 0) {
        list.innerHTML = '<div class="no-holdings-msg">No sentiment news alerts logged yet.</div>';
        return;
    }
    
    newsFeed.forEach(news => {
        const item = document.createElement('div');
        item.className = "news-item";
        
        item.innerHTML = `
            <div class="news-meta-row">
                <span class="news-ticker-tag">${news.symbol}</span>
                <span class="news-time">${news.time}</span>
            </div>
            <div class="news-title">${news.headline}</div>
            <div class="news-sentiment ${news.sentiment}">
                <i class="fa-solid ${news.sentiment === 'bullish' ? 'fa-arrow-trend-up' : 'fa-arrow-trend-down'}"></i>
                <span>${news.sentiment.toUpperCase()}</span>
            </div>
        `;
        list.appendChild(item);
    });
}

// Render Virtual Portfolio Holdings lists
function renderHoldings() {
    const tbody = document.getElementById('portfolio-holdings-body');
    const summaryText = document.getElementById('holdings-summary-text');
    tbody.innerHTML = "";
    
    const keys = Object.keys(portfolio.holdings);
    
    if (keys.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="7" class="no-holdings-msg">
                    <i class="fa-solid fa-folder-open" style="font-size: 1.5rem; margin-bottom: 0.5rem; display: block; color: var(--text-muted);"></i>
                    Your portfolio is currently empty. Execute simulated trades above!
                </td>
            </tr>
        `;
        summaryText.innerText = "0 Assets Owned";
        return;
    }
    
    summaryText.innerText = `${keys.length} Asset${keys.length > 1 ? 's' : ''} Owned`;
    
    keys.forEach(symbol => {
        const holding = portfolio.holdings[symbol];
        const stock = stocks[symbol];
        if(!stock) return;
        
        const currentPrice = stock.price;
        const totalCost = holding.qty * holding.avgPrice;
        const currentValue = holding.qty * currentPrice;
        const gainLoss = currentValue - totalCost;
        const gainLossPct = (gainLoss / totalCost) * 100;
        const isPos = gainLoss >= 0;
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <span class="tbl-ticker">${symbol}</span>
                <span class="tbl-name">${stock.name}</span>
            </td>
            <td>
                <div class="tbl-holdings-shares">${holding.qty} Share${holding.qty > 1 ? 's' : ''}</div>
                <div class="tbl-holdings-val">Simulated Position</div>
            </td>
            <td>$${holding.avgPrice.toFixed(2)}</td>
            <td>$${currentPrice.toFixed(2)}</td>
            <td class="text-bold">$${currentValue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td>
            <td>
                <span class="holdings-return-cell ${isPos ? 'pos' : 'neg'}">
                    <i class="fa-solid ${isPos ? 'fa-caret-up' : 'fa-caret-down'}"></i>
                    $${Math.abs(gainLoss).toFixed(2)} (${isPos ? '+' : ''}${gainLossPct.toFixed(2)}%)
                </span>
            </td>
            <td>
                <button class="btn-table-sell" onclick="triggerQuickSell('${symbol}')">
                    Quick Sell
                </button>
            </td>
        `;
        tbody.appendChild(tr);
    });
}

function triggerQuickSell(symbol) {
    const holding = portfolio.holdings[symbol];
    if(holding) {
        // Preset inputs to select this stock and fill owned quantity
        selectStock(symbol);
        document.getElementById('trade-quantity').value = holding.qty;
        tradingMode = "SELL";
        
        // Update tabs active coloring
        document.getElementById('tab-sell').classList.add('active');
        document.getElementById('tab-buy').classList.remove('active');
        const executeBtn = document.getElementById('execute-trade-btn');
        executeBtn.className = "btn btn-danger btn-block";
        executeBtn.innerText = `SELL ${symbol} (Simulated)`;
        
        updateTradeCalculations();
        showToast(`Ready to sell all shares of ${symbol}. Confirm order below.`, "info");
    }
}

// Update Top bar cash/portfolio displays
function updateBalanceDisplay() {
    let holdingsValue = 0;
    Object.keys(portfolio.holdings).forEach(symbol => {
        const stock = stocks[symbol];
        if (stock) {
            holdingsValue += portfolio.holdings[symbol].qty * stock.price;
        }
    });
    
    const totalPortfolioVal = portfolio.cash + holdingsValue;
    const gainLoss = totalPortfolioVal - INITIAL_BALANCE;
    const gainLossPct = (gainLoss / INITIAL_BALANCE) * 100;
    const isPos = gainLoss >= 0;
    
    document.getElementById('net-worth-value').innerText = `$${totalPortfolioVal.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    document.getElementById('cash-value').innerText = `$${portfolio.cash.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}`;
    
    const gainEl = document.getElementById('total-gain-value');
    gainEl.className = `detail-val ${isPos ? 'pos' : 'neg'}`;
    gainEl.innerText = `${isPos ? '+' : ''}$${gainLoss.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} (${isPos ? '+' : ''}${gainLossPct.toFixed(2)}%)`;
}

// --- SIMULATED REAL-TIME LOOP ---
function stockTickerLoop() {
    // Tick prices for all stocks
    Object.keys(stocks).forEach(symbol => {
        const stock = stocks[symbol];
        
        // Retrieve news overrides drift adjustments if exists
        let currentDrift = stock.drift;
        if (newsSentimentOverrides[symbol]) {
            const override = newsSentimentOverrides[symbol];
            currentDrift += override.factor;
            override.ticksRemaining--;
            if(override.ticksRemaining <= 0) {
                delete newsSentimentOverrides[symbol];
            }
        }
        
        // Random Walk tick formula: price * (1 + randomWalk + drift)
        // Volatility is scaled down because tick interval is 2.5s, not a full day
        const scaledVolatility = stock.volatility * 0.15;
        const tickMove = (Math.random() - 0.495) * 2 * scaledVolatility; // tiny bias upwards
        const multiplier = 1 + tickMove + (currentDrift * 0.05);
        
        const oldPrice = stock.price;
        stock.price = parseFloat((stock.price * multiplier).toFixed(2));
        
        // Log changes in watchlist, chart, trade desks
        if (symbol === selectedStockSymbol) {
            // Push tick to recent history close
            const lastHist = stock.history[stock.history.length - 1];
            if(lastHist) {
                lastHist.close = stock.price;
                if(stock.price > lastHist.high) lastHist.high = stock.price;
                if(stock.price < lastHist.low) lastHist.low = stock.price;
            }
            
            renderHeaderInfo();
            updateTradeCalculations();
            updateLiveChartPrice(stock.price);
        }
    });
    
    // Refresh Watchlist rendering & Balance calculations
    renderStockWatchlist();
    updateBalanceDisplay();
    renderHoldings();
    
    // News trigger event: 10% chance per tick
    if(Math.random() < 0.10) {
        generateLiveNewsEvent();
    }
}

// Generate a random news bulletin and apply market drift adjustments
function generateLiveNewsEvent() {
    const symbols = Object.keys(stocks);
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    const stock = stocks[symbol];
    const template = NEWS_TEMPLATES[Math.floor(Math.random() * NEWS_TEMPLATES.length)];
    
    const newAlert = {
        id: Date.now(),
        symbol: symbol,
        companyName: stock.name,
        headline: `${stock.name} ${template.text}`,
        sentiment: template.sentiment,
        impact: template.impact,
        time: "Just now"
    };
    
    // Add to news array, keep only last 10
    newsFeed.unshift(newAlert);
    if(newsFeed.length > 10) {
        newsFeed.pop();
    }
    
    // Apply sentiment override to drift parameter of stock for next 18 ticks (approx 45 seconds)
    newsSentimentOverrides[symbol] = {
        factor: template.sentiment === "bullish" ? template.impact * 0.08 : template.impact * 0.08,
        ticksRemaining: 18
    };
    
    renderNewsFeed();
    showToast(`NEWS: ${newAlert.headline}`, template.sentiment === "bullish" ? "success" : "error");
}

// --- SIMULATED TRADING LOGIC ---
function executeBuyOrder(symbol, qty) {
    const stock = stocks[symbol];
    if(!stock || qty <= 0) return;
    
    const cost = qty * stock.price;
    if(portfolio.cash < cost) {
        showToast("Insufficient virtual cash! Reduce quantity or sell other holdings.", "error");
        return;
    }
    
    portfolio.cash -= cost;
    
    if(portfolio.holdings[symbol]) {
        // recalculate average cost
        const existing = portfolio.holdings[symbol];
        const newQty = existing.qty + qty;
        const avgPrice = ((existing.qty * existing.avgPrice) + cost) / newQty;
        
        existing.qty = newQty;
        existing.avgPrice = parseFloat(avgPrice.toFixed(2));
    } else {
        portfolio.holdings[symbol] = {
            qty: qty,
            avgPrice: stock.price
        };
    }
    
    savePortfolio();
    updateBalanceDisplay();
    renderHoldings();
    updateTradeCalculations();
    showToast(`Successfully bought ${qty} shares of ${symbol} at $${stock.price.toFixed(2)}`, "success");
}

function executeSellOrder(symbol, qty) {
    const stock = stocks[symbol];
    if(!stock || qty <= 0) return;
    
    const holding = portfolio.holdings[symbol];
    if(!holding || holding.qty < qty) {
        showToast("You do not own enough simulated shares to complete this transaction.", "error");
        return;
    }
    
    const credit = qty * stock.price;
    portfolio.cash += credit;
    holding.qty -= qty;
    
    if(holding.qty === 0) {
        delete portfolio.holdings[symbol];
    }
    
    savePortfolio();
    updateBalanceDisplay();
    renderHoldings();
    updateTradeCalculations();
    showToast(`Successfully sold ${qty} shares of ${symbol} at $${stock.price.toFixed(2)}`, "success");
}

// --- TECHNICAL ANALYSIS ENGINE ---
// Performs technical indicators calculations: SMA, EMA, MACD, RSI
function calculateTechnicalIndicators(history) {
    const closes = history.map(h => h.close);
    const length = closes.length;
    
    // SMA-14 calculation
    let sma14 = 0;
    if (length >= 14) {
        sma14 = closes.slice(length - 14).reduce((a, b) => a + b, 0) / 14;
    }
    
    // RSI-14 calculation
    let rsi14 = 50; // neutral default
    if (length >= 15) {
        let gains = 0;
        let losses = 0;
        for (let i = length - 14; i < length; i++) {
            const diff = closes[i] - closes[i - 1];
            if (diff > 0) gains += diff;
            else losses -= diff;
        }
        let avgGain = gains / 14;
        let avgLoss = losses / 14;
        if(avgLoss === 0) rsi14 = 100;
        else {
            const rs = avgGain / avgLoss;
            rsi14 = 100 - (100 / (1 + rs));
        }
    }

    // MACD Ensemble
    let ema12 = calculateEMA(closes, 12);
    let ema26 = calculateEMA(closes, 26);
    let macd = ema12 - ema26;
    
    // Build recommendation score combining indicators
    let consensusScore = 0; // -3 to +3
    
    // RSI Rules
    if(rsi14 < 30) consensusScore += 1.5; // oversold -> bullish
    else if(rsi14 > 70) consensusScore -= 1.5; // overbought -> bearish
    
    // Price relative to SMA crossover
    const lastPrice = closes[length - 1];
    if(sma14 > 0) {
        if(lastPrice > sma14) consensusScore += 1;
        else consensusScore -= 1;
    }
    
    // MACD signal
    if(macd > 0) consensusScore += 0.5;
    else consensusScore -= 0.5;
    
    // Classify signals
    let recommendation = "HOLD";
    let confidence = 50;
    
    if(consensusScore >= 2.0) {
        recommendation = "STRONG BUY";
        confidence = Math.round(75 + (consensusScore - 2.0) * 20);
    } else if (consensusScore >= 0.5) {
        recommendation = "BUY";
        confidence = Math.round(55 + (consensusScore - 0.5) * 15);
    } else if (consensusScore <= -2.0) {
        recommendation = "STRONG SELL";
        confidence = Math.round(75 + Math.abs(consensusScore + 2.0) * 20);
    } else if (consensusScore <= -0.5) {
        recommendation = "SELL";
        confidence = Math.round(55 + Math.abs(consensusScore + 0.5) * 15);
    } else {
        recommendation = "HOLD";
        confidence = 50 + Math.round(Math.random() * 8);
    }
    
    // Cap confidence 99%
    confidence = Math.min(Math.max(confidence, 40), 99);
    
    // Normalised sentiment score 0 to 1
    const sentimentScore = Math.min(Math.max((consensusScore + 3) / 6, 0.1), 0.9);
    
    return {
        recommendation,
        confidence,
        sentimentScore,
        rsi: rsi14,
        sma: sma14,
        macd: macd
    };
}

function calculateEMA(data, period) {
    if(data.length < period) return data[data.length - 1] || 0;
    const k = 2 / (period + 1);
    let ema = data.slice(0, period).reduce((a, b) => a + b, 0) / period;
    for (let i = period; i < data.length; i++) {
        ema = data[i] * k + ema * (1 - k);
    }
    return ema;
}

// --- PREDICTION ENGINES ---

// 1. Monte Carlo Simulator (Projects price distributions and boundaries)
function generateMonteCarloForecast(history, currentPrice, volatility) {
    const projections = [];
    const steps = PREDICTION_DAYS;
    const paths = 100;
    
    // daily returns volatility estimation from history
    let sumReturns = 0;
    let count = 0;
    const closes = history.map(h => h.close);
    for(let i = closes.length - 20; i < closes.length - 1; i++) {
        if(i > 0) {
            sumReturns += Math.log(closes[i+1] / closes[i]);
            count++;
        }
    }
    
    const avgReturn = count > 0 ? (sumReturns / count) : 0.0002;
    
    // Run Monte Carlo simulation paths
    const finalPaths = [];
    for(let p = 0; p < paths; p++) {
        let pathPrice = currentPrice;
        const singlePath = [];
        for(let s = 0; s < steps; s++) {
            // Geometric Brownian Motion step
            const rand = randomNormal();
            const change = Math.exp((avgReturn - 0.5 * volatility * volatility) + volatility * rand);
            pathPrice = pathPrice * change;
            singlePath.push(pathPrice);
        }
        finalPaths.push(singlePath);
    }
    
    // Extract averages, 10th and 90th percentile bounds
    const avgForecast = [];
    const lowerBand = [];
    const upperBand = [];
    
    for(let s = 0; s < steps; s++) {
        const stepPrices = finalPaths.map(p => p[s]).sort((a,b) => a - b);
        
        const avg = stepPrices.reduce((a,b) => a+b, 0) / paths;
        const low = stepPrices[Math.floor(paths * 0.15)];
        const high = stepPrices[Math.floor(paths * 0.85)];
        
        avgForecast.push(parseFloat(avg.toFixed(2)));
        lowerBand.push(parseFloat(low.toFixed(2)));
        upperBand.push(parseFloat(high.toFixed(2)));
    }
    
    return {
        prediction: avgForecast,
        lower: lowerBand,
        upper: upperBand
    };
}

// helper Box-Muller transform for normal distribution
function randomNormal() {
    let u = 0, v = 0;
    while(u === 0) u = Math.random(); 
    while(v === 0) v = Math.random();
    return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// 2. Polynomial Regression Engine (Curve trend forecaster)
function generatePolynomialForecast(history, steps = PREDICTION_DAYS) {
    const closes = history.map(h => h.close);
    const n = Math.min(closes.length, 30); // use last 30 points to fit curve
    const x = [];
    const y = [];
    
    for(let i = 0; i < n; i++) {
        x.push(i);
        y.push(closes[closes.length - n + i]);
    }
    
    // Fit second-degree polynomial: y = ax^2 + bx + c
    let sumX = 0, sumX2 = 0, sumX3 = 0, sumX4 = 0;
    let sumY = 0, sumXY = 0, sumX2Y = 0;
    
    for(let i = 0; i < n; i++) {
        const xi = x[i];
        const yi = y[i];
        const xi2 = xi * xi;
        
        sumX += xi;
        sumX2 += xi2;
        sumX3 += xi2 * xi;
        sumX4 += xi2 * xi2;
        sumY += yi;
        sumXY += xi * yi;
        sumX2Y += xi2 * yi;
    }
    
    // Solve linear system equations using Cramer's rule
    const d = n * (sumX2 * sumX4 - sumX3 * sumX3) - sumX * (sumX * sumX4 - sumX2 * sumX3) + sumX2 * (sumX * sumX3 - sumX2 * sumX2);
    
    if (Math.abs(d) < 1e-5) {
        // Fallback linear regression
        return generateLinearFallback(closes, steps);
    }
    
    const da = sumY * (sumX2 * sumX4 - sumX3 * sumX3) - sumX * (sumXY * sumX4 - sumX2Y * sumX3) + sumX2 * (sumXY * sumX3 - sumX2Y * sumX2);
    const db = n * (sumXY * sumX4 - sumX2Y * sumX3) - sumY * (sumX * sumX4 - sumX2 * sumX3) + sumX2 * (sumX * sumX2Y - sumX2 * sumXY);
    const dc = n * (sumX2 * sumX2Y - sumX3 * sumXY) - sumX * (sumX * sumX2Y - sumX2 * sumXY) + sumY * (sumX * sumX3 - sumX2 * sumX2);
    
    const a = da / d;
    const b = db / d;
    const c = dc / d;
    
    // Extrapolate
    const forecast = [];
    const lower = [];
    const upper = [];
    
    const stdDev = calculateStdDev(closes.slice(closes.length - n));
    
    for(let i = 0; i < steps; i++) {
        const xi = n + i;
        const val = a * xi * xi + b * xi + c;
        forecast.push(parseFloat(val.toFixed(2)));
        
        // Add artificial uncertainty divergence over time
        const uncertainty = stdDev * (1 + 0.18 * i);
        lower.push(parseFloat((val - uncertainty).toFixed(2)));
        upper.push(parseFloat((val + uncertainty).toFixed(2)));
    }
    
    return { prediction: forecast, lower, upper };
}

function generateLinearFallback(closes, steps) {
    const n = closes.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    for (let i = 0; i < n; i++) {
        sumX += i;
        sumY += closes[i];
        sumXY += i * closes[i];
        sumXX += i * i;
    }
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    const forecast = [];
    for(let i = 0; i < steps; i++) {
        forecast.push(parseFloat((slope * (n + i) + intercept).toFixed(2)));
    }
    return { prediction: forecast, lower: forecast.map(f => f * 0.95), upper: forecast.map(f => f * 1.05) };
}

function calculateStdDev(values) {
    const avg = values.reduce((a,b) => a+b, 0) / values.length;
    const diffs = values.map(v => Math.pow(v - avg, 2));
    return Math.sqrt(diffs.reduce((a,b) => a+b, 0) / values.length);
}

// 3. AI Technical consensus price projection
function generateIndicatorForecast(history, currentPrice) {
    const analysis = calculateTechnicalIndicators(history);
    const forecast = [];
    const lower = [];
    const upper = [];
    
    // Map signal into a momentum bias
    // BUY pushes price up, SELL pulls price down, confidence alters velocity
    let dailyDrift = 0;
    if(analysis.recommendation.includes("BUY")) {
        dailyDrift = 0.001 * (analysis.confidence / 50); 
    } else if(analysis.recommendation.includes("SELL")) {
        dailyDrift = -0.001 * (analysis.confidence / 50);
    } else {
        dailyDrift = (Math.random() - 0.5) * 0.0005; // tiny random noise
    }
    
    let simulatedPrice = currentPrice;
    const baseVolatility = calculateStdDev(history.map(h => h.close)) * 0.2;
    
    for(let i = 0; i < PREDICTION_DAYS; i++) {
        // Drift is compounded with decreasing certainty over steps
        const stepVol = baseVolatility * (1 + 0.15 * i);
        simulatedPrice = simulatedPrice * (1 + dailyDrift);
        
        forecast.push(parseFloat(simulatedPrice.toFixed(2)));
        lower.push(parseFloat((simulatedPrice - stepVol).toFixed(2)));
        upper.push(parseFloat((simulatedPrice + stepVol).toFixed(2)));
    }
    
    return { prediction: forecast, lower, upper };
}

// --- CHART.JS VISUALIZATION ENGINE ---
function updateChart() {
    const canvas = document.getElementById('mainStockChart');
    if(!canvas) return;
    
    const stock = stocks[selectedStockSymbol];
    const rawHistory = stock.history;
    
    // Slice history matching timeline tab selector
    const slicedHistory = rawHistory.slice(-currentTimelineDays);
    
    const labels = slicedHistory.map(h => h.date);
    const priceData = slicedHistory.map(h => h.close);
    
    // Compute prediction data arrays
    const isPredictionEnabled = document.getElementById('toggle-prediction').checked;
    const model = document.getElementById('model-selector').value;
    
    let predictionLabels = [];
    let predictionDataset = [];
    let lowerBandDataset = [];
    let upperBandDataset = [];
    
    if(isPredictionEnabled) {
        let forecastData = null;
        
        if (model === "monte_carlo") {
            forecastData = generateMonteCarloForecast(rawHistory, stock.price, stock.volatility);
        } else if (model === "polynomial") {
            forecastData = generatePolynomialForecast(rawHistory);
        } else {
            forecastData = generateIndicatorForecast(rawHistory, stock.price);
        }
        
        const lastDate = new Date(labels[labels.length - 1]);
        
        // Setup future labels (X-axis dates)
        for (let i = 1; i <= PREDICTION_DAYS; i++) {
            const nextDate = new Date(lastDate);
            nextDate.setDate(lastDate.getDate() + i);
            predictionLabels.push(nextDate.toISOString().split('T')[0]);
        }
        
        // Chart.js requires prediction paths to start at the last historical price point
        // so that the line graph segments link together smoothly
        predictionDataset = [priceData[priceData.length - 1], ...forecastData.prediction];
        lowerBandDataset = [priceData[priceData.length - 1], ...forecastData.lower];
        upperBandDataset = [priceData[priceData.length - 1], ...forecastData.upper];
    }
    
    // Combine labels
    const combinedLabels = [...labels, ...predictionLabels];
    
    // Setup datasets
    const datasets = [
        {
            label: `${stock.symbol} Historical Price`,
            data: priceData,
            borderColor: '#6366f1',
            borderWidth: 2,
            pointRadius: 0,
            pointHoverRadius: 5,
            fill: false,
            tension: 0.1
        }
    ];
    
    if(isPredictionEnabled) {
        // Padd historical data out with nulls so the prediction overlays starts exactly at the split index
        const paddingNulls = Array(priceData.length - 1).fill(null);
        
        datasets.push({
            label: 'AI Trend Predictor',
            data: [...paddingNulls, ...predictionDataset],
            borderColor: '#f59e0b',
            borderWidth: 2,
            borderDash: [5, 5],
            pointRadius: 0,
            pointHoverRadius: 4,
            fill: false,
            tension: 0.15
        });
        
        datasets.push({
            label: 'Lower Projection Boundary',
            data: [...paddingNulls, ...lowerBandDataset],
            borderColor: 'rgba(239, 68, 68, 0.4)',
            borderWidth: 1.5,
            borderDash: [3, 6],
            pointRadius: 0,
            fill: false,
            tension: 0.15
        });
        
        datasets.push({
            label: 'Upper Projection Boundary',
            data: [...paddingNulls, ...upperBandDataset],
            borderColor: 'rgba(16, 185, 129, 0.4)',
            borderWidth: 1.5,
            borderDash: [3, 6],
            pointRadius: 0,
            fill: false,
            tension: 0.15
        });
    }
    
    // Destroy existing canvas instance before rebuilding to prevent drawing leaks
    if(chartInstance) {
        chartInstance.destroy();
    }
    
    chartInstance = new Chart(canvas, {
        type: 'line',
        data: {
            labels: combinedLabels,
            datasets: datasets
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        color: '#9ca3af',
                        font: {
                            family: 'Outfit',
                            size: 11
                        }
                    }
                },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    titleColor: '#fff',
                    bodyColor: '#e5e7eb',
                    bodyFont: {
                        family: 'Outfit'
                    },
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed.y !== null) {
                                label += '$' + context.parsed.y.toFixed(2);
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.03)',
                        borderColor: 'transparent'
                    },
                    ticks: {
                        color: '#6b7280',
                        font: {
                            family: 'Outfit',
                            size: 10
                        },
                        maxTicksLimit: 12
                    }
                },
                y: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.04)',
                        borderColor: 'transparent'
                    },
                    ticks: {
                        color: '#6b7280',
                        font: {
                            family: 'Outfit',
                            size: 10
                        },
                        callback: function(value) {
                            return '$' + value;
                        }
                    }
                }
            }
        }
    });
}

// Update the final point in Chart dataset in real-time on live tick
function updateLiveChartPrice(price) {
    if(!chartInstance) return;
    
    const datasets = chartInstance.data.datasets;
    if (datasets.length > 0) {
        const historicalData = datasets[0].data;
        
        // Update the last point with current price tick
        historicalData[historicalData.length - 1] = price;
        
        // Update prediction starting point if prediction datasets exist
        if (datasets.length > 1) {
            const splitIdx = historicalData.length - 1;
            datasets[1].data[splitIdx] = price; // prediction line
            datasets[2].data[splitIdx] = price; // lower band
            datasets[3].data[splitIdx] = price; // upper band
        }
        
        chartInstance.update('none'); // Update without full layout animation to keep it smooth
    }
}

// --- UTILITY TOAST NOTIFICATIONS ---
function showToast(message, type = "info") {
    const container = document.getElementById('toast-container');
    if(!container) return;
    
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let iconClass = 'fa-circle-info';
    if(type === 'success') iconClass = 'fa-circle-check';
    if(type === 'error') iconClass = 'fa-circle-exclamation';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass}"></i>
        <span class="toast-msg">${message}</span>
    `;
    
    container.appendChild(toast);
    
    // Auto-remove after 4 seconds
    setTimeout(() => {
        toast.style.animation = 'fadeOut 0.4s forwards';
        setTimeout(() => {
            if(toast.parentNode === container) {
                container.removeChild(toast);
            }
        }, 400);
    }, 4500);
}
