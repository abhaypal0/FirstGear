import {
  learners,
  courses,
  payments,
  TODAY,
} from "../../../data/mock.js";

const STORAGE_KEY = "firstgear-payment-transactions";

export const PAYMENT_METHODS = [
  "Cash",
  "UPI",
  "Card",
  "Bank Transfer",
];

// =====================================
// CURRENCY HELPERS
// =====================================

function toPaise(amount) {
  return Math.round(Number(amount || 0) * 100);
}

function fromPaise(amount) {
  return amount / 100;
}

export function formatMoney(amount) {
  return `₹${Number(amount || 0).toLocaleString(
    "en-IN",
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  )}`;
}

export function formatPaymentDate(date) {
  if (!date) return "Not recorded";

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) {
    return "Not recorded";
  }

  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// =====================================
// GET LEARNER FINANCIAL RECORD
// =====================================

function getLearnerAccount(learner) {
  const course = courses.find(
    (item) => item.id === learner.courseId
  );

  const records = payments.filter(
    (payment) => payment.learnerId === learner.id
  );

  const totalFee = toPaise(
    learner.fee ?? course?.price ?? 0
  );

  const paidAmount = records.reduce(
    (sum, payment) =>
      sum + toPaise(payment.amount),
    0
  );

  const pendingAmount = Math.max(
    0,
    totalFee - paidAmount
  );

  const progress =
    totalFee > 0
      ? Math.min(
          100,
          Math.round(
            (paidAmount / totalFee) * 100
          )
        )
      : 100;

  const status =
    pendingAmount === 0
      ? "paid"
      : paidAmount > 0
        ? "partial"
        : "pending";

  const transactions = records
    .filter(
      (payment) => Number(payment.amount) > 0
    )
    .reverse()
    .sort((first, second) =>
      String(second.date || "").localeCompare(
        String(first.date || "")
      )
    );

  return {
    learnerId: learner.id,

    name: learner.name,

    location:
      learner.location ||
      learner.area ||
      "Pune",

    courseId: learner.courseId,

    courseName:
      course?.name || "Unknown course",

    totalFee: fromPaise(totalFee),

    paidAmount: fromPaise(paidAmount),

    pendingAmount: fromPaise(pendingAmount),

    status,
    progress,
    transactions,
  };
}

// =====================================
// APPLY A PAYMENT TO SHARED MOCK DATA
// =====================================

function applyTransaction(transaction) {
  const alreadyExists = payments.some(
    (payment) => payment.id === transaction.id
  );

  if (alreadyExists) return;

  let remaining = toPaise(transaction.amount);

  const outstandingRecords = payments.filter(
    (payment) =>
      payment.learnerId === transaction.learnerId &&
      Number(payment.balance) > 0
  );

  // Reduce outstanding balances without changing
  // the amount or date of previous transactions.

  for (const payment of outstandingRecords) {
    if (remaining <= 0) break;

    const currentBalance = toPaise(payment.balance);

    const appliedAmount = Math.min(
      remaining,
      currentBalance
    );

    payment.balance = fromPaise(
      currentBalance - appliedAmount
    );

    remaining -= appliedAmount;

    payment.status =
      payment.balance === 0
        ? "paid"
        : "partial";
  }

  // Keep the new payment as a separate transaction.
  // Dashboard income calculations will include it.

  payments.push({
    ...transaction,
    totalAmount: transaction.amount,
    balance: 0,
    status: "paid",
  });
}

// =====================================
// RESTORE LOCAL PAYMENT HISTORY
// =====================================

function readSavedTransactions() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

let savedTransactions = readSavedTransactions();

savedTransactions.forEach((transaction) => {
  if (
    transaction?.id &&
    learners.some(
      (learner) =>
        learner.id === transaction.learnerId
    ) &&
    Number.isFinite(transaction.amount) &&
    transaction.amount > 0
  ) {
    applyTransaction(transaction);
  }
});

// =====================================
// GET ALL PAYMENTS
// =====================================

export function getPaymentAccounts() {
  // TODO: Fetch invoices and balances from Odoo.

  return learners.map(getLearnerAccount);
}

// =====================================
// GET PAYMENT TRANSACTION HISTORY
// =====================================

export function getPaymentHistory() {
  // TODO: Fetch Odoo account.payment records.

  return payments
    .filter(
      (payment) => Number(payment.amount) > 0
    )
    .map((payment) => {
      const learner = learners.find(
        (item) => item.id === payment.learnerId
      );

      const course = courses.find(
        (item) => item.id === learner?.courseId
      );

      return {
        ...payment,

        learnerName:
          learner?.name || "Unknown learner",

        courseName:
          course?.name || "Unknown course",

        reference: payment.reference || "",
      };
    })
    .reverse()
    .sort((first, second) =>
      String(second.date || "").localeCompare(
        String(first.date || "")
      )
    );
}

// =====================================
// PAYMENT DASHBOARD STATISTICS
// =====================================

export function getPaymentSummary(
  accounts = getPaymentAccounts()
) {
  const totalFees = accounts.reduce(
    (sum, account) =>
      sum + toPaise(account.totalFee),
    0
  );

  const collected = accounts.reduce(
    (sum, account) =>
      sum + toPaise(account.paidAmount),
    0
  );

  const outstanding = accounts.reduce(
    (sum, account) =>
      sum + toPaise(account.pendingAmount),
    0
  );

  const collectedToday = payments
    .filter(
      (payment) => payment.date === TODAY
    )
    .reduce(
      (sum, payment) =>
        sum + toPaise(payment.amount),
      0
    );

  return {
    totalFees: fromPaise(totalFees),

    collected: fromPaise(collected),

    outstanding: fromPaise(outstanding),

    collectedToday: fromPaise(collectedToday),

    collectionRate:
      totalFees > 0
        ? Math.min(
            100,
            Math.round(
              (collected / totalFees) * 100
            )
          )
        : 0,

    paidLearners: accounts.filter(
      (account) => account.status === "paid"
    ).length,

    partialLearners: accounts.filter(
      (account) => account.status === "partial"
    ).length,

    pendingLearners: accounts.filter(
      (account) => account.status === "pending"
    ).length,
  };
}

// =====================================
// RECORD A NEW PAYMENT
// =====================================

export function recordPayment(formData) {
  // TODO: Create and reconcile the corresponding
  // payment against the learner's Odoo invoice.

  const learner = learners.find(
    (item) => item.id === formData.learnerId
  );

  if (!learner) {
    return {
      success: false,
      message: "Learner not found.",
    };
  }

  const rawAmount = String(
    formData.amount ?? ""
  ).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(rawAmount)) {
    return {
      success: false,
      message: "Enter a valid payment amount.",
    };
  }

  const amount = toPaise(rawAmount);

  if (
    !Number.isSafeInteger(amount) ||
    amount <= 0
  ) {
    return {
      success: false,
      message: "Payment must be greater than zero.",
    };
  }

  const account = getLearnerAccount(learner);

  const outstanding = toPaise(
    account.pendingAmount
  );

  if (outstanding === 0) {
    return {
      success: false,
      message: "This learner has already paid in full.",
    };
  }

  if (amount > outstanding) {
    return {
      success: false,
      message: `Payment cannot exceed ${formatMoney(
        account.pendingAmount
      )}.`,
    };
  }

  if (
    !PAYMENT_METHODS.includes(formData.method)
  ) {
    return {
      success: false,
      message: "Select a valid payment method.",
    };
  }

  const ledgerBalance = payments
    .filter(
      (payment) =>
        payment.learnerId === learner.id
    )
    .reduce(
      (sum, payment) =>
        sum + toPaise(payment.balance),
      0
    );

  if (ledgerBalance !== outstanding) {
    return {
      success: false,
      message:
        "The learner's payment records need reconciliation before another payment can be recorded.",
    };
  }

  const transaction = {
    id: `PAY-${crypto.randomUUID()
      .slice(0, 8)
      .toUpperCase()}`,

    learnerId: learner.id,

    amount: fromPaise(amount),

    method: formData.method,

    reference: String(
      formData.reference || ""
    )
      .trim()
      .slice(0, 100),

    date: TODAY,

    createdAt: new Date().toISOString(),
  };

  const updatedTransactions = [
    ...savedTransactions,
    transaction,
  ];

  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(updatedTransactions)
    );
  } catch {
    return {
      success: false,

      message:
        "Unable to save the payment. Check your browser storage and try again.",
    };
  }

  savedTransactions = updatedTransactions;

  applyTransaction(transaction);

  return {
    success: true,

    message: `${formatMoney(
      transaction.amount
    )} recorded for ${learner.name}.`,

    transaction,
  };
}

// =====================================
// RECEIPT HTML SAFETY
// =====================================

function escapeHtml(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character]
  );
}

// =====================================
// DOWNLOAD PAYMENT RECEIPT
// =====================================

export function downloadPaymentReceipt(paymentId) {
  const payment = getPaymentHistory().find(
    (item) => item.id === paymentId
  );

  if (!payment) {
    return {
      success: false,
      message: "Payment receipt not found.",
    };
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FirstGear Payment Receipt</title>

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      font-family: Arial, sans-serif;
      background: #f5f6f8;
      color: #16181D;
      padding: 28px;
    }

    .receipt {
      max-width: 660px;
      margin: 30px auto;
      padding: 36px;
      background: white;
      border: 1px solid #e5e7eb;
      border-radius: 24px;
    }

    .brand {
      font-size: 30px;
      font-weight: 800;
      letter-spacing: -1px;
    }

    .brand span {
      color: #FFB800;
    }

    .subtitle {
      color: #6b7280;
      font-size: 13px;
      margin-top: 6px;
    }

    h1 {
      margin-top: 36px;
      font-size: 24px;
    }

    .amount {
      background: #f5f6f8;
      border-radius: 16px;
      padding: 24px;
      margin: 24px 0;
    }

    .amount strong {
      display: block;
      font-size: 38px;
      color: #1FA971;
      margin-top: 8px;
    }

    .row {
      display: flex;
      justify-content: space-between;
      gap: 20px;
      border-bottom: 1px solid #e5e7eb;
      padding: 15px 0;
      font-size: 14px;
    }

    .row span {
      color: #6b7280;
    }

    .row b {
      text-align: right;
      overflow-wrap: anywhere;
    }

    footer {
      margin-top: 28px;
      font-size: 12px;
      line-height: 1.7;
      color: #6b7280;
    }

    @media print {
      body {
        background: white;
        padding: 0;
      }

      .receipt {
        border: none;
        margin: 0 auto;
      }
    }
  </style>
</head>

<body>
  <main class="receipt">

    <div class="brand">
      First<span>Gear</span>
    </div>

    <div class="subtitle">
      Pehla gear, pakka licence
    </div>

    <h1>Payment Receipt</h1>

    <div class="subtitle">
      Receipt ${escapeHtml(payment.id)}
    </div>

    <div class="amount">
      Amount received

      <strong>
        ${escapeHtml(formatMoney(payment.amount))}
      </strong>
    </div>

    <div class="row">
      <span>Learner</span>
      <b>${escapeHtml(payment.learnerName)}</b>
    </div>

    <div class="row">
      <span>Course</span>
      <b>${escapeHtml(payment.courseName)}</b>
    </div>

    <div class="row">
      <span>Payment date</span>
      <b>${escapeHtml(
        formatPaymentDate(payment.date)
      )}</b>
    </div>

    <div class="row">
      <span>Payment method</span>
      <b>${escapeHtml(
        payment.method || "Not recorded"
      )}</b>
    </div>

    <div class="row">
      <span>Reference</span>
      <b>${escapeHtml(
        payment.reference || "Not provided"
      )}</b>
    </div>

    <footer>
      FirstGear · Pune, Maharashtra<br>
      Computer-generated demonstration receipt.<br>
      Thank you for choosing FirstGear.
    </footer>

  </main>
</body>
</html>`;

  const blob = new Blob([html], {
    type: "text/html;charset=utf-8",
  });

  const url = URL.createObjectURL(blob);

  const anchor = document.createElement("a");

  anchor.href = url;

  anchor.download = `FirstGear-Receipt-${payment.id}.html`;

  document.body.appendChild(anchor);

  anchor.click();

  anchor.remove();

  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);

  return {
    success: true,
    message: "Receipt download requested.",
  };
}