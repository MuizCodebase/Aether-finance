import api from "./client";

// One small function per backend action keeps pages free of URL strings.
export const registerUser = (data) => api.post("/auth/register", data).then((res) => res.data);
export const loginUser = (data) => api.post("/auth/login", data).then((res) => res.data);
export const getCurrentUser = () => api.get("/auth/me").then((res) => res.data);
export const verifyEmailToken = (token) =>
  api.post("/auth/verify-email", { token }).then((res) => res.data);
export const resendVerification = (email) =>
  api.post("/auth/resend-verification", { email }).then((res) => res.data);

export const getTransactions = (month) =>
  api.get("/transactions", { params: { month } }).then((res) => res.data);
export const createTransaction = (data) =>
  api.post("/transactions", data).then((res) => res.data);
export const updateTransaction = (id, data) =>
  api.put(`/transactions/${id}`, data).then((res) => res.data);
export const deleteTransaction = (id) =>
  api.delete(`/transactions/${id}`).then((res) => res.data);

export const getHoldings = () => api.get("/holdings").then((res) => res.data);
export const createHolding = (data) => api.post("/holdings", data).then((res) => res.data);
export const updateHolding = (id, data) =>
  api.put(`/holdings/${id}`, data).then((res) => res.data);
export const deleteHolding = (id) => api.delete(`/holdings/${id}`).then((res) => res.data);
export const getAvailableCoins = () => api.get("/holdings/coins").then((res) => res.data);

export const getDashboard = () => api.get("/dashboard").then((res) => res.data);
