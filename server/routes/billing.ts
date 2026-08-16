import { Router, Response } from 'express';
import { Invoice } from '../models/Billing.js';
import { Patient } from '../models/Patient.js';
import { AccountTransaction } from '../models/Accounts.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const billingRouter = Router();

billingRouter.use(authenticateToken);

// GET /api/billing/invoices
billingRouter.get('/invoices', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { status, module, patientId, search } = req.query;
    const query: any = {};

    if (status && status !== 'all') query.status = status;
    if (module && module !== 'all') query.module = module;
    if (patientId) query.patientId = patientId;
    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
        { patientName: { $regex: search, $options: 'i' } },
        { patientId: { $regex: search, $options: 'i' } },
      ];
    }

    const invoices = await Invoice.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: invoices });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// GET /api/billing/invoices/:id
billingRouter.get('/invoices/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      res.status(404).json({ success: false, message: 'Invoice not found.' });
      return;
    }
    res.json({ success: true, data: invoice });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/billing/invoices (Create custom hospital invoice)
billingRouter.post('/invoices', requirePermission('billing.create'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, module, items, discount = 0, tax = 0, dueDate } = req.body;

    if (!patientId || !items || items.length === 0) {
      res.status(400).json({ success: false, message: 'Patient ID and at least one billable item are required.' });
      return;
    }

    const patient = await Patient.findOne({ patientId });
    if (!patient) {
      res.status(404).json({ success: false, message: 'Patient record not found.' });
      return;
    }

    const subtotal = items.reduce((acc: number, item: any) => acc + Number(item.total || item.unitPrice * item.quantity), 0);
    const totalAmount = Math.max(0, subtotal - Number(discount) + Number(tax));

    const count = await Invoice.countDocuments();
    const invoiceNumber = `INV-${new Date().getFullYear()}-${(count + 1).toString().padStart(5, '0')}`;

    const newInvoice = await Invoice.create({
      invoiceNumber,
      patientId: patient.patientId,
      patientName: patient.name,
      module: module || 'General',
      items,
      subtotal,
      discount: Number(discount),
      tax: Number(tax),
      totalAmount,
      paidAmount: 0,
      dueAmount: totalAmount,
      status: 'UNPAID',
      dueDate: dueDate || new Date().toISOString().split('T')[0],
      paymentHistory: [],
    });

    res.status(201).json({
      success: true,
      message: `Invoice ${invoiceNumber} generated for ${patient.name}.`,
      data: newInvoice,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/billing/invoices/:id/pay (Collect Payment - Updates UNPAID / PARTIAL / PAID status in MongoDB)
billingRouter.post('/invoices/:id/pay', requirePermission('billing.collect'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { amount, paymentMethod = 'cash', transactionRef } = req.body;

    if (!amount || Number(amount) <= 0) {
      res.status(400).json({ success: false, message: 'Valid payment amount is required.' });
      return;
    }

    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      res.status(404).json({ success: false, message: 'Invoice not found.' });
      return;
    }

    if (invoice.status === 'PAID') {
      res.status(400).json({ success: false, message: 'Invoice is already fully paid.' });
      return;
    }

    const payAmount = Math.min(Number(amount), invoice.dueAmount);
    invoice.paidAmount = invoice.paidAmount + payAmount;
    invoice.dueAmount = Math.max(0, invoice.totalAmount - invoice.paidAmount);

    if (invoice.dueAmount === 0) {
      invoice.status = 'PAID';
    } else {
      invoice.status = 'PARTIAL';
    }

    invoice.paymentHistory.push({
      amount: payAmount,
      paymentMethod,
      transactionRef: transactionRef || `TXN-${Date.now().toString().slice(-6)}`,
      paidAt: new Date(),
      receivedBy: req.user?.name || req.user?.username || 'Cashier Counter',
    });

    await invoice.save();

    // Log revenue transaction in Accounts module!
    const txId = `INC-BILL-${invoice.invoiceNumber}-${Date.now().toString().slice(-4)}`;
    await AccountTransaction.create({
      transactionId: txId,
      type: 'income',
      category: 'Patient Billing',
      amount: payAmount,
      paymentMethod: paymentMethod === 'cash' ? 'cash' : 'card',
      description: `Hospital bill payment collected for Invoice #${invoice.invoiceNumber} (${invoice.patientName})`,
      referenceId: invoice.invoiceNumber,
      branch: 'Main Campus Hospital',
      date: new Date().toISOString().split('T')[0],
      recordedBy: req.user?.name || req.user?.username || 'Billing Desk',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'cashier',
      userRole: req.user?.role,
      action: 'COLLECT_BILL_PAYMENT',
      module: 'Billing',
      recordId: invoice._id.toString(),
      details: `Collected payment of $${payAmount} for invoice #${invoice.invoiceNumber}. New invoice status: ${invoice.status}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({
      success: true,
      message: `Payment of $${payAmount} collected. Invoice status updated to ${invoice.status} (Remaining Due: $${invoice.dueAmount}).`,
      data: invoice,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
