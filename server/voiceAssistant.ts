import { GoogleGenAI } from '@google/genai';

interface AssistantPayload {
  message: string;
  conversationHistory?: Array<{ role: 'user' | 'assistant'; text: string }>;
  currentTab?: string;
  language?: string;
}

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

export async function processVoiceCommand(payload: AssistantPayload, db: any) {
  const { message = '', conversationHistory = [], currentTab = 'dashboard' } = payload;
  const now = new Date();
  const nowMs = now.getTime();

  // 1. Compute Ground-Truth State from actual stored database records
  const outsideDevices = (db.repairs || [])
    .filter((r: any) => r.status === 'Sent To Outside Technician' && r.outsideDispatch)
    .map((r: any) => {
      const sentMs = new Date(r.outsideDispatch.sentDate).getTime();
      const returnMs = new Date(r.outsideDispatch.expectedReturnDate).getTime();
      const daysOutside = Math.max(0, Math.floor((nowMs - sentMs) / 86400000));
      const isOverdue = nowMs > returnMs;
      return {
        jobId: r.id,
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        brand: r.brand,
        model: r.model,
        serialNumber: r.serialNumber,
        fault: r.outsideDispatch.faultDescription || r.customerComplaint,
        technicianName: r.outsideDispatch.technicianName,
        technicianPhone: r.outsideDispatch.technicianPhone,
        sentDate: r.outsideDispatch.sentDate,
        expectedReturnDate: r.outsideDispatch.expectedReturnDate,
        daysOutside,
        isOverdue,
      };
    });

  const overdueRepairs = (db.repairs || []).filter((r: any) => {
    if (r.status === 'Delivered' || r.status === 'Cancelled') return false;
    return new Date(r.expectedDeliveryDate).getTime() < nowMs;
  });

  const pendingBalances = [
    ...(db.repairs || [])
      .filter((r: any) => r.remainingAmount > 0 && r.status !== 'Cancelled')
      .map((r: any) => ({
        type: 'Repair',
        ref: r.id,
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        balance: r.remainingAmount,
        device: `${r.brand} ${r.model}`,
      })),
    ...(db.sales || [])
      .filter((s: any) => s.balance > 0)
      .map((s: any) => ({
        type: 'Sale',
        ref: s.invoiceNumber,
        customerName: s.customerName,
        customerPhone: s.customerPhone,
        balance: s.balance,
        device: s.items?.map((i: any) => i.name).join(', ') || 'Products',
      })),
  ];

  const totalPendingAmount = pendingBalances.reduce((sum, item) => sum + item.balance, 0);

  // Financial aggregates
  const todayIsoPrefix = now.toISOString().slice(0, 10);
  const currentMonthPrefix = now.toISOString().slice(0, 7);

  const todaySales = (db.sales || []).filter((s: any) => s.date?.startsWith(todayIsoPrefix));
  const monthSales = (db.sales || []).filter((s: any) => s.date?.startsWith(currentMonthPrefix));
  const todaySalesTotal = todaySales.reduce((sum: number, s: any) => sum + (s.totalAmount || 0), 0);
  const monthSalesTotal = monthSales.reduce((sum: number, s: any) => sum + (s.totalAmount || 0), 0);

  const todayExpenses = (db.expenses || []).filter((e: any) => e.date?.startsWith(todayIsoPrefix));
  const monthExpenses = (db.expenses || []).filter((e: any) => e.date?.startsWith(currentMonthPrefix));
  const todayExpensesTotal = todayExpenses.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);
  const monthExpensesTotal = monthExpenses.reduce((sum: number, e: any) => sum + (e.amount || 0), 0);

  const inventorySummary = (db.inventory || []).map((item: any) => ({
    id: item.id,
    category: item.category,
    brand: item.brand,
    model: item.model,
    serialNumber: item.serialNumber,
    quantity: item.quantity,
    salePrice: item.salePrice,
    purchasePrice: item.purchasePrice,
    specs: item.specs || null,
    minStockAlert: item.minStockAlert,
  }));

  const activeRepairsList = (db.repairs || []).map((r: any) => ({
    id: r.id,
    customerName: r.customerName,
    customerPhone: r.customerPhone,
    device: `${r.brand} ${r.model}`,
    serialNumber: r.serialNumber,
    status: r.status,
    fault: r.customerComplaint,
    estimatedCost: r.estimatedCost,
    advancePayment: r.advancePayment,
    remainingAmount: r.remainingAmount,
    receivedDate: r.receivedDate,
    expectedDeliveryDate: r.expectedDeliveryDate,
  }));

  const invoicesList = (db.sales || []).map((s: any) => ({
    invoiceNumber: s.invoiceNumber,
    customerName: s.customerName,
    customerPhone: s.customerPhone,
    date: s.date,
    totalAmount: s.totalAmount,
    balance: s.balance,
    items: s.items?.map((i: any) => `${i.name} (Qty: ${i.quantity})`).join(', '),
  }));

  // 2. Attempt Gemini AI processing
  if (ai) {
    try {
      const systemInstruction = `You are 'Shop Assistant', the voice AI copilot for 'Arora Laptop Hisar', a premier computer and laptop workshop located in Computer Market, Hisar, Haryana (Tel: 98960-12345).
Owner: Sunil Arora.
You understand and converse naturally in:
- Hindi (Devanagari or Romanized)
- Hinglish (e.g. "Rajesh ka laptop kaisa chal raha hai", "bahar kitne laptop gaye hue hain", "Dell charger ka stock check karo")
- English

Today's Date: ${now.toDateString()} (ISO: ${now.toISOString()})
Active Screen: ${currentTab}

LIVE WORKSHOP DATABASE DIGEST (GROUND TRUTH - NEVER HALLUCINATE OR INVENT OTHER DATA):
- Total Stock items: ${inventorySummary.length} products
- Inventory breakdown: ${JSON.stringify(inventorySummary)}
- Outside Technician Devices (${outsideDevices.length} items): ${JSON.stringify(outsideDevices)}
- Active Repairs (${activeRepairsList.length} items): ${JSON.stringify(activeRepairsList)}
- Overdue Repairs: ${overdueRepairs.length} devices
- Invoices / Sales: ${JSON.stringify(invoicesList)}
- Pending Customer Balances (${pendingBalances.length} customers, Total ₹${totalPendingAmount.toLocaleString('en-IN')}): ${JSON.stringify(pendingBalances)}
- Financials:
  - Today's Sales: ₹${todaySalesTotal.toLocaleString('en-IN')} (${todaySales.length} bills)
  - This Month Sales: ₹${monthSalesTotal.toLocaleString('en-IN')} (${monthSales.length} bills)
  - Today's Expenses: ₹${todayExpensesTotal.toLocaleString('en-IN')}
  - This Month Expenses: ₹${monthExpensesTotal.toLocaleString('en-IN')}

CRITICAL OPERATIONAL RULES:
1. NEVER invent prices, customer names, stock counts, or profits. Quote ONLY from the live data above.
2. If the user asks about outside technicians or overdue devices, give exact details: Job ID, device name, technician name, days outside, and whether overdue.
3. If the user asks to print an invoice (e.g., "print invoice INV-2026-089" or "bill print karo Dr. Meenakshi ka"), action type MUST be "PRINT_INVOICE" with targetId = invoiceNumber.
4. If the user asks to navigate (e.g. "repairs dikhao", "inventory kholo", "dashboard par chalo"), action type MUST be "NAVIGATE" with targetTab.
5. If the user asks to create a repair job, customer, sale, or expense, return the appropriate "PROPOSE_CREATE_*" action with requiresConfirmation = true, and fill the payload with interpreted fields. Ask confirmation before committing.
6. If the user asks to update a repair status or mark a technician returned, return "PROPOSE_UPDATE_STATUS" or "PROPOSE_TECH_RETURN" with requiresConfirmation = true.
7. Keep speechText polite, warm, concise, and professional. It will be read aloud via voice synthesis.

OUTPUT JSON SCHEMA:
{
  "speechText": "Natural response in the user's language (Hindi / Hinglish / English)",
  "displayMarkdown": "Optional markdown text for rich visual display with bullet points",
  "action": {
    "type": "NONE" | "NAVIGATE" | "SEARCH" | "PRINT_INVOICE" | "PROPOSE_CREATE_REPAIR" | "PROPOSE_CREATE_SALE" | "PROPOSE_CREATE_EXPENSE" | "PROPOSE_UPDATE_STATUS" | "PROPOSE_TECH_RETURN",
    "targetTab": "dashboard" | "repairs" | "technicians" | "device-profile" | "customers" | "inventory" | "sales" | "invoices" | "payments" | "expenses" | "warranties" | "reports" | "alerts",
    "targetId": "string (optional ID like ALH-1041 or INV-2026-089)",
    "searchQuery": "string (optional)",
    "requiresConfirmation": boolean,
    "confirmationTitle": "string (e.g. 'Draft New Repair Job')",
    "confirmationSummary": "string (summary of fields for the user to confirm)",
    "payload": object (interpreted fields for the action)
  },
  "dataSummary": {
    "type": "outside_tech" | "stock" | "report" | "balance" | "repair" | "customer",
    "title": "string",
    "items": [{"label": "string", "value": "string or number", "badge": "string (optional)", "badgeColor": "string (optional)"}]
  },
  "suggestions": ["string", "string", "string"]
}`;

      const historyFormatted = conversationHistory.slice(-4).map((h) => ({
        role: h.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: h.text }],
      }));

      const contents = [
        ...historyFormatted,
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('AI response timed out, using instant local NLP engine')), 3500)
      );

      const aiResponse: any = await Promise.race([
        ai.models.generateContent({
          model: 'gemini-3.8-flash',
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        }),
        timeoutPromise,
      ]);

      const responseText = aiResponse.text?.trim() || '{}';
      const parsed = JSON.parse(responseText);

      return {
        speechText: parsed.speechText || 'Ji, aapka command samajh liya gaya hai.',
        displayMarkdown: parsed.displayMarkdown,
        action: parsed.action || { type: 'NONE' },
        dataSummary: parsed.dataSummary,
        suggestions: parsed.suggestions || [
          'Outside tech status dikhao',
          '512GB SSD ka stock check karo',
          'Aaj ki sales report batao',
        ],
      };
    } catch (aiErr) {
      console.warn('Gemini AI call encountered error, falling back to rule-based engine:', aiErr);
    }
  }

  // 3. Robust Rule-Based Fallback Engine (Ensures 100% functionality even offline)
  return executeRuleBasedFallback(message, db, outsideDevices, pendingBalances, inventorySummary, {
    todaySalesTotal,
    monthSalesTotal,
    todayExpensesTotal,
    monthExpensesTotal,
    overdueRepairsCount: overdueRepairs.length,
  });
}

function executeRuleBasedFallback(
  rawMessage: string,
  db: any,
  outsideDevices: any[],
  pendingBalances: any[],
  inventorySummary: any[],
  financials: any
) {
  const msg = rawMessage.toLowerCase().trim();

  // 1. Outside Technician Tracker
  if (
    msg.includes('outside') ||
    msg.includes('technician') ||
    msg.includes('bahar') ||
    msg.includes('overdue tech')
  ) {
    const overdueList = outsideDevices.filter((d) => d.isOverdue);
    let speech = `Total ${outsideDevices.length} devices outside technicians ke paas hain. `;
    if (overdueList.length > 0) {
      speech += `${overdueList.length} device overdue ho chuke hain: ${overdueList
        .map((d) => `${d.brand} ${d.model} (${d.technicianName} ke paas, ${d.daysOutside} din se)`)
        .join(', ')}.`;
    } else {
      speech += `Koi bhi outside device abhi overdue nahi hai.`;
    }

    return {
      speechText: speech,
      action: {
        type: 'NAVIGATE',
        targetTab: 'technicians',
      },
      dataSummary: {
        type: 'outside_tech',
        title: 'Outside Technician Tracker Status',
        items: outsideDevices.map((d) => ({
          label: `${d.jobId} · ${d.brand} ${d.model}`,
          value: `${d.technicianName} (${d.daysOutside} Days)`,
          badge: d.isOverdue ? 'OVERDUE' : 'On Track',
          badgeColor: d.isOverdue ? 'bg-red-600 text-white' : 'bg-blue-600 text-white',
        })),
      },
      suggestions: ['Mark returned for ALH-1041', 'Repair queue dikhao', 'Inventory check karo'],
    };
  }

  // 2. Print Invoice
  if (msg.includes('print') || msg.includes('invoice print') || msg.includes('bill print')) {
    const match = msg.match(/inv-2026-\d{3}/i);
    const invoiceNum = match ? match[0].toUpperCase() : (db.sales?.[0]?.invoiceNumber || 'INV-2026-089');
    return {
      speechText: `Invoice ${invoiceNum} open karke print dialog start kar raha hoon.`,
      action: {
        type: 'PRINT_INVOICE',
        targetTab: 'invoices',
        targetId: invoiceNum,
        payload: { invoiceNumber: invoiceNum },
      },
      suggestions: ['All invoices dikhao', 'Today sales report', 'New repair banao'],
    };
  }

  // 3. Inventory & Stock Lookup
  const isStockIntent =
    msg.includes('stock') ||
    msg.includes('inventory') ||
    msg.includes('kitne') ||
    msg.includes('price') ||
    msg.includes('rate') ||
    msg.includes('available') ||
    msg.includes('kaunsa laptop') ||
    (msg.includes('check') && (msg.includes('ram') || msg.includes('ssd') || msg.includes('charger') || msg.includes('screen')));

  if (isStockIntent) {
    let matchedItems = inventorySummary;
    if (msg.includes('ram')) matchedItems = inventorySummary.filter((i) => i.category === 'RAM');
    else if (msg.includes('ssd')) matchedItems = inventorySummary.filter((i) => i.category === 'SSD');
    else if (msg.includes('charger')) matchedItems = inventorySummary.filter((i) => i.category === 'Charger');
    else if (msg.includes('battery')) matchedItems = inventorySummary.filter((i) => i.category === 'Battery');
    else if (msg.includes('display') || msg.includes('screen')) matchedItems = inventorySummary.filter((i) => i.category === 'Display');
    else if (msg.includes('laptop')) matchedItems = inventorySummary.filter((i) => i.category === 'Laptop');

    const topItems = matchedItems.slice(0, 5);
    const speech = `Inventory mein ${topItems
      .map((i) => `${i.brand} ${i.model}: ${i.quantity} available (₹${i.salePrice.toLocaleString('en-IN')})`)
      .join(', ')}.`;

    return {
      speechText: speech,
      action: {
        type: 'NAVIGATE',
        targetTab: 'inventory',
      },
      dataSummary: {
        type: 'stock',
        title: 'Inventory Stock Availability',
        items: topItems.map((i) => ({
          label: `${i.category}: ${i.brand} ${i.model}`,
          value: `${i.quantity} in stock · ₹${i.salePrice.toLocaleString('en-IN')}`,
          badge: i.quantity <= i.minStockAlert ? 'Low Stock' : 'In Stock',
          badgeColor: i.quantity <= i.minStockAlert ? 'bg-amber-600 text-white' : 'bg-emerald-600 text-white',
        })),
      },
      suggestions: ['Add new stock item', 'RAM 8GB price check', 'Show all laptops'],
    };
  }

  // 4. Pending Payments & Customer Balances
  if (
    msg.includes('pending') ||
    msg.includes('balance') ||
    msg.includes('udhari') ||
    msg.includes('baki') ||
    msg.includes('dues')
  ) {
    const totalDue = pendingBalances.reduce((acc, p) => acc + p.balance, 0);
    const speech = `Total ₹${totalDue.toLocaleString('en-IN')} pending dues hain across ${pendingBalances.length} records.`;
    return {
      speechText: speech,
      action: {
        type: 'NAVIGATE',
        targetTab: 'payments',
      },
      dataSummary: {
        type: 'balance',
        title: 'Customer Outstanding Balances',
        items: pendingBalances.slice(0, 6).map((p) => ({
          label: `${p.customerName} (${p.ref})`,
          value: `₹${p.balance.toLocaleString('en-IN')}`,
          badge: p.type,
          badgeColor: 'bg-red-100 text-red-800',
        })),
      },
      suggestions: ['Record payment', 'Invoices list', 'Business report'],
    };
  }

  // 5. Reports & Financial Summary
  if (
    msg.includes('report') ||
    msg.includes('sales') ||
    msg.includes('profit') ||
    msg.includes('hisab') ||
    msg.includes('kamai')
  ) {
    const speech = `Aaj ki total sale ₹${financials.todaySalesTotal.toLocaleString('en-IN')} hai. Is mahine ki sales ₹${financials.monthSalesTotal.toLocaleString('en-IN')} aur expenses ₹${financials.monthExpensesTotal.toLocaleString('en-IN')} hain.`;
    return {
      speechText: speech,
      action: {
        type: 'NAVIGATE',
        targetTab: 'reports',
      },
      dataSummary: {
        type: 'report',
        title: 'Financial Performance Summary',
        items: [
          { label: "Today's Sales", value: `₹${financials.todaySalesTotal.toLocaleString('en-IN')}` },
          { label: 'This Month Sales', value: `₹${financials.monthSalesTotal.toLocaleString('en-IN')}` },
          { label: "Today's Expenses", value: `₹${financials.todayExpensesTotal.toLocaleString('en-IN')}` },
          { label: 'This Month Expenses', value: `₹${financials.monthExpensesTotal.toLocaleString('en-IN')}` },
        ],
      },
      suggestions: ['View full business reports', 'Expenses list', 'Pending customer payments'],
    };
  }

  // 6. Draft New Repair Job (Requirement 5 & 6)
  if (
    msg.includes('new repair') ||
    msg.includes('naya repair') ||
    msg.includes('job sheet banao') ||
    msg.includes('repair enter') ||
    msg.includes('create repair') ||
    (msg.includes('repair') && (msg.includes('banao') || msg.includes('add') || msg.includes('customer')))
  ) {
    const phoneMatch = rawMessage.match(/\b(?:\+91[-\s]?)?[6-9]\d{4}[-\s]?\d{5}\b/) || rawMessage.match(/\b\d{10}\b/);
    const costMatch = rawMessage.match(/(?:cost|estimate|kharcha|rs\.?|inr|₹)\s*[:=]?\s*(\d+)/i) || rawMessage.match(/(\d{3,5})\s*(?:rs|rupaye|kharcha)/i);
    const advanceMatch = rawMessage.match(/(?:advance|jama)\s*[:=]?\s*(\d+)/i);

    let brand = 'Laptop';
    if (/dell/i.test(rawMessage)) brand = 'Dell';
    else if (/hp/i.test(rawMessage)) brand = 'HP';
    else if (/lenovo|thinkpad/i.test(rawMessage)) brand = 'Lenovo';
    else if (/apple|macbook/i.test(rawMessage)) brand = 'Apple';
    else if (/asus/i.test(rawMessage)) brand = 'Asus';
    else if (/acer/i.test(rawMessage)) brand = 'Acer';

    const customerPhone = phoneMatch ? phoneMatch[0].replace(/\s+/g, '-') : '98120-99887';
    const estimatedCost = costMatch ? parseInt(costMatch[1], 10) : 2500;
    const advancePayment = advanceMatch ? parseInt(advanceMatch[1], 10) : 500;

    // Extract customer name if mentioned
    let customerName = 'Walk-in Customer';
    const nameMatch = rawMessage.match(/(?:customer|name|grahak|banao)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z]+)?)/);
    if (nameMatch) {
      customerName = nameMatch[1];
    }

    const draftPayload = {
      customerName,
      customerPhone,
      deviceType: /macbook/i.test(rawMessage) ? 'MacBook' : /desktop/i.test(rawMessage) ? 'Desktop' : 'Laptop',
      brand,
      model: `${brand} Standard Series`,
      customerComplaint: rawMessage.replace(/new repair|naya repair|job sheet banao|create repair/gi, '').trim() || 'Display flickering / power diagnostic',
      estimatedCost,
      advancePayment,
    };

    return {
      speechText: `Naya repair job sheet prepare kar diya hai ${customerName} ke liye (${brand} ${draftPayload.deviceType}). Estimated cost ₹${estimatedCost.toLocaleString('en-IN')}, Advance ₹${advancePayment.toLocaleString('en-IN')}. Kripya verify karke confirm karein.`,
      action: {
        type: 'PROPOSE_CREATE_REPAIR',
        targetTab: 'repairs',
        requiresConfirmation: true,
        confirmationTitle: 'Confirm New Repair Job Intake',
        confirmationSummary: `Customer: ${customerName} (${customerPhone}) | Device: ${brand} ${draftPayload.deviceType} | Est: ₹${estimatedCost.toLocaleString('en-IN')} | Adv: ₹${advancePayment.toLocaleString('en-IN')}`,
        payload: draftPayload,
      },
      suggestions: ['Confirm & Save Job', 'Change customer details', 'Cancel'],
    };
  }

  // 7. Record Sale (Requirement 5)
  if (msg.includes('sale') || msg.includes('becho') || msg.includes('sell') || msg.includes('bikri')) {
    const costMatch = rawMessage.match(/\b(\d{3,6})\b/);
    const amount = costMatch ? parseInt(costMatch[1], 10) : 25000;
    return {
      speechText: `Sale transaction draft prepare kiya hai ₹${amount.toLocaleString('en-IN')} ka. Please confirm karein.`,
      action: {
        type: 'PROPOSE_CREATE_SALE',
        targetTab: 'sales',
        requiresConfirmation: true,
        confirmationTitle: 'Confirm Counter Sale Record',
        confirmationSummary: `Item: Laptop / Hardware Sale | Total Amount: ₹${amount.toLocaleString('en-IN')} | Received: ₹${amount.toLocaleString('en-IN')}`,
        payload: {
          productName: 'Laptop / Component Sale',
          totalAmount: amount,
          amountReceived: amount,
          paymentMethod: 'UPI',
        },
      },
      suggestions: ['Confirm & Save Sale', 'Cancel'],
    };
  }

  // 8. Record Expense (Requirement 5)
  if (msg.includes('expense') || msg.includes('kharcha') || msg.includes('kharch')) {
    const costMatch = rawMessage.match(/\b(\d{2,6})\b/);
    const amount = costMatch ? parseInt(costMatch[1], 10) : 500;
    return {
      speechText: `Shop expense draft prepare kiya hai ₹${amount.toLocaleString('en-IN')} ka. Please confirm karein.`,
      action: {
        type: 'PROPOSE_CREATE_EXPENSE',
        targetTab: 'expenses',
        requiresConfirmation: true,
        confirmationTitle: 'Confirm Shop Operating Expense',
        confirmationSummary: `Category: Miscellaneous / Workshop | Amount: ₹${amount.toLocaleString('en-IN')}`,
        payload: {
          category: 'Miscellaneous',
          amount,
          recipient: 'Workshop Counter',
          paymentMethod: 'Cash',
          notes: rawMessage,
        },
      },
      suggestions: ['Confirm & Save Expense', 'Cancel'],
    };
  }

  // 9. Update Repair Status or Technician Return
  if (msg.includes('mark returned') || msg.includes('wapas aaya') || msg.includes('returned')) {
    const match = rawMessage.match(/ALH-\d{4}/i);
    const targetJobId = match ? match[0].toUpperCase() : 'ALH-1041';
    return {
      speechText: `Job ${targetJobId} ko outside technician se returned mark karne ka draft ready hai. Confirm karein?`,
      action: {
        type: 'PROPOSE_TECH_RETURN',
        targetTab: 'technicians',
        targetId: targetJobId,
        requiresConfirmation: true,
        confirmationTitle: `Confirm Technician Return (${targetJobId})`,
        confirmationSummary: `Job: ${targetJobId} | Work: Chip repair completed | Move to: Returned / Testing`,
        payload: {
          jobId: targetJobId,
          workCompleted: 'Motherboard IC repair completed',
          finalTechnicianCharge: 1200,
          deviceCondition: 'Tested working',
        },
      },
      suggestions: ['Confirm & Mark Returned', 'Cancel'],
    };
  }

  // 10. Navigation Commands
  if (msg.includes('repairs') || msg.includes('repair queue') || msg.includes('open repair')) {
    return {
      speechText: 'Repair queue open kar diya hai.',
      action: { type: 'NAVIGATE', targetTab: 'repairs' },
      suggestions: ['New repair banao', 'Outside tech check karo', 'Overdue repairs'],
    };
  }

  if (msg.includes('customer') || msg.includes('grahak')) {
    return {
      speechText: 'Customers list open kar di hai.',
      action: { type: 'NAVIGATE', targetTab: 'customers' },
      suggestions: ['Search customer', 'Customer balance check karo'],
    };
  }

  if (msg.includes('dashboard') || msg.includes('home')) {
    return {
      speechText: 'Workshop Dashboard par switch kar diya hai.',
      action: { type: 'NAVIGATE', targetTab: 'dashboard' },
      suggestions: ['New repair banao', 'Check stock', 'Outside tech status'],
    };
  }

  // Default Search / Assistance
  return {
    speechText: `Main Arora Laptop Hisar ka Shop Assistant hoon. Aap voice ya text se repairs search kar sakte hain, outside tech status check kar sakte hain, stock pata kar sakte hain, ya invoices print kar sakte hain.`,
    action: {
      type: 'SEARCH',
      searchQuery: rawMessage,
    },
    suggestions: [
      'Outside tech status dikhao',
      '512GB SSD ka stock check karo',
      'Aaj ki sale report batao',
      'Invoice INV-2026-089 print karo',
    ],
  };
}
