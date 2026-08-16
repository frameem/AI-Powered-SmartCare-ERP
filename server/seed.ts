import bcrypt from 'bcryptjs';
import { connectDB } from './config/database.js';
import { User } from './models/User.js';
import { Role } from './models/Role.js';
import { Patient } from './models/Patient.js';
import { Employee } from './models/Employee.js';
import { Doctor } from './models/Doctor.js';
import { Bed } from './models/Bed.js';
import { LabTest } from './models/Laboratory.js';
import { Medicine } from './models/Pharmacy.js';
import { InventoryItem } from './models/Inventory.js';
import { ItAsset } from './models/ItAsset.js';
import { ItTicket } from './models/ItTicket.js';
import { Procurement } from './models/Procurement.js';
import { Attendance } from './models/Attendance.js';
import { Payroll } from './models/Payroll.js';
import { Notification } from './models/Notification.js';

export const ALL_PERMISSIONS = [
  'users.view', 'users.create', 'users.edit', 'users.delete', 'users.manage',
  'roles.view', 'roles.create', 'roles.edit', 'roles.delete',
  'patients.view', 'patients.create', 'patients.edit', 'patients.delete',
  'doctors.view', 'doctors.create', 'doctors.edit', 'doctors.delete',
  'appointments.view', 'appointments.create', 'appointments.edit', 'appointments.cancel',
  'opd.view', 'opd.create', 'opd.edit',
  'ipd.view', 'ipd.admit', 'ipd.discharge', 'ipd.edit',
  'employees.view', 'employees.create', 'employees.edit', 'employees.delete',
  'attendance.view', 'attendance.mark', 'attendance.manage',
  'leaves.view', 'leaves.apply', 'leaves.approve',
  'payroll.view', 'payroll.generate', 'payroll.approve', 'payroll.export',
  'laboratory.view', 'laboratory.order', 'laboratory.process', 'laboratory.report',
  'pharmacy.view', 'pharmacy.sell', 'pharmacy.stock',
  'inventory.view', 'inventory.manage',
  'procurement.view', 'procurement.create', 'procurement.approve',
  'it.view', 'it.manage', 'it.tickets',
  'billing.view', 'billing.create', 'billing.collect',
  'accounts.view', 'accounts.record', 'accounts.reports',
  'reports.view', 'reports.export',
  'ai.analytics', 'ai.medical-assist',
  'audit.view', 'settings.manage'
];

export async function seedDatabase() {
  console.log('Seeding initial MongoDB database records...');
  await connectDB();

  // 1. Roles
  const rolesCount = await Role.countDocuments();
  if (rolesCount === 0) {
    const defaultRoles = [
      {
        name: 'Super Admin',
        description: 'Complete system access, user management, and administrative control',
        permissions: ALL_PERMISSIONS,
        isSystem: true,
      },
      {
        name: 'HR Admin',
        description: 'Employee lifecycle, attendance monitoring, leave approvals, and payroll administration',
        permissions: [
          'employees.view', 'employees.create', 'employees.edit', 'employees.delete',
          'attendance.view', 'attendance.mark', 'attendance.manage',
          'leaves.view', 'leaves.approve',
          'payroll.view', 'payroll.generate', 'payroll.approve', 'payroll.export',
          'reports.view',
        ],
        isSystem: true,
      },
      {
        name: 'IT Admin',
        description: 'IT Asset management, hardware/software inventory, network, and technical support tickets',
        permissions: [
          'it.view', 'it.manage', 'it.tickets',
          'users.view',
          'reports.view',
        ],
        isSystem: true,
      },
      {
        name: 'Doctor',
        description: 'Clinical consultations, OPD queue, IPD rounds, prescriptions, and lab reviews',
        permissions: [
          'patients.view', 'patients.edit',
          'doctors.view',
          'appointments.view', 'appointments.edit',
          'opd.view', 'opd.create', 'opd.edit',
          'ipd.view', 'ipd.edit',
          'laboratory.view', 'laboratory.order',
          'ai.medical-assist',
        ],
        isSystem: true,
      },
      {
        name: 'Nurse',
        description: 'IPD bed nursing, patient care, vitals charting, and inpatient records',
        permissions: [
          'patients.view',
          'ipd.view', 'ipd.edit',
          'opd.view',
          'laboratory.view',
        ],
        isSystem: true,
      },
      {
        name: 'Pharmacist',
        description: 'Medicine sales POS, dispensing, and drug inventory management',
        permissions: [
          'patients.view',
          'pharmacy.view', 'pharmacy.sell', 'pharmacy.stock',
          'billing.create',
        ],
        isSystem: true,
      },
      {
        name: 'Lab Technician',
        description: 'Diagnostic specimen collection, sample processing, and lab test reports',
        permissions: [
          'patients.view',
          'laboratory.view', 'laboratory.order', 'laboratory.process', 'laboratory.report',
          'ai.medical-assist',
        ],
        isSystem: true,
      },
      {
        name: 'Accountant',
        description: 'Invoicing, cashier payment collection, hospital expenses and revenue accounting',
        permissions: [
          'billing.view', 'billing.create', 'billing.collect',
          'accounts.view', 'accounts.record', 'accounts.reports',
          'payroll.view',
          'reports.view', 'reports.export',
        ],
        isSystem: true,
      },
      {
        name: 'Receptionist',
        description: 'Patient registration, appointment booking, and general front desk triage',
        permissions: [
          'patients.view', 'patients.create', 'patients.edit',
          'doctors.view',
          'appointments.view', 'appointments.create', 'appointments.edit', 'appointments.cancel',
          'billing.view', 'billing.create',
        ],
        isSystem: true,
      },
      {
        name: 'Employee',
        description: 'Universal employee self-service: My Profile, My Attendance, My Leaves, My Payslips, My ID Card',
        permissions: [
          'attendance.mark',
          'leaves.apply',
        ],
        isSystem: true,
      },
    ];

    await Role.insertMany(defaultRoles as any);
    console.log(`Seeded ${defaultRoles.length} default Roles.`);
  }

  // 2. Default Mandatory ERP Accounts (Password: 1234 for all default accounts, bcrypt hashed)
  const defaultAccounts = [
    {
      name: 'Super Administrator',
      email: 'sadmin@smartcare.hospital',
      username: 'Sadmin',
      password: '1234',
      role: 'Super Admin',
      department: 'Executive Administration',
      designation: 'Chief System Administrator',
      employeeId: 'EMP-001',
      branch: 'Main Medical Campus',
      accessLevel: 'all' as const,
      isDefaultPassword: true,
      mustChangePassword: true,
      permissions: ALL_PERMISSIONS,
      modulePermissions: {
        dashboard: { view: true, manage: true, export: true },
        hrms: { view: true, create: true, edit: true, delete: true, approve: true, reject: true, manage: true, export: true, configure: true },
        it: { view: true, create: true, edit: true, delete: true, manage: true, export: true, configure: true },
        hospital: { view: true, create: true, edit: true, delete: true, approve: true, manage: true, export: true, configure: true },
        patients: { view: true, create: true, edit: true, delete: true, export: true },
        doctors: { view: true, create: true, edit: true, delete: true },
        appointments: { view: true, create: true, edit: true, delete: true, approve: true },
        opd: { view: true, create: true, edit: true, delete: true },
        ipd: { view: true, create: true, edit: true, delete: true, manage: true },
        emergency: { view: true, create: true, edit: true, manage: true },
        nursing: { view: true, create: true, edit: true },
        laboratory: { view: true, create: true, edit: true, delete: true, approve: true, print: true },
        radiology: { view: true, create: true, edit: true, print: true },
        pharmacy: { view: true, create: true, edit: true, delete: true, manage: true },
        inventory: { view: true, create: true, edit: true, delete: true, manage: true },
        procurement: { view: true, create: true, edit: true, approve: true, reject: true },
        billing: { view: true, create: true, edit: true, delete: true, print: true },
        accounts: { view: true, create: true, edit: true, manage: true, export: true },
        insurance: { view: true, create: true, edit: true, approve: true },
        surgery: { view: true, create: true, edit: true, manage: true },
        bloodbank: { view: true, create: true, edit: true, manage: true },
        ambulance: { view: true, create: true, edit: true, manage: true },
        reports: { view: true, export: true, download: true, print: true },
        ai: { view: true, manage: true, configure: true },
        notifications: { view: true, create: true, manage: true },
        settings: { view: true, edit: true, manage: true, configure: true },
        accessControl: { view: true, create: true, edit: true, delete: true, manage: true, configure: true },
      },
    },
    {
      name: 'Hospital Administrator',
      email: 'admin@smartcare.hospital',
      username: 'Admin',
      password: '1234',
      role: 'Admin',
      department: 'Hospital Administration',
      designation: 'General Hospital Administrator',
      employeeId: 'EMP-002',
      branch: 'Main Medical Campus',
      accessLevel: 'all' as const,
      isDefaultPassword: true,
      mustChangePassword: true,
      permissions: [
        'users.view', 'users.create', 'users.edit',
        'patients.view', 'patients.create', 'patients.edit',
        'doctors.view', 'doctors.create', 'doctors.edit',
        'appointments.view', 'appointments.create', 'appointments.edit',
        'opd.view', 'opd.create', 'opd.edit',
        'ipd.view', 'ipd.admit', 'ipd.discharge', 'ipd.edit',
        'employees.view', 'employees.create', 'employees.edit',
        'attendance.view', 'attendance.mark', 'attendance.manage',
        'leaves.view', 'leaves.approve',
        'payroll.view', 'payroll.generate',
        'laboratory.view', 'laboratory.order', 'laboratory.process', 'laboratory.report',
        'pharmacy.view', 'pharmacy.sell', 'pharmacy.stock',
        'inventory.view', 'inventory.manage',
        'procurement.view', 'procurement.create', 'procurement.approve',
        'it.view', 'it.tickets',
        'billing.view', 'billing.create', 'billing.collect',
        'accounts.view', 'accounts.record', 'accounts.reports',
        'reports.view', 'reports.export',
        'ai.analytics', 'ai.medical-assist',
      ],
      modulePermissions: {
        dashboard: { view: true, export: true },
        hrms: { view: true, create: true, edit: true, approve: true, export: true },
        it: { view: true, create: true, edit: true },
        hospital: { view: true, create: true, edit: true, approve: true, export: true },
        patients: { view: true, create: true, edit: true, export: true },
        doctors: { view: true, create: true, edit: true },
        appointments: { view: true, create: true, edit: true, approve: true },
        opd: { view: true, create: true, edit: true },
        ipd: { view: true, create: true, edit: true },
        laboratory: { view: true, create: true, edit: true, print: true },
        pharmacy: { view: true, create: true, edit: true },
        inventory: { view: true, create: true, edit: true },
        procurement: { view: true, create: true, approve: true },
        billing: { view: true, create: true, edit: true, print: true },
        accounts: { view: true, create: true, edit: true, export: true },
        reports: { view: true, export: true, download: true, print: true },
        ai: { view: true },
        notifications: { view: true, create: true },
      },
    },
    {
      name: 'Dr. Sarah Smith, MD',
      email: 'doctor@smartcare.hospital',
      username: 'Doctor',
      password: '1234',
      role: 'Doctor',
      department: 'Cardiology & Internal Medicine',
      designation: 'Senior Consultant Physician',
      employeeId: 'DOC-101',
      branch: 'Main Medical Campus',
      accessLevel: 'all' as const,
      isDefaultPassword: true,
      mustChangePassword: true,
      permissions: [
        'patients.view', 'patients.edit',
        'doctors.view',
        'appointments.view', 'appointments.edit',
        'opd.view', 'opd.create', 'opd.edit',
        'ipd.view', 'ipd.edit',
        'laboratory.view', 'laboratory.order',
        'ai.medical-assist',
        'attendance.mark', 'leaves.apply',
      ],
      modulePermissions: {
        dashboard: { view: true },
        patients: { view: true, edit: true, export: true },
        doctors: { view: true },
        appointments: { view: true, edit: true },
        opd: { view: true, create: true, edit: true, print: true },
        ipd: { view: true, edit: true, print: true },
        laboratory: { view: true, create: true, print: true },
        pharmacy: { view: true },
        reports: { view: true, export: true },
        ai: { view: true },
      },
    },
    {
      name: 'Robert Davis',
      email: 'hradmin@smartcare.hospital',
      username: 'HRAdmin',
      password: '1234',
      role: 'HR Admin',
      department: 'Human Resources',
      designation: 'HR & People Operations Director',
      employeeId: 'HR-201',
      branch: 'Main Medical Campus',
      accessLevel: 'all' as const,
      isDefaultPassword: true,
      mustChangePassword: true,
      permissions: [
        'employees.view', 'employees.create', 'employees.edit', 'employees.delete',
        'attendance.view', 'attendance.mark', 'attendance.manage',
        'leaves.view', 'leaves.approve',
        'payroll.view', 'payroll.generate', 'payroll.approve', 'payroll.export',
        'reports.view', 'reports.export',
      ],
      modulePermissions: {
        dashboard: { view: true },
        hrms: { view: true, create: true, edit: true, delete: false, approve: true, export: true },
        reports: { view: true, export: true, download: true, print: true },
      },
    },
    {
      name: 'Alex Vance',
      email: 'itadmin@smartcare.hospital',
      username: 'ITAdmin',
      password: '1234',
      role: 'IT Admin',
      department: 'Information Technology',
      designation: 'Lead IT Systems & Network Administrator',
      employeeId: 'IT-301',
      branch: 'Main Medical Campus',
      accessLevel: 'all' as const,
      isDefaultPassword: true,
      mustChangePassword: true,
      permissions: [
        'it.view', 'it.manage', 'it.tickets',
        'users.view',
        'reports.view',
      ],
      modulePermissions: {
        dashboard: { view: true },
        it: { view: true, create: true, edit: true, delete: true, manage: true, configure: true },
        reports: { view: true, export: true },
      },
    },
    {
      name: 'David Walker',
      email: 'employee@smartcare.hospital',
      username: 'Employee',
      password: '1234',
      role: 'Employee',
      department: 'General Operations',
      designation: 'Healthcare Staff Associate',
      employeeId: 'EMP-501',
      branch: 'Main Medical Campus',
      accessLevel: 'own' as const,
      isDefaultPassword: true,
      mustChangePassword: true,
      permissions: [
        'attendance.mark',
        'leaves.apply',
      ],
      modulePermissions: {
        dashboard: { view: true },
        hrms: { view: true, create: false, edit: false },
      },
    },
  ];

  for (const u of defaultAccounts) {
    const existing = await User.findOne({ username: { $regex: new RegExp(`^${u.username}$`, 'i') } });
    const hash = await bcrypt.hash(u.password, 10);
    if (!existing) {
      await User.create({
        name: u.name,
        email: u.email,
        username: u.username,
        passwordHash: hash,
        role: u.role,
        department: u.department,
        designation: u.designation,
        employeeId: u.employeeId,
        branch: u.branch,
        accessLevel: u.accessLevel,
        permissions: u.permissions,
        modulePermissions: u.modulePermissions,
        isDefaultPassword: true,
        mustChangePassword: true,
        status: 'active',
      });
      console.log(`Seeded Default ERP Account: ${u.username} (${u.role}) - Password: 1234`);
    } else {
      // Ensure password hash for 1234 is fresh if never changed
      if (existing.isDefaultPassword) {
        existing.passwordHash = hash;
        existing.mustChangePassword = true;
        existing.modulePermissions = u.modulePermissions as any;
        existing.permissions = u.permissions;
        await existing.save();
      }
    }
  }

  // 3. Hospital Beds
  const bedsCount = await Bed.countDocuments();
  if (bedsCount === 0) {
    const defaultBeds = [
      { bedNumber: 'ICU-101', ward: 'ICU', bedType: 'electric-icu', dailyCharge: 5000, status: 'available' },
      { bedNumber: 'ICU-102', ward: 'ICU', bedType: 'electric-icu', dailyCharge: 5000, status: 'available' },
      { bedNumber: 'CCU-201', ward: 'CCU', bedType: 'electric-icu', dailyCharge: 4500, status: 'available' },
      { bedNumber: 'GEN-301', ward: 'General Ward', bedType: 'standard', dailyCharge: 1200, status: 'available' },
      { bedNumber: 'GEN-302', ward: 'General Ward', bedType: 'standard', dailyCharge: 1200, status: 'available' },
      { bedNumber: 'GEN-303', ward: 'General Ward', bedType: 'standard', dailyCharge: 1200, status: 'available' },
      { bedNumber: 'VIP-401', ward: 'Private VIP', bedType: 'deluxe', dailyCharge: 8000, status: 'available' },
      { bedNumber: 'VIP-402', ward: 'Private VIP', bedType: 'deluxe', dailyCharge: 8000, status: 'available' },
      { bedNumber: 'PED-501', ward: 'Pediatric', bedType: 'standard', dailyCharge: 1500, status: 'available' },
      { bedNumber: 'MAT-601', ward: 'Maternity', bedType: 'standard', dailyCharge: 2000, status: 'available' },
    ];
    await Bed.insertMany(defaultBeds as any);
  }

  // 4. Lab Tests Catalog
  const labTestsCount = await LabTest.countDocuments();
  if (labTestsCount === 0) {
    const defaultTests = [
      { testCode: 'CBC', name: 'Complete Blood Count (CBC with ESR)', category: 'Hematology', price: 600, normalRange: 'WBC: 4.5-11.0, Hb: 13.5-17.5 g/dL', unit: 'cells/mcL', sampleType: 'Whole Blood' },
      { testCode: 'LIPID', name: 'Comprehensive Lipid Profile', category: 'Biochemistry', price: 1200, normalRange: 'Total Chol < 200, LDL < 100, HDL > 40', unit: 'mg/dL', sampleType: 'Serum' },
      { testCode: 'LFT', name: 'Liver Function Test (LFT)', category: 'Biochemistry', price: 1000, normalRange: 'ALT: 7-56, AST: 10-40, Bilirubin: 0.1-1.2', unit: 'U/L', sampleType: 'Serum' },
      { testCode: 'KFT', name: 'Kidney Function Test (Creatinine & Urea)', category: 'Biochemistry', price: 900, normalRange: 'Creatinine: 0.7-1.3, BUN: 7-20', unit: 'mg/dL', sampleType: 'Serum' },
      { testCode: 'HBA1C', name: 'Glycated Hemoglobin (HbA1c)', category: 'Biochemistry', price: 800, normalRange: '< 5.7% (Normal), 5.7-6.4% (Pre-diabetic)', unit: '%', sampleType: 'Whole Blood' },
      { testCode: 'XRAY-CHEST', name: 'Chest X-Ray Digital (PA View)', category: 'Radiology/X-Ray', price: 850, normalRange: 'Clear lung fields, normal cardiothoracic ratio', unit: 'Image', sampleType: 'Radiography' },
      { testCode: 'URINE-RE', name: 'Urine Routine Examination', category: 'Microbiology', price: 350, normalRange: 'Pus cells: 0-4, RBC: Nil, Protein: Nil', unit: '/HPF', sampleType: 'Urine' },
      { testCode: 'TROP-I', name: 'Troponin-I Quantitative (Cardiac Marker)', category: 'Serology', price: 1500, normalRange: '< 0.04 ng/mL', unit: 'ng/mL', sampleType: 'Plasma' },
    ];
    await LabTest.insertMany(defaultTests as any);
  }

  // 5. Pharmacy Medicines
  const medicinesCount = await Medicine.countDocuments();
  if (medicinesCount === 0) {
    const defaultMedicines = [
      { medicineId: 'MED-001', name: 'Augmentin 625mg', genericName: 'Amoxicillin + Clavulanic Acid', category: 'Antibiotic', manufacturer: 'GSK Pharmaceuticals', batchNumber: 'AUG-2026-X', expiryDate: '2027-12-31', unitPrice: 35, costPrice: 28, stockQuantity: 450, minStockLevel: 50, rackLocation: 'Rack A-01' },
      { medicineId: 'MED-002', name: 'Napa Extra 500/65mg', genericName: 'Paracetamol + Caffeine', category: 'Analgesic', manufacturer: 'Beximco Pharma', batchNumber: 'NAP-9921', expiryDate: '2028-06-30', unitPrice: 3.5, costPrice: 2.5, stockQuantity: 1200, minStockLevel: 200, rackLocation: 'Rack A-02' },
      { medicineId: 'MED-003', name: 'Seclo 20mg Capsule', genericName: 'Omeprazole', category: 'Gastrointestinal', manufacturer: 'Square Pharma', batchNumber: 'SEC-4410', expiryDate: '2027-09-15', unitPrice: 7, costPrice: 5.2, stockQuantity: 800, minStockLevel: 100, rackLocation: 'Rack B-01' },
      { medicineId: 'MED-004', name: 'Lipiget 20mg', genericName: 'Atorvastatin Calcium', category: 'Antihypertensive', manufacturer: 'Getz Pharma', batchNumber: 'LIP-8823', expiryDate: '2027-11-20', unitPrice: 18, costPrice: 14, stockQuantity: 320, minStockLevel: 40, rackLocation: 'Rack B-03' },
      { medicineId: 'MED-005', name: 'Diamicron MR 60mg', genericName: 'Gliclazide', category: 'Antidiabetic', manufacturer: 'Servier', batchNumber: 'DIA-1029', expiryDate: '2027-08-30', unitPrice: 22, costPrice: 17.5, stockQuantity: 280, minStockLevel: 30, rackLocation: 'Rack C-01' },
      { medicineId: 'MED-006', name: 'Normal Saline 0.9% 500ml', genericName: 'Sodium Chloride IV', category: 'IV Fluids', manufacturer: 'Orion Infusion', batchNumber: 'NS-7740', expiryDate: '2028-01-31', unitPrice: 95, costPrice: 70, stockQuantity: 150, minStockLevel: 30, rackLocation: 'Storage Bay 3' },
    ];
    await Medicine.insertMany(defaultMedicines as any);
  }

  // 6. Hospital Inventory Supplies
  const inventoryCount = await InventoryItem.countDocuments();
  if (inventoryCount === 0) {
    const defaultSupplies = [
      { itemId: 'INV-101', name: 'Sterile Surgical Gloves (Size 7.5)', category: 'Surgical Consumable', quantity: 600, unit: 'pairs', minQuantity: 100, unitCost: 45, supplier: 'MedTech Supplies Ltd', location: 'OT Store B' },
      { itemId: 'INV-102', name: 'Disposable Syringes 5ml with Needle', category: 'Surgical Consumable', quantity: 2000, unit: 'pcs', minQuantity: 300, unitCost: 12, supplier: 'HealthCare Direct', location: 'Central Store A' },
      { itemId: 'INV-103', name: 'N95 Medical Grade Respirator Masks', category: 'PPE & Hygiene', quantity: 450, unit: 'boxes', minQuantity: 50, unitCost: 250, supplier: 'SafeGuard PPE', location: 'Central Store B' },
      { itemId: 'INV-104', name: 'Digital Pulse Oximeter Finger Sensor', category: 'Medical Equipment', quantity: 35, unit: 'units', minQuantity: 10, unitCost: 1800, supplier: 'BioMed Devices Corp', location: 'Equipment Room 2' },
      { itemId: 'INV-105', name: 'Hospital Bed Linen Set (Anti-bacterial)', category: 'Linens', quantity: 180, unit: 'sets', minQuantity: 30, unitCost: 850, supplier: 'CleanTextile Ltd', location: 'Linen Wardrobe 1' },
    ];
    await InventoryItem.insertMany(defaultSupplies as any);
  }

  // 7. IT Assets
  const itAssetsCount = await ItAsset.countDocuments();
  if (itAssetsCount === 0) {
    const defaultItAssets = [
      {
        assetId: 'ITA-0101',
        name: 'Dell Precision 3660 Workstation',
        category: 'desktop',
        brand: 'Dell',
        model: 'Precision 3660 Core i9 64GB',
        serialNumber: 'SN-DELL-882910',
        purchaseDate: '2025-01-10',
        warrantyExpiry: '2028-01-10',
        cost: 2400,
        assignedToEmployeeId: 'EMP-2026-001',
        assignedToName: 'Dr. Sarah Smith, MD',
        department: 'Cardiology',
        location: 'OPD Room 304',
        ipAddress: '192.168.10.45',
        status: 'active',
      },
      {
        assetId: 'ITA-0102',
        name: 'HP Elite Dragonfly G4 Medical Laptop',
        category: 'laptop',
        brand: 'HP',
        model: 'Elite Dragonfly G4 Touch 32GB',
        serialNumber: 'SN-HP-993821',
        purchaseDate: '2025-03-15',
        warrantyExpiry: '2028-03-15',
        cost: 1950,
        assignedToEmployeeId: 'EMP-2026-002',
        assignedToName: 'Robert Davis',
        department: 'Human Resources',
        location: 'HR Admin Wing 2B',
        ipAddress: '192.168.20.12',
        status: 'active',
      },
      {
        assetId: 'ITA-0103',
        name: 'Barco Coronis Uniti 12MP Diagnostic Monitor',
        category: 'medical-monitor',
        brand: 'Barco',
        model: 'MDMC-12133 Color Display',
        serialNumber: 'SN-BARCO-449102',
        purchaseDate: '2024-11-20',
        warrantyExpiry: '2029-11-20',
        cost: 8500,
        assignedToEmployeeId: 'EMP-2026-007',
        assignedToName: 'Elena Rostova',
        department: 'Pathology & Laboratory',
        location: 'Radiology Reporting Room 1',
        status: 'active',
      },
      {
        assetId: 'ITA-0104',
        name: 'Cisco Catalyst 9300 48-Port PoE Switch',
        category: 'switch',
        brand: 'Cisco',
        model: 'C9300-48P',
        serialNumber: 'SN-CISCO-110293',
        purchaseDate: '2024-06-01',
        warrantyExpiry: '2029-06-01',
        cost: 5200,
        department: 'Information Technology',
        location: 'Server Room Data Center Rack 1',
        ipAddress: '192.168.1.2',
        status: 'active',
      },
    ];
    await ItAsset.insertMany(defaultItAssets as any);
    console.log(`Seeded ${defaultItAssets.length} IT Assets.`);
  }

  // 8. IT Support Tickets
  const itTicketsCount = await ItTicket.countDocuments();
  if (itTicketsCount === 0) {
    const defaultTickets = [
      {
        ticketNumber: 'TKT-2026-0001',
        title: 'DICOM Viewer Workstation Calibration Issue',
        description: 'Color calibration profile is resetting upon reboot in Radiology Room 2.',
        category: 'his-erp',
        priority: 'high',
        status: 'in-progress',
        requesterId: 'dr.smith',
        requesterName: 'Dr. Sarah Smith, MD',
        requesterDepartment: 'Cardiology',
        assignedTechnician: 'Alex Vance',
        assetId: 'ITA-0101',
      },
      {
        ticketNumber: 'TKT-2026-0002',
        title: 'Thermal Label Printer Jam in OPD Reception',
        description: 'Wristband printer is showing paper jam error and not dispensing barcode tokens.',
        category: 'printer',
        priority: 'urgent',
        status: 'open',
        requesterId: 'reception.anna',
        requesterName: 'Anna Taylor',
        requesterDepartment: 'Front Desk & Triage',
        assignedTechnician: 'Alex Vance',
      },
      {
        ticketNumber: 'TKT-2026-0003',
        title: 'HRMS Biometric Attendance Sync Lag',
        description: 'Biometric time clock gateway experienced a 10 min sync delay on morning shift.',
        category: 'network',
        priority: 'medium',
        status: 'resolved',
        requesterId: 'hr.manager',
        requesterName: 'Robert Davis',
        requesterDepartment: 'Human Resources',
        assignedTechnician: 'Alex Vance',
        resolutionNotes: 'Updated local gateway MQTT broker and restarted TCP listener service.',
        resolvedAt: new Date(),
      },
    ];
    await ItTicket.insertMany(defaultTickets as any);
    console.log(`Seeded ${defaultTickets.length} IT Support Tickets.`);
  }

  // 9. Procurement Requisitions
  const procCount = await Procurement.countDocuments();
  if (procCount === 0) {
    const defaultProc = [
      {
        requestNumber: 'PR-2026-0001',
        department: 'ICU & Critical Care',
        requesterName: 'Dr. Sarah Smith, MD',
        items: [
          { itemName: 'Disposable Infusion Sets (Precision Flow)', category: 'Medical Supplies', quantity: 500, unit: 'sets', estimatedCost: 15 },
          { itemName: 'ECG Thermal Recording Paper 210mm', category: 'Stationery/Diagnostics', quantity: 60, unit: 'rolls', estimatedCost: 25 },
        ],
        totalEstimatedCost: 9000,
        urgency: 'urgent',
        justification: 'Replenish intensive care daily consumables buffer ahead of peak season.',
        status: 'approved',
        approvedBy: 'Super Administrator',
        approverComments: 'Approved by Medical Superintendent',
        poNumber: 'PO-2026-0012',
        supplierName: 'Global BioMed Supplies Corp',
      },
    ];
    await Procurement.insertMany(defaultProc as any);
  }

  // 10. Sample Doctors
  const doctorsCount = await Doctor.countDocuments();
  if (doctorsCount === 0) {
    const defaultDoctors = [
      {
        doctorId: 'DOC-2026-001',
        name: 'Dr. Sarah Smith, MD',
        department: 'Cardiology',
        specialization: 'Interventional Cardiologist',
        qualification: 'MBBS, FCPS (Cardiology), FACC (USA)',
        experienceYears: 14,
        consultationFee: 1200,
        roomNumber: 'Room 304 - OPD Block',
        phone: '+1 (555) 301-4455',
        email: 'dr.smith@smartcare.hospital',
        schedule: [
          { day: 'Monday', startTime: '09:00', endTime: '13:00', maxPatients: 20 },
          { day: 'Wednesday', startTime: '09:00', endTime: '13:00', maxPatients: 20 },
          { day: 'Saturday', startTime: '10:00', endTime: '14:00', maxPatients: 15 },
        ],
        availabilityStatus: 'available',
      },
      {
        doctorId: 'DOC-2026-002',
        name: 'Dr. Michael Chang, MD',
        department: 'Neurology',
        specialization: 'Consultant Neurologist',
        qualification: 'MBBS, MD (Neuro), MRCP (UK)',
        experienceYears: 16,
        consultationFee: 1500,
        roomNumber: 'Room 208 - Neuro Wing',
        phone: '+1 (555) 402-9988',
        email: 'dr.chang@smartcare.hospital',
        schedule: [
          { day: 'Tuesday', startTime: '10:00', endTime: '14:00', maxPatients: 18 },
          { day: 'Thursday', startTime: '10:00', endTime: '14:00', maxPatients: 18 },
        ],
        availabilityStatus: 'available',
      },
    ];
    await Doctor.insertMany(defaultDoctors as any);
  }

  // 11. Sample Patients
  const patientsCount = await Patient.countDocuments();
  if (patientsCount === 0) {
    const defaultPatients = [
      {
        patientId: 'PAT-2026-000001',
        name: 'Alexander Wright',
        dateOfBirth: '1984-06-14',
        gender: 'male',
        bloodGroup: 'O+',
        phone: '+1 (555) 234-5678',
        email: 'alex.wright@example.com',
        address: '742 Evergreen Terrace, Springfield',
        emergencyContact: {
          name: 'Eleanor Wright',
          relationship: 'Spouse',
          phone: '+1 (555) 234-5679',
        },
        allergies: ['Penicillin', 'Peanuts'],
        medicalHistory: ['Hypertension Stage 1', 'Mild Hyperlipidemia'],
        insurance: {
          provider: 'Blue Cross Shield Health',
          policyNumber: 'BCS-9938472',
          coverageAmount: 50000,
          validUntil: '2027-12-31',
        },
        status: 'active',
      },
      {
        patientId: 'PAT-2026-000002',
        name: 'Sophia Martinez',
        dateOfBirth: '1992-11-23',
        gender: 'female',
        bloodGroup: 'B+',
        phone: '+1 (555) 876-5432',
        email: 'sophia.m@example.com',
        address: '124 Blossom Hill Road, Suite 4B',
        emergencyContact: {
          name: 'Carlos Martinez',
          relationship: 'Brother',
          phone: '+1 (555) 876-5430',
        },
        allergies: ['Sulfonamides'],
        medicalHistory: ['Type 2 Diabetes Mellitus'],
        insurance: {
          provider: 'Aetna Global Medical',
          policyNumber: 'AET-1102948',
          coverageAmount: 75000,
          validUntil: '2028-05-30',
        },
        status: 'active',
      },
    ];
    await Patient.insertMany(defaultPatients as any);
  }

  // 12. Sample Employees (HRM)
  const employeeCount = await Employee.countDocuments();
  if (employeeCount === 0) {
    const defaultEmployees = [
      {
        employeeId: 'EMP-2026-001',
        name: 'Dr. Sarah Smith, MD',
        phone: '+1 (555) 301-4455',
        email: 'dr.smith@smartcare.hospital',
        NID: '98402948102',
        dateOfBirth: '1982-04-12',
        address: '45 Lake View Residency, Metro City',
        department: 'Cardiology',
        designation: 'Senior Consultant Cardiologist',
        joiningDate: '2020-01-15',
        employmentType: 'full-time',
        basicSalary: 180000,
        bankAccount: {
          bankName: 'City International Bank',
          accountNumber: '99201948201',
          branchName: 'Downtown Medical Plaza',
          routingNumber: '021000021',
        },
        emergencyContact: {
          name: 'David Smith',
          relation: 'Spouse',
          phone: '+1 (555) 301-4400',
        },
        status: 'active',
        leaveBalance: { casual: 10, sick: 14, annual: 18 },
        documents: [],
      },
      {
        employeeId: 'EMP-2026-002',
        name: 'Robert Davis',
        phone: '+1 (555) 602-1188',
        email: 'hr@smartcare.hospital',
        NID: '77291048291',
        dateOfBirth: '1987-08-20',
        address: '12 Gardenia Heights',
        department: 'Human Resources',
        designation: 'HR & Operations Director',
        joiningDate: '2021-03-01',
        employmentType: 'full-time',
        basicSalary: 95000,
        bankAccount: {
          bankName: 'Standard Trust Bank',
          accountNumber: '44102948192',
          branchName: 'Central Boulevard',
          routingNumber: '021000045',
        },
        emergencyContact: {
          name: 'Mary Davis',
          relation: 'Sister',
          phone: '+1 (555) 602-1100',
        },
        status: 'active',
        leaveBalance: { casual: 12, sick: 14, annual: 18 },
        documents: [],
      },
      {
        employeeId: 'EMP-2026-003',
        name: 'Nurse Sarah Jenkins, RN',
        phone: '+1 (555) 912-4433',
        email: 'nurse.sarah@smartcare.hospital',
        NID: '55192049102',
        dateOfBirth: '1993-10-14',
        address: '88 Sunrise Road, Apt 2B',
        department: 'Nursing & Inpatient',
        designation: 'Head Inpatient Nurse',
        joiningDate: '2022-06-10',
        employmentType: 'full-time',
        basicSalary: 65000,
        bankAccount: {
          bankName: 'City International Bank',
          accountNumber: '33102948102',
          branchName: 'Downtown Plaza',
        },
        emergencyContact: {
          name: 'Thomas Jenkins',
          relation: 'Father',
          phone: '+1 (555) 912-4400',
        },
        status: 'active',
        leaveBalance: { casual: 11, sick: 12, annual: 18 },
        documents: [],
      },
      {
        employeeId: 'EMP-2026-004',
        name: 'Alex Vance',
        phone: '+1 (555) 881-2299',
        email: 'it.admin@smartcare.hospital',
        NID: '44102948199',
        dateOfBirth: '1990-05-18',
        address: '24 Cyber Way, Tech District',
        department: 'Information Technology',
        designation: 'Senior Systems & Network Admin',
        joiningDate: '2021-09-01',
        employmentType: 'full-time',
        basicSalary: 88000,
        bankAccount: {
          bankName: 'Silicon Valley Trust',
          accountNumber: '11029481029',
          branchName: 'Tech Park',
        },
        emergencyContact: {
          name: 'Eli Vance',
          relation: 'Father',
          phone: '+1 (555) 881-2200',
        },
        status: 'active',
        leaveBalance: { casual: 12, sick: 14, annual: 20 },
        documents: [],
      },
      {
        employeeId: 'EMP-2026-005',
        name: 'David Walker',
        phone: '+1 (555) 772-3344',
        email: 'emp.david@smartcare.hospital',
        NID: '33029184029',
        dateOfBirth: '1995-02-14',
        address: '109 Pine Crest Road',
        department: 'Operations & Facilities',
        designation: 'Facilities Officer',
        joiningDate: '2023-01-10',
        employmentType: 'full-time',
        basicSalary: 48000,
        bankAccount: {
          bankName: 'City International Bank',
          accountNumber: '77291048102',
          branchName: 'Downtown Plaza',
        },
        emergencyContact: {
          name: 'Lisa Walker',
          relation: 'Spouse',
          phone: '+1 (555) 772-3300',
        },
        status: 'active',
        leaveBalance: { casual: 10, sick: 12, annual: 15 },
        documents: [],
      },
    ];
    await Employee.insertMany(defaultEmployees as any);
    console.log(`Seeded ${defaultEmployees.length} HRM employees.`);
  }

  // 13. Sample Today Attendance
  const todayStr = new Date().toISOString().split('T')[0];
  const attCount = await Attendance.countDocuments({ date: todayStr });
  if (attCount === 0) {
    const defaultAttendance = [
      {
        employeeId: 'EMP-2026-001',
        date: todayStr,
        checkIn: '08:45',
        status: 'present',
        lateMinutes: 0,
        workingHours: 4.5,
        overtimeHours: 0,
        notes: 'Morning OPD consultation shift',
      },
      {
        employeeId: 'EMP-2026-002',
        date: todayStr,
        checkIn: '08:55',
        status: 'present',
        lateMinutes: 0,
        workingHours: 4.3,
        overtimeHours: 0,
        notes: 'HR Recruitment and payroll audits',
      },
      {
        employeeId: 'EMP-2026-004',
        date: todayStr,
        checkIn: '08:30',
        status: 'present',
        lateMinutes: 0,
        workingHours: 4.7,
        overtimeHours: 0,
        notes: 'Network maintenance and ticket resolution',
      },
      {
        employeeId: 'EMP-2026-005',
        date: todayStr,
        checkIn: '09:12',
        status: 'late',
        lateMinutes: 12,
        workingHours: 4.0,
        overtimeHours: 0,
        notes: 'Facilities inspection',
      },
    ];
    await Attendance.insertMany(defaultAttendance as any);
  }

  // 14. Sample Payroll for Current Month
  const currentMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"
  const payCount = await Payroll.countDocuments({ month: currentMonth });
  if (payCount === 0) {
    const currentYear = new Date().getFullYear();
    const defaultPayroll = [
      {
        payrollId: `PAY-${currentMonth}-001`,
        employeeId: 'EMP-2026-001',
        employeeName: 'Dr. Sarah Smith, MD',
        department: 'Cardiology',
        designation: 'Senior Consultant Cardiologist',
        month: currentMonth,
        year: currentYear,
        basicSalary: 180000,
        allowances: { houseRent: 40000, medical: 15000, transport: 10000, food: 5000, other: 0 },
        overtime: { hours: 10, ratePerHour: 1000, amount: 10000 },
        bonus: 20000,
        grossSalary: 280000,
        deductions: { tax: 28000, providentFund: 18000, loanDeduction: 0, advanceDeduction: 0, lateDeduction: 0, absenceDeduction: 0, other: 0 },
        totalDeductions: 46000,
        netSalary: 234000,
        paymentStatus: 'approved',
        paymentMethod: 'Bank Transfer (City International)',
        generatedBy: 'Robert Davis (HR Admin)',
      },
      {
        payrollId: `PAY-${currentMonth}-002`,
        employeeId: 'EMP-2026-002',
        employeeName: 'Robert Davis',
        department: 'Human Resources',
        designation: 'HR & Operations Director',
        month: currentMonth,
        year: currentYear,
        basicSalary: 95000,
        allowances: { houseRent: 25000, medical: 8000, transport: 7000, food: 3000, other: 0 },
        overtime: { hours: 0, ratePerHour: 0, amount: 0 },
        bonus: 10000,
        grossSalary: 148000,
        deductions: { tax: 14000, providentFund: 9500, loanDeduction: 0, advanceDeduction: 0, lateDeduction: 0, absenceDeduction: 0, other: 0 },
        totalDeductions: 23500,
        netSalary: 124500,
        paymentStatus: 'approved',
        paymentMethod: 'Bank Transfer (Standard Trust)',
        generatedBy: 'Robert Davis (HR Admin)',
      },
      {
        payrollId: `PAY-${currentMonth}-004`,
        employeeId: 'EMP-2026-004',
        employeeName: 'Alex Vance',
        department: 'Information Technology',
        designation: 'Senior Systems & Network Admin',
        month: currentMonth,
        year: currentYear,
        basicSalary: 88000,
        allowances: { houseRent: 22000, medical: 7000, transport: 6000, food: 3000, other: 0 },
        overtime: { hours: 5, ratePerHour: 500, amount: 2500 },
        bonus: 8000,
        grossSalary: 136500,
        deductions: { tax: 12000, providentFund: 8800, loanDeduction: 0, advanceDeduction: 0, lateDeduction: 0, absenceDeduction: 0, other: 0 },
        totalDeductions: 20800,
        netSalary: 115700,
        paymentStatus: 'approved',
        paymentMethod: 'Bank Transfer',
        generatedBy: 'Robert Davis (HR Admin)',
      },
      {
        payrollId: `PAY-${currentMonth}-005`,
        employeeId: 'EMP-2026-005',
        employeeName: 'David Walker',
        department: 'Operations & Facilities',
        designation: 'Facilities Officer',
        month: currentMonth,
        year: currentYear,
        basicSalary: 48000,
        allowances: { houseRent: 12000, medical: 4000, transport: 4000, food: 2000, other: 0 },
        overtime: { hours: 8, ratePerHour: 300, amount: 2400 },
        bonus: 4000,
        grossSalary: 72400,
        deductions: { tax: 4500, providentFund: 4800, loanDeduction: 0, advanceDeduction: 0, lateDeduction: 200, absenceDeduction: 0, other: 0 },
        totalDeductions: 9500,
        netSalary: 62900,
        paymentStatus: 'approved',
        paymentMethod: 'Bank Transfer',
        generatedBy: 'Robert Davis (HR Admin)',
      },
    ];
    await Payroll.insertMany(defaultPayroll as any);
  }

  // 15. Notifications
  const notifCount = await Notification.countDocuments();
  if (notifCount === 0) {
    await Notification.create({
      title: 'Smart Care ERP System Initialized',
      message: 'Full-stack Hospital ERP connected to real MongoDB with active modules, centralized authentication, and AI integration.',
      type: 'success',
      isRead: false,
    });
  }

  console.log('Database seeding completed successfully.');
}
