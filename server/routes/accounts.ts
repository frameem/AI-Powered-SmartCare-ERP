import { Router, Response } from 'express';
import { AccountTransaction } from '../models/Accounts.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const accountsRouter = Router();

accountsRouter.use(authenticateToken);

// GET /api/accounts/transactions
accountsRouter.get('/transactions', requirePermission('accounts.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type, category, date, startDate, endDate } = req.query;
    const query: any = {};

    if (type && type !== 'all') query.type = type;
    if (category && category !== 'all') query.category = category;
    if (date) query.date = date;
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    const transactions = await AccountTransaction.find(query).sort({ date: -1, createdAt: -1 });
    res.json({ success: true, data: transactions });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// GET /api/accounts/summary (Income, Expense, Net Surplus)
accountsRouter.get('/summary', requirePermission('accounts.view'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const incomeAgg = await AccountTransaction.aggregate([
      { $match: { type: 'income' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const expenseAgg = await AccountTransaction.aggregate([
      { $match: { type: 'expense' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);

    const categoryBreakdown = await AccountTransaction.aggregate([
      { $group: { _id: { type: '$type', category: '$category' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    const totalIncome = incomeAgg[0]?.total || 0;
    const totalExpense = expenseAgg[0]?.total || 0;
    const netBalance = totalIncome - totalExpense;

    res.json({
      success: true,
      data: {
        totalIncome,
        totalExpense,
        netBalance,
        categoryBreakdown,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/accounts/transactions (Record manual income/expense)
accountsRouter.post('/transactions', requirePermission('accounts.record'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { type, category, amount, paymentMethod, description, referenceId, branch, date } = req.body;

    if (!type || !category || !amount || !description) {
      res.status(400).json({ success: false, message: 'Type, category, amount, and description are required.' });
      return;
    }

    const count = await AccountTransaction.countDocuments();
    const prefix = type === 'income' ? 'INC' : 'EXP';
    const transactionId = `${prefix}-${Date.now().toString().slice(-6)}-${count + 1}`;

    const newTx = await AccountTransaction.create({
      transactionId,
      type,
      category,
      amount: Number(amount),
      paymentMethod: paymentMethod || 'cash',
      description,
      referenceId,
      branch: branch || 'Main Campus Hospital',
      date: date || new Date().toISOString().split('T')[0],
      recordedBy: req.user?.name || req.user?.username || 'Accountant',
    });

    res.status(201).json({
      success: true,
      message: `${type.toUpperCase()} transaction of $${amount} recorded in general ledger.`,
      data: newTx,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
