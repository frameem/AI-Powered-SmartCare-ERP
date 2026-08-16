import { Router, Response } from 'express';
import { Medicine, PharmacySale } from '../models/Pharmacy.js';
import { Invoice } from '../models/Billing.js';
import { AccountTransaction } from '../models/Accounts.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const pharmacyRouter = Router();

pharmacyRouter.use(authenticateToken);

// ======================== MEDICINE INVENTORY ========================

// GET /api/pharmacy/medicines
pharmacyRouter.get('/medicines', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category, search, stockStatus } = req.query;
    const query: any = {};

    if (category && category !== 'all') query.category = category;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { genericName: { $regex: search, $options: 'i' } },
        { manufacturer: { $regex: search, $options: 'i' } },
      ];
    }

    if (stockStatus === 'low') {
      query.$expr = { $lte: ['$stockQuantity', '$minStockLevel'] };
    }

    const medicines = await Medicine.find(query).sort({ name: 1 });
    res.json({ success: true, data: medicines });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/pharmacy/medicines (Add/Stock In medicine)
pharmacyRouter.post('/medicines', requirePermission('pharmacy.stock'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, genericName, category, manufacturer, batchNumber, expiryDate, unitPrice, costPrice, stockQuantity, minStockLevel, rackLocation } = req.body;

    if (!name || !genericName || !unitPrice || !stockQuantity) {
      res.status(400).json({ success: false, message: 'Name, generic name, unit price, and stock quantity are required.' });
      return;
    }

    const count = await Medicine.countDocuments();
    const medicineId = `MED-${(count + 1).toString().padStart(4, '0')}`;

    const newMedicine = await Medicine.create({
      medicineId,
      name: name.trim(),
      genericName: genericName.trim(),
      category: category || 'General',
      manufacturer: manufacturer || 'Standard Pharma',
      batchNumber: batchNumber || `BAT-${Date.now().toString().slice(-5)}`,
      expiryDate: expiryDate || '2028-12-31',
      unitPrice: Number(unitPrice),
      costPrice: Number(costPrice) || Number(unitPrice) * 0.75,
      stockQuantity: Number(stockQuantity),
      minStockLevel: Number(minStockLevel) || 20,
      rackLocation: rackLocation || 'Rack A1',
    });

    res.status(201).json({ success: true, message: 'Medicine added to inventory.', data: newMedicine });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/pharmacy/medicines/:id
pharmacyRouter.put('/medicines/:id', requirePermission('pharmacy.stock'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!medicine) {
      res.status(404).json({ success: false, message: 'Medicine not found.' });
      return;
    }
    res.json({ success: true, message: 'Medicine updated.', data: medicine });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// ======================== PHARMACY SALES ========================

// GET /api/pharmacy/sales
pharmacyRouter.get('/sales', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const sales = await PharmacySale.find().sort({ createdAt: -1 });
    res.json({ success: true, data: sales });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/pharmacy/sales (Enforces stock verification & decrements MongoDB stock!)
pharmacyRouter.post('/sales', requirePermission('pharmacy.sell'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { patientId, customerName, customerPhone, items, discount = 0, paymentMethod = 'cash' } = req.body;

    if (!customerName || !items || items.length === 0) {
      res.status(400).json({ success: false, message: 'Customer name and at least one medicine item are required.' });
      return;
    }

    // 1. Stock verification in MongoDB
    for (const item of items) {
      const medicine = await Medicine.findOne({ medicineId: item.medicineId });
      if (!medicine) {
        res.status(404).json({ success: false, message: `Medicine ID ${item.medicineId} not found in inventory.` });
        return;
      }
      if (medicine.stockQuantity < item.quantity) {
        res.status(400).json({
          success: false,
          message: `Insufficient stock for ${medicine.name}. Available: ${medicine.stockQuantity}, Requested: ${item.quantity}. Sale rejected.`,
        });
        return;
      }
    }

    // 2. Decrement stock in MongoDB & compute totals
    let subtotal = 0;
    const saleItems = [];

    for (const item of items) {
      const medicine = await Medicine.findOne({ medicineId: item.medicineId });
      if (medicine) {
        medicine.stockQuantity = medicine.stockQuantity - item.quantity;
        await medicine.save();

        const itemTotal = medicine.unitPrice * item.quantity;
        subtotal += itemTotal;
        saleItems.push({
          medicineId: medicine.medicineId,
          medicineName: medicine.name,
          unitPrice: medicine.unitPrice,
          quantity: item.quantity,
          total: itemTotal,
        });
      }
    }

    const totalAmount = Math.max(0, subtotal - Number(discount));
    const count = await PharmacySale.countDocuments();
    const saleId = `POS-2026-${(count + 1).toString().padStart(5, '0')}`;

    const newSale = await PharmacySale.create({
      saleId,
      patientId: patientId || undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone || '',
      items: saleItems,
      subtotal,
      discount: Number(discount),
      tax: 0,
      totalAmount,
      paymentMethod,
      paymentStatus: 'paid',
      soldBy: req.user?.name || req.user?.username || 'Pharmacist',
    });

    // Record revenue in Accounts ledger
    const txId = `INC-PHARM-${saleId}`;
    await AccountTransaction.create({
      transactionId: txId,
      type: 'income',
      category: 'Pharmacy Sales',
      amount: totalAmount,
      paymentMethod: paymentMethod === 'cash' ? 'cash' : 'card',
      description: `Pharmacy POS counter sale #${saleId} to ${customerName}`,
      referenceId: saleId,
      branch: 'Main Campus Hospital',
      date: new Date().toISOString().split('T')[0],
      recordedBy: req.user?.name || req.user?.username || 'Pharmacy Cashier',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'pharmacist',
      userRole: req.user?.role,
      action: 'PHARMACY_SALE',
      module: 'Pharmacy',
      recordId: newSale._id.toString(),
      details: `Completed pharmacy sale #${saleId} ($${totalAmount}). Stock quantities updated in database.`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: `Sale #${saleId} completed. Stock quantities updated in MongoDB. Total: $${totalAmount}`,
      data: newSale,
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
