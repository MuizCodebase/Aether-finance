import api from "./client";

// One small function per backend action keeps pages free of URL strings.
export const registerUser = (data) => api.post("/auth/register", data).then((res) => res.data);
export const loginUser = (data) => api.post("/auth/login", data).then((res) => res.data);
export const getCurrentUser = () => api.get("/auth/me").then((res) => res.data);
export const verifyEmailToken = (token) =>
  api.post("/auth/verify-email", { token }).then((res) => res.data);
export const resendVerification = (email) =>
  api.post("/auth/resend-verification", { email }).then((res) => res.data);
export const forgotPassword = (email) =>
  api.post("/auth/forgot-password", { email }).then((res) => res.data);
export const resetPassword = (token, password) =>
  api.post("/auth/reset-password", { token, password }).then((res) => res.data);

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

// Budgets, goals, bills and insights. The month is optional; the server defaults
// to the current one, which is what the pages want most of the time.
export const getBudgets = (month) =>
  api.get("/budgets", { params: { month } }).then((res) => res.data);
export const createBudget = (data) => api.post("/budgets", data).then((res) => res.data);
export const updateBudget = (id, data) =>
  api.put(`/budgets/${id}`, data).then((res) => res.data);
export const deleteBudget = (id) => api.delete(`/budgets/${id}`).then((res) => res.data);

export const getGoals = () => api.get("/goals").then((res) => res.data);
export const createGoal = (data) => api.post("/goals", data).then((res) => res.data);
export const updateGoal = (id, data) =>
  api.put(`/goals/${id}`, data).then((res) => res.data);
export const deleteGoal = (id) => api.delete(`/goals/${id}`).then((res) => res.data);

export const getBills = () => api.get("/bills").then((res) => res.data);
export const createBill = (data) => api.post("/bills", data).then((res) => res.data);
export const updateBill = (id, data) => api.put(`/bills/${id}`, data).then((res) => res.data);
export const deleteBill = (id) => api.delete(`/bills/${id}`).then((res) => res.data);

export const getInsights = (month) =>
  api.get("/insights", { params: { month } }).then((res) => res.data);
