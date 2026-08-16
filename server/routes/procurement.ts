import { Router, Response } from 'express';
import { Procurement } from '../models/Procurement.js';
import { InventoryItem } from '../models/Inventory.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

export const procurementRouter = Router();

procurementRouter.use(authenticateToken);

// GET /api/procurement
procurementRouter.get('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const status = req.query.status as string;
    const query: any = {};
    if (status && status !== 'all') query.status = status;

    const list = await Procurement.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: list });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/procurement (Create Requisition)
procurementRouter.post('/', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const count = await Procurement.countDocuments();
    const requestNumber = `PR-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const items = req.body.items || [];
    const totalEstimatedCost = items.reduce(
      (sum: number, item: any) => sum + (Number(item.quantity) || 0) * (Number(item.estimatedCost) || 0),
      0
    );

    const newReq = await Procurement.create({
      ...req.body,
      requestNumber,
      totalEstimatedCost,
      department: req.user?.department || req.body.department || 'General',
      requesterName: req.user?.name || req.body.requesterName || 'Staff',
      status: 'pending-approval',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'user',
      userRole: req.user?.role,
      action: 'CREATE_PROCUREMENT_REQUEST',
      module: 'Procurement',
      recordId: newReq.requestNumber,
      details: `Created Requisition ${newReq.requestNumber} for ${newReq.department} ($${totalEstimatedCost})`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({ success: true, data: newReq });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/procurement/:id/approve (Manager / Super Admin approval)
procurementRouter.put('/:id/approve', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { comments } = req.body;
    const reqDoc = await Procurement.findById(req.params.id);
    if (!reqDoc) {
      res.status(404).json({ success: false, message: 'Request not found' });
      return;
    }

    const count = await Procurement.countDocuments({ poNumber: { $exists: true } });
    const poNumber = `PO-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    reqDoc.status = 'approved';
    reqDoc.approvedBy = req.user?.name || 'Administrator';
    reqDoc.approverComments = comments || 'Approved for procurement';
    reqDoc.poNumber = poNumber;
    await reqDoc.save();

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'user',
      userRole: req.user?.role,
      action: 'APPROVE_PROCUREMENT_REQUEST',
      module: 'Procurement',
      recordId: reqDoc.requestNumber,
      details: `Approved Requisition ${reqDoc.requestNumber} -> Issued PO: ${poNumber}`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({ success: true, data: reqDoc });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/procurement/:id/receive (Goods Received -> Auto-update Inventory)
procurementRouter.put('/:id/receive', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { supplierName } = req.body;
    const reqDoc = await Procurement.findById(req.params.id);
    if (!reqDoc) {
      res.status(404).json({ success: false, message: 'Request not found' });
      return;
    }

    reqDoc.status = 'goods-received';
    reqDoc.supplierName = supplierName || 'Global Medical Vendor Inc.';
    reqDoc.receivedDate = new Date().toISOString().split('T')[0];
    await reqDoc.save();

    // Auto-update inventory stocks for received items
    for (const itm of reqDoc.items) {
      const existing = await InventoryItem.findOne({
        name: { $regex: new RegExp(`^${itm.itemName}$`, 'i') },
      });
      if (existing) {
        existing.quantity += itm.quantity;
        await existing.save();
      } else {
        const invCount = await InventoryItem.countDocuments();
        await InventoryItem.create({
          itemId: `INV-${invCount + 101}`,
          name: itm.itemName,
          category: (itm.category as any) || 'General Supplies',
          quantity: itm.quantity,
          unit: itm.unit || 'pcs',
          minQuantity: 10,
          unitCost: itm.estimatedCost,
          supplier: reqDoc.supplierName,
          location: 'Central Medical Store',
        });
      }
    }

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'user',
      userRole: req.user?.role,
      action: 'RECEIVE_PROCUREMENT_GOODS',
      module: 'Procurement',
      recordId: reqDoc.requestNumber,
      details: `Goods received for PO ${reqDoc.poNumber}. Inventory stocks updated.`,
      ip: req.ip || '127.0.0.1',
    });

    res.json({ success: true, data: reqDoc });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
