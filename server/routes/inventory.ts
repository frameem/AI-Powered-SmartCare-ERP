import { Router, Response } from 'express';
import { InventoryItem, InventoryTransaction } from '../models/Inventory.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, requirePermission, AuthRequest } from '../middleware/auth.js';

export const inventoryRouter = Router();

inventoryRouter.use(authenticateToken);

// GET /api/inventory/items
inventoryRouter.get('/items', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { category, search } = req.query;
    const query: any = {};
    if (category && category !== 'all') query.category = category;
    if (search) query.name = { $regex: search, $options: 'i' };

    const items = await InventoryItem.find(query).sort({ category: 1, name: 1 });
    res.json({ success: true, data: items });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/inventory/items
inventoryRouter.post('/items', requirePermission('inventory.manage'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, category, quantity, unit, minQuantity, unitCost, supplier, location } = req.body;

    if (!name || !category || quantity === undefined || !unit) {
      res.status(400).json({ success: false, message: 'Name, category, quantity, and unit are required.' });
      return;
    }

    const count = await InventoryItem.countDocuments();
    const itemId = `INV-${(count + 1).toString().padStart(4, '0')}`;

    const newItem = await InventoryItem.create({
      itemId,
      name: name.trim(),
      category,
      quantity: Number(quantity),
      unit: unit.trim(),
      minQuantity: Number(minQuantity) || 10,
      unitCost: Number(unitCost) || 0,
      supplier: supplier || 'Standard Supplier',
      location: location || 'Main Store',
      lastRestocked: new Date(),
    });

    res.status(201).json({ success: true, message: 'Inventory item cataloged.', data: newItem });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/inventory/transactions (Updates MongoDB stock values!)
inventoryRouter.post('/transactions', requirePermission('inventory.manage'), async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { itemId, type, quantity, reason, referenceNo } = req.body;

    if (!itemId || !type || !quantity) {
      res.status(400).json({ success: false, message: 'Item ID, type, and quantity are required.' });
      return;
    }

    const item = await InventoryItem.findOne({ itemId });
    if (!item) {
      res.status(404).json({ success: false, message: 'Inventory item not found.' });
      return;
    }

    const qty = Number(quantity);
    const previousQuantity = item.quantity;
    let newQuantity = previousQuantity;

    if (type === 'purchase' || type === 'stock-in' || type === 'adjustment') {
      newQuantity = previousQuantity + qty;
      item.lastRestocked = new Date();
    } else if (type === 'stock-out' || type === 'damage' || type === 'transfer') {
      if (previousQuantity < qty) {
        res.status(400).json({
          success: false,
          message: `Insufficient inventory for ${item.name}. Available: ${previousQuantity}, Requested: ${qty}`,
        });
        return;
      }
      newQuantity = previousQuantity - qty;
    }

    item.quantity = newQuantity;
    await item.save();

    const count = await InventoryTransaction.countDocuments();
    const transactionId = `TX-INV-${(count + 1).toString().padStart(5, '0')}`;

    const log = await InventoryTransaction.create({
      transactionId,
      itemId,
      itemName: item.name,
      type,
      quantity: qty,
      previousQuantity,
      newQuantity,
      reason: reason || `Inventory ${type}`,
      performedBy: req.user?.name || req.user?.username || 'Store Keeper',
      referenceNo,
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'inventory',
      userRole: req.user?.role,
      action: 'INVENTORY_STOCK_UPDATE',
      module: 'Inventory',
      recordId: item._id.toString(),
      details: `${type.toUpperCase()} of ${qty} ${item.unit} for ${item.name}. Stock updated from ${previousQuantity} to ${newQuantity}.`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({
      success: true,
      message: `Inventory stock updated. New balance for ${item.name} is ${newQuantity} ${item.unit}.`,
      data: { item, transaction: log },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
