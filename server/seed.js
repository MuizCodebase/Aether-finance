require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectToDatabase = require("./config/db");
const User = require("./models/User");
const Transaction = require("./models/Transaction");
const Holding = require("./models/Holding");
const Budget = require("./models/Budget");
const Goal = require("./models/Goal");
const Bill = require("./models/Bill");

// A few months of realistic data so the dashboard has something to show.
// Run with: npm run seed
async function seed() {
  await connectToDatabase();

  const email = "demo@aether.app";
  await User.deleteOne({ email });
  const user = await User.create({
    name: "Demo User",
    email,
    password: await bcrypt.hash("demo1234", 10),
    // The demo account skips the verification banner: it is not a real inbox.
    emailVerified: true,
  });

  await Transaction.deleteMany({ user: user._id });
  await Holding.deleteMany({ user: user._id });

  // Build six months of salary and spending so the trend chart looks alive.
  const samples = [
    { type: "income", amount: 5200, category: "Salary", description: "Monthly salary", dayOffset: 0 },
    { type: "expense", amount: 1450, category: "Rent", description: "Apartment rent", dayOffset: 1 },
    { type: "expense", amount: 420, category: "Groceries", description: "Weekly groceries", dayOffset: 4 },
    { type: "expense", amount: 180, category: "Dining", description: "Dinner out", dayOffset: 7 },
    { type: "income", amount: 900, category: "Freelance", description: "Side project", dayOffset: 10 },
    { type: "expense", amount: 120, category: "Transport", description: "Transit pass", dayOffset: 12 },
    { type: "expense", amount: 95, category: "Entertainment", description: "Streaming + cinema", dayOffset: 16 },
  ];

  const transactions = [];
  for (let monthBack = 5; monthBack >= 0; monthBack--) {
    for (const sample of samples) {
      const date = new Date();
      date.setMonth(date.getMonth() - monthBack);
      date.setDate(Math.min(sample.dayOffset + 1, 28));
      // Add slight variation month to month so the chart isn't a flat line.
      const variation = 1 + (monthBack % 3) * 0.05;
      transactions.push({
        user: user._id,
        type: sample.type,
        amount: Math.round(sample.amount * variation),
        category: sample.category,
        description: sample.description,
        date,
      });
    }
  }
  await Transaction.insertMany(transactions);

  await Holding.insertMany([
    { user: user._id, coinId: "bitcoin", symbol: "BTC", name: "Bitcoin", amount: 0.35, buyPrice: 42000 },
    { user: user._id, coinId: "ethereum", symbol: "ETH", name: "Ethereum", amount: 4.2, buyPrice: 2300 },
    { user: user._id, coinId: "solana", symbol: "SOL", name: "Solana", amount: 60, buyPrice: 95 },
  ]);

  // Budgets, goals and bills so the newer pages have something to show.
  await Budget.deleteMany({ user: user._id });
  await Budget.insertMany([
    { user: user._id, category: "Groceries", limit: 450 },
    { user: user._id, category: "Dining", limit: 220 },
    { user: user._id, category: "Transport", limit: 160 },
    { user: user._id, category: "Rent", limit: 1500 },
    { user: user._id, category: "Entertainment", limit: 120 },
  ]);

  await Goal.deleteMany({ user: user._id });
  await Goal.insertMany([
    {
      user: user._id,
      name: "Emergency fund",
      target: 6000,
      saved: 2400,
      targetDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 200),
    },
    { user: user._id, name: "Japan trip", target: 3200, saved: 900 },
  ]);

  await Bill.deleteMany({ user: user._id });
  await Bill.insertMany([
    { user: user._id, name: "Rent", amount: 1450, category: "Rent", dueDay: 1 },
    { user: user._id, name: "Phone", amount: 45, category: "Bills", dueDay: 14 },
    { user: user._id, name: "Spotify", amount: 12, category: "Entertainment", dueDay: 22 },
  ]);

  console.log("Seeded demo account");
  console.log(`   Email:    ${email}`);
  console.log("   Password: demo1234");

  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error("Seeding failed:", error.message);
  process.exit(1);
});
