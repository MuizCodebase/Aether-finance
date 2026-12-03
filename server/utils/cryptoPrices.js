const axios = require("axios");

const COINGECKO_URL = "https://api.coingecko.com/api/v3";

// A tiny in-memory cache. CoinGecko's free tier allows only a few calls per minute,
// so we reuse prices for a short window instead of hitting the API on every request.
const CACHE_MS = 60 * 1000;
let cachedPrices = null;
let cachedAt = 0;

// If a live fetch fails (rate limit, offline) we still return the last good prices,
// so the dashboard shows a sensible net worth instead of suddenly dropping to zero.
let lastKnownPrices = {};

async function fetchPrices(coinIds) {
  const uniqueIds = [...new Set(coinIds)].filter(Boolean);
  if (!uniqueIds.length) return {};

  const cacheIsFresh = cachedPrices && Date.now() - cachedAt < CACHE_MS;
  if (cacheIsFresh) return cachedPrices;

  try {
    const response = await axios.get(`${COINGECKO_URL}/simple/price`, {
      params: {
        ids: uniqueIds.join(","),
        vs_currencies: "usd",
        include_24hr_change: true,
      },
      timeout: 8000,
    });

    cachedPrices = response.data;
    cachedAt = Date.now();
    lastKnownPrices = { ...lastKnownPrices, ...response.data };
    return cachedPrices;
  } catch (error) {
    console.warn("Could not fetch live crypto prices:", error.message);
    return lastKnownPrices;
  }
}

// A small built-in list so the "add holding" dropdown still works when CoinGecko
// is rate-limited. Without this the form would have nothing to choose from.
const FALLBACK_COINS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "tether", symbol: "USDT", name: "Tether" },
  { id: "binancecoin", symbol: "BNB", name: "BNB" },
  { id: "solana", symbol: "SOL", name: "Solana" },
  { id: "ripple", symbol: "XRP", name: "XRP" },
  { id: "usd-coin", symbol: "USDC", name: "USDC" },
  { id: "cardano", symbol: "ADA", name: "Cardano" },
  { id: "dogecoin", symbol: "DOGE", name: "Dogecoin" },
  { id: "avalanche-2", symbol: "AVAX", name: "Avalanche" },
  { id: "polkadot", symbol: "DOT", name: "Polkadot" },
  { id: "chainlink", symbol: "LINK", name: "Chainlink" },
  { id: "litecoin", symbol: "LTC", name: "Litecoin" },
  { id: "polygon-ecosystem-token", symbol: "POL", name: "Polygon" },
  { id: "tron", symbol: "TRX", name: "TRON" },
];

let cachedCoins = null;
let coinsCachedAt = 0;

async function fetchCoinList() {
  const cacheIsFresh = cachedCoins && Date.now() - coinsCachedAt < CACHE_MS;
  if (cacheIsFresh) return cachedCoins;

  try {
    const response = await axios.get(`${COINGECKO_URL}/coins/markets`, {
      params: { vs_currency: "usd", order: "market_cap_desc", per_page: 50, page: 1 },
      timeout: 8000,
    });

    cachedCoins = response.data.map((coin) => ({
      id: coin.id,
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
    }));
    coinsCachedAt = Date.now();
    return cachedCoins;
  } catch (error) {
    console.warn("Could not fetch the live coin list, using the built-in one:", error.message);
    return FALLBACK_COINS;
  }
}

module.exports = { fetchPrices, fetchCoinList, COINGECKO_URL };