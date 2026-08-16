import { Router, Response } from 'express';
import { ItAsset } from '../models/ItAsset.js';
import { ItTicket } from '../models/ItTicket.js';
import { AuditLog } from '../models/AuditLog.js';
import { authenticateToken, AuthRequest } from '../middleware/auth.js';

export const itRouter = Router();

itRouter.use(authenticateToken);

// GET /api/it/stats
itRouter.get('/stats', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const totalAssets = await ItAsset.countDocuments();
    const activeAssets = await ItAsset.countDocuments({ status: 'active' });
    const inMaintenanceAssets = await ItAsset.countDocuments({ status: 'in-maintenance' });

    const totalTickets = await ItTicket.countDocuments();
    const openTickets = await ItTicket.countDocuments({ status: 'open' });
    const inProgressTickets = await ItTicket.countDocuments({ status: 'in-progress' });
    const resolvedTickets = await ItTicket.countDocuments({ status: { $in: ['resolved', 'closed'] } });
    const urgentTickets = await ItTicket.countDocuments({ priority: 'urgent', status: { $ne: 'closed' } });

    res.json({
      success: true,
      data: {
        totalAssets,
        activeAssets,
        inMaintenanceAssets,
        totalTickets,
        openTickets,
        inProgressTickets,
        resolvedTickets,
        urgentTickets,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// GET /api/it/assets
itRouter.get('/assets', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const category = req.query.category as string;
    const status = req.query.status as string;
    const search = req.query.search as string;

    const query: any = {};
    if (category && category !== 'all') query.category = category;
    if (status && status !== 'all') query.status = status;
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { assetId: { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } },
        { assignedToName: { $regex: search, $options: 'i' } },
      ];
    }

    const assets = await ItAsset.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: assets });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/it/assets
itRouter.post('/assets', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const count = await ItAsset.countDocuments();
    const assetId = `ITA-${String(count + 101).padStart(4, '0')}`;

    const newAsset = await ItAsset.create({
      ...req.body,
      assetId,
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'user',
      userRole: req.user?.role,
      action: 'CREATE_IT_ASSET',
      module: 'IT Management',
      recordId: newAsset.assetId,
      details: `Added IT Asset ${newAsset.name} (${newAsset.assetId})`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({ success: true, data: newAsset });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/it/assets/:id
itRouter.put('/assets/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const updated = await ItAsset.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!updated) {
      res.status(404).json({ success: false, message: 'Asset not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// DELETE /api/it/assets/:id
itRouter.delete('/assets/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await ItAsset.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Asset removed successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// GET /api/it/tickets
itRouter.get('/tickets', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const status = req.query.status as string;
    const priority = req.query.priority as string;
    const category = req.query.category as string;

    const query: any = {};
    if (status && status !== 'all') query.status = status;
    if (priority && priority !== 'all') query.priority = priority;
    if (category && category !== 'all') query.category = category;

    // If user is ordinary employee and not IT/Admin, show only their own tickets
    const isItOrAdmin = ['Super Admin', 'Admin', 'IT Admin', 'IT Support'].includes(req.user?.role || '');
    if (!isItOrAdmin && req.user) {
      query.requesterId = req.user.username;
    }

    const tickets = await ItTicket.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: tickets });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// POST /api/it/tickets
itRouter.post('/tickets', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const count = await ItTicket.countDocuments();
    const ticketNumber = `TKT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    const newTicket = await ItTicket.create({
      ...req.body,
      ticketNumber,
      requesterId: req.user?.username || req.body.requesterId || 'user',
      requesterName: req.user?.name || req.body.requesterName || 'Staff Member',
      requesterDepartment: req.user?.department || req.body.requesterDepartment || 'General',
    });

    await AuditLog.create({
      userId: req.user?._id.toString(),
      username: req.user?.username || 'user',
      userRole: req.user?.role,
      action: 'CREATE_IT_TICKET',
      module: 'IT Support',
      recordId: newTicket.ticketNumber,
      details: `Created IT Support Ticket ${newTicket.ticketNumber}: ${newTicket.title}`,
      ip: req.ip || '127.0.0.1',
    });

    res.status(201).json({ success: true, data: newTicket });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});

// PUT /api/it/tickets/:id
itRouter.put('/tickets/:id', async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const updateData = { ...req.body };
    if (updateData.status === 'resolved' && !updateData.resolvedAt) {
      updateData.resolvedAt = new Date();
    }

    const updated = await ItTicket.findByIdAndUpdate(req.params.id, updateData, { new: true });
    if (!updated) {
      res.status(404).json({ success: false, message: 'Ticket not found' });
      return;
    }
    res.json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message });
  }
});
