const express = require("express");
const app = express();
app.use(express.json());

let groups = {};
let ledger = {};   // key: "A->B"  meaning A owes B amount

function updateLedger(payer, user, amount) {
  if (payer === user) return;

  const forward = `${user}->${payer}`;
  const reverse = `${payer}->${user}`;

  // If reverse exists reduce
  if (ledger[reverse]) {
    ledger[reverse] -= amount;
    if (ledger[reverse] < 0) {
      ledger[forward] = -ledger[reverse];
      delete ledger[reverse];
    } else if (ledger[reverse] === 0) {
      delete ledger[reverse];
    }
  } else {
    ledger[forward] = (ledger[forward] || 0) + amount;
  }
}

// ---------------- CREATE GROUP ----------------
app.post("/group", (req, res) => {
  const { id, members } = req.body;
  groups[id] = members;
  res.json({ message: "Group Created", id, members });
});

// ---------------- ADD EXPENSE ----------------
app.post("/expense", (req, res) => {
  const { groupId, paidBy, amount, participants, type, values } = req.body;

  if (!groups[groupId]) return res.status(400).json({ error: "Group not found" });

  const n = participants.length;
  let shares = [];

  if (type === "EQUAL") {
    const each = amount / n;
    shares = participants.map(() => each);
  } 
  else if (type === "EXACT") {
    shares = values;
  } 
  else if (type === "PERCENT") {
    shares = values.map(v => (v / 100) * amount);
  }

  participants.forEach((user, i) => {
    updateLedger(paidBy, user, shares[i]);
  });

  res.json({ message: "Expense Added", ledger });
});

// ---------------- VIEW BALANCE ----------------
app.get("/balance/:userId", (req, res) => {
  const user = req.params.userId;
  let owes = [];
  let owed = [];

  Object.keys(ledger).forEach(key => {
    const [from, to] = key.split("->");
    if (from === user) owes.push({ to, amount: ledger[key] });
    if (to === user) owed.push({ from, amount: ledger[key] });
  });

  res.json({ owes, owed });
});

app.listen(5000, () => console.log("Running on 5000"));

