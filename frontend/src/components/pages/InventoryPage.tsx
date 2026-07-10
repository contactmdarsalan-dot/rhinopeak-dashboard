'use client';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { 
  Download, Edit3, Eye, History, Plus, Search, Tags, Trash2, Truck, 
  Package, AlertTriangle, DollarSign, ArrowUpDown, ChevronLeft, ChevronRight,
  Camera, Sparkles, CheckCircle2, RotateCcw, Upload, ImageIcon,
  Monitor, MousePointer2, Armchair, Printer, Laptop, X, Droplets, UtensilsCrossed, Coffee,
} from 'lucide-react';
import { Button, Field, Modal, Panel, PanelHeader, controlStyle } from '@/components/ui/Primitives';
import { Button as UIButton } from '@/components/ui/button';
import { getEntityDetail, identifyProductImageInBackend, type EntityDetail } from '@/lib/api';
import { type InventoryProduct, type MovementReason } from '@/lib/domain';
import { uiFormat, uiText } from '@/lib/i18n';
import { getStockStatus, useAppStore } from '@/lib/store';
import { sp, br, fs, grids, th, detailLink } from '@/lib/layout';
import { downloadCsv, formatCurrency, validateEmail } from '@/lib/utils';
import { useConfirmDialog } from '@/lib/useConfirmDialog';

const reasons: MovementReason[] = ['Stock In', 'Damage', 'Theft', 'Return', 'Correction'];
const unitOptions = [
  { value: 'pcs', label: 'Pieces', short: 'pcs', example: 'soap, cup, charger' },
  { value: 'ltr', label: 'Liters', short: 'L', example: 'milk, oil, petrol' },
  { value: 'kg', label: 'Kilograms', short: 'kg', example: 'rice, sugar, flour' },
  { value: 'gm', label: 'Grams', short: 'g', example: 'tea, spices' },
  { value: 'packet', label: 'Packets', short: 'pkt', example: 'noodles, biscuits' },
  { value: 'bottle', label: 'Bottles', short: 'btl', example: 'water, juice' },
  { value: 'box', label: 'Boxes', short: 'box', example: 'cartons, cases' },
  { value: 'dozen', label: 'Dozen', short: 'dz', example: 'eggs, bakery packs' },
];
const detailLinkStyle = { ...detailLink };

function unitMeta(unit?: string) {
  return unitOptions.find((item) => item.value === unit) ?? unitOptions[0];
}

function formatQuantity(value: number, unit?: string, language?: Parameters<typeof uiText>[0]) {
  const rounded = Number.isInteger(value) ? value.toString() : value.toFixed(2).replace(/\.?0+$/, '');
  return `${rounded} ${uiText(language, unitMeta(unit).short)}`;
}

// Preset products matching the stock image exactly
const presets = [
  {
    name: 'Dell UltraSharp 27" Monitor',
    sku: 'DESK-MON-27',
    category: 'Electronics',
    unit: 'pcs',
    stock: 45,
    reorderLevel: 20,
    price: 349.99,
    costPrice: 280,
    supplier: 'Everest Wholesale',
    productImage: 'mock:monitor',
    maxStock: 100,
  },
  {
    name: 'Logitech MX Master 3',
    sku: 'KB-MOU-003',
    category: 'Peripherals',
    unit: 'pcs',
    stock: 88,
    reorderLevel: 30,
    price: 99.50,
    costPrice: 70,
    supplier: 'Everest Wholesale',
    productImage: 'mock:mouse',
    maxStock: 120,
  },
  {
    name: 'ErgoHuman Office Chair',
    sku: 'CHAIR-ERG-01',
    category: 'Furniture',
    unit: 'pcs',
    stock: 12,
    reorderLevel: 15,
    price: 649.00,
    costPrice: 480,
    supplier: 'Himal Supplier',
    productImage: 'mock:chair',
    maxStock: 50,
  },
  {
    name: 'HP LaserJet Pro M404',
    sku: 'PRNT-HP-404',
    category: 'Office Supplies',
    unit: 'pcs',
    stock: 6,
    reorderLevel: 10,
    price: 279.00,
    costPrice: 200,
    supplier: 'Everest Wholesale',
    productImage: 'mock:printer',
    maxStock: 30,
  },
  {
    name: 'Macbook Pro 16"',
    sku: 'LAPTOP-MBP-16',
    category: 'Electronics',
    unit: 'pcs',
    stock: 19,
    reorderLevel: 5,
    price: 2499.00,
    costPrice: 1900,
    supplier: 'Everest Wholesale',
    productImage: 'mock:laptop',
    maxStock: 25,
  },
];

// Product Image / Inline Vector SVG renderer component
function ProductThumbnail({ productImage, name }: { productImage?: string; name: string }) {
  const cleanName = name.toLowerCase();
  
  if (productImage && (productImage.startsWith('http') || productImage.startsWith('/') || productImage.startsWith('data:'))) {
    return (
      <Image 
        src={productImage} 
        alt={name} 
        width={40}
        height={40}
        unoptimized
        style={{ borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)' }} 
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
    );
  }

  // Handle mock inline vector SVGs
  const isMonitor = productImage === 'mock:monitor' || cleanName.includes('monitor') || cleanName.includes('dell');
  const isMouse = productImage === 'mock:mouse' || cleanName.includes('mouse') || cleanName.includes('logitech') || cleanName.includes('mx master');
  const isChair = productImage === 'mock:chair' || cleanName.includes('chair') || cleanName.includes('ergohuman');
  const isPrinter = productImage === 'mock:printer' || cleanName.includes('printer') || cleanName.includes('laserjet');
  const isLaptop = productImage === 'mock:laptop' || cleanName.includes('laptop') || cleanName.includes('macbook');
  
  if (isMonitor) {
    return (
      <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--accent) 10%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      </div>
    );
  }
  
  if (isMouse) {
    return (
      <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--success) 10%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--success) 20%, transparent)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--success)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="2" width="14" height="20" rx="7" />
          <path d="M12 2v10" />
          <path d="M5 10h14" />
        </svg>
      </div>
    );
  }
  
  if (isChair) {
    return (
      <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--bg-card-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--border)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--text-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 4H6v8h12V4z" />
          <path d="M4 14h16" />
          <path d="M6 14v4" />
          <path d="M18 14v4" />
          <path d="M12 18v3" />
          <path d="M8 21h8" />
        </svg>
      </div>
    );
  }
  
  if (isPrinter) {
    return (
      <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--danger) 10%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--danger) 20%, transparent)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="6 9 6 2 18 2 18 9" />
          <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
          <rect x="6" y="14" width="12" height="8" />
        </svg>
      </div>
    );
  }
  
  if (isLaptop) {
    return (
      <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--accent) 10%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)' }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="2" y="3" width="20" height="12" rx="2" ry="2" />
          <line x1="2" y1="20" x2="22" y2="20" />
          <line x1="5" y1="15" x2="19" y2="15" />
          <line x1="12" y1="15" x2="12" y2="20" />
        </svg>
      </div>
    );
  }

  // Handle other demo data matches
  if (cleanName.includes('milk')) {
    return <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--accent) 10%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)' }}><Droplets size={20} style={{ color: 'var(--accent)' }} /></div>;
  }
  if (cleanName.includes('rice')) {
    return <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--warning) 10%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--warning) 20%, transparent)' }}><Package size={20} style={{ color: 'var(--warning)' }} /></div>;
  }
  if (cleanName.includes('noodle')) {
    return <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--danger) 8%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--danger) 18%, transparent)' }}><UtensilsCrossed size={20} style={{ color: 'var(--danger)' }} /></div>;
  }
  if (cleanName.includes('tea')) {
    return <div style={{ width: 40, height: 40, borderRadius: 8, background: 'color-mix(in srgb, var(--warning) 12%, transparent)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '1px solid color-mix(in srgb, var(--warning) 25%, transparent)' }}><Coffee size={20} style={{ color: 'var(--warning)' }} /></div>;
  }

  const firstLetter = name.charAt(0).toUpperCase() || '?';
  return (
    <div style={{ width: 40, height: 40, borderRadius: 8, background: 'var(--bg-card-hover)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontWeight: 600, fontSize: 14 }}>
      {firstLetter}
    </div>
  );
}

export function InventoryPage() {
  const {
    inventory,
    suppliers,
    parties,
    inventoryCategories,
    inventoryMovements,
    purchases,
    plan,
    addInventoryProduct,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addInventoryCategory,
    renameInventoryCategory,
    deleteInventoryCategory,
    recordStockMovement,
    hasPermission,
    settings,
    setActivePage,
    updateInventoryProduct,
    deleteInventoryProduct,
  } = useAppStore();

  const { confirm, dialog: confirmDialog } = useConfirmDialog();

  const tx = (value: string) => uiText(settings.language, value);
  
  // Search & Filter State
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  
  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Selected details panel State
  const [selected, setSelected] = useState<InventoryProduct | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<EntityDetail | null>(null);
  const [detailFailedId, setDetailFailedId] = useState<string | null>(null);
  
  // Modals visibility States
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [showMovementModal, setShowMovementModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [showReorderModal, setShowReorderModal] = useState(false);
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const csvInputRef = useRef<HTMLInputElement>(null);
  
  // Quick Add (Camera Scanner) States
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showQrScanner, setShowQrScanner] = useState(false);
  const [quickCameraStream, setQuickCameraStream] = useState<MediaStream | null>(null);
  const [quickCapturedImage, setQuickCapturedImage] = useState<string | null>(null);
  const [qaProductName, setQaProductName] = useState('');
  const [qaDescription, setQaDescription] = useState('');
  const [qaBuyingPrice, setQaBuyingPrice] = useState(0);
  const [qaSellingPrice, setQaSellingPrice] = useState(0);
  const [qaQuantity, setQaQuantity] = useState(1);
  const [qaCategory, setQaCategory] = useState('General');
  const [qaError, setQaError] = useState('');
  const [qaAiLoading, setQaAiLoading] = useState(false);
  
  // Product Form States
  const [productName, setProductName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('General');
  const [unit, setUnit] = useState('pcs');
  const [stock, setStock] = useState(0);
  const [reorderLevel, setReorderLevel] = useState(10);
  const [price, setPrice] = useState(0);
  const [costPrice, setCostPrice] = useState(0);
  const [supplier, setSupplier] = useState('');
  const [productImage, setProductImage] = useState('');
  const [maxStock, setMaxStock] = useState(100);
  const [generateBill, setGenerateBill] = useState(true);
  const [billSupplier, setBillSupplier] = useState('');
  const [productStep, setProductStep] = useState(0);

  // Supplier & Category Form States
  const [newCategory, setNewCategory] = useState('');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(null);
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [supplierEmail, setSupplierEmail] = useState('');
  const [supplierAddress, setSupplierAddress] = useState('');
  const [supplierPan, setSupplierPan] = useState('');
  const [supplierContactPerson, setSupplierContactPerson] = useState('');
  const [supplierPayableBalance, setSupplierPayableBalance] = useState(0);
  const [supplierNotes, setSupplierNotes] = useState('');
  const [supplierError, setSupplierError] = useState('');

  // Stock Movement Form States
  const [movementProductId, setMovementProductId] = useState(inventory[0]?.id ?? '');
  const [movementDelta, setMovementDelta] = useState(1);
  const [movementReason, setMovementReason] = useState<MovementReason>('Stock In');
  const [movementNote, setMovementNote] = useState('');
  const [movementSupplier, setMovementSupplier] = useState('');
  const [movementCostPerUnit, setMovementCostPerUnit] = useState(0);

  // Categories list extraction
  const categories = useMemo(() => {
    const names = [...inventoryCategories, ...inventory.map((product) => product.category)]
      .map((name) => name.trim())
      .filter(Boolean);
    return Array.from(new Map(names.map((name) => [name.toLowerCase(), name])).values())
      .sort((a, b) => a.localeCompare(b));
  }, [inventory, inventoryCategories]);

  // Filtered & Sorted inventory list
  const processedProducts = useMemo(() => {
    const query = search.toLowerCase();
    const result = inventory.filter((product) => {
      const matchesSearch = (
        product.name.toLowerCase().includes(query) ||
        (product.sku ?? '').toLowerCase().includes(query) ||
        (product.category ?? '').toLowerCase().includes(query) ||
        (product.supplier ?? '').toLowerCase().includes(query)
      );
      
      const matchesCategory = categoryFilter === 'All' || product.category === categoryFilter;
      
      const status = getStockStatus(product.stock, product.reorderLevel);
      const matchesStatus = statusFilter === 'All' || status === statusFilter;
      
      return matchesSearch && matchesCategory && matchesStatus;
    });

    result.sort((a, b) => {
      const nameA = a.name.toLowerCase();
      const nameB = b.name.toLowerCase();
      if (sortOrder === 'asc') return nameA.localeCompare(nameB);
      return nameB.localeCompare(nameA);
    });

    return result;
  }, [inventory, search, categoryFilter, statusFilter, sortOrder]);

  // Paginated inventory list
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return processedProducts.slice(start, start + itemsPerPage);
  }, [processedProducts, currentPage]);

  const totalPages = Math.ceil(processedProducts.length / itemsPerPage) || 1;

  // Inventory value aggregations
  const valuation = inventory.reduce((sum, product) => sum + product.stock * product.costPrice, 0);
  
  const canManageInventory = hasPermission('inventory.manage');
  const selectedUnit = unitMeta(unit);
  const quantityStep = ['pcs', 'packet', 'bottle', 'box', 'dozen'].includes(unit) ? 1 : 0.01;
  const movementProduct = inventory.find((product) => product.id === movementProductId);
  const movementUnit = unitMeta(movementProduct?.unit);
  const movementStep = ['pcs', 'packet', 'bottle', 'box', 'dozen'].includes(movementProduct?.unit ?? 'pcs') ? 1 : 0.01;

  const productMovements = useMemo(() => (
    selected ? inventoryMovements.filter((movement) => movement.productId === selected.id).slice(0, 8) : []
  ), [inventoryMovements, selected]);

  // Stock batches: purchases + stock-in movements aggregated by supplier
  const stockBatchesBySupplier = useMemo(() => {
    if (!selected) return [];
    const relevant = purchases.filter((p) =>
      p.items.some((item) => item.productId === selected.id)
    );
    // Include stock-in movements that have a supplier specified
    const stockInMovements = inventoryMovements.filter(
      (m) => m.productId === selected.id && m.reason === 'Stock In' && m.supplier
    );
    const supplierMap = new Map<string, { totalQty: number; totalCost: number; totalAmount: number; count: number; latestDate: string }>();
    for (const purchase of relevant) {
      const lineItem = purchase.items.find((item) => item.productId === selected.id);
      if (!lineItem) continue;
      const qty = lineItem.quantity;
      const cost = lineItem.unitCost;
      const existing = supplierMap.get(purchase.supplierName);
      if (existing) {
        existing.totalQty += qty;
        existing.totalCost += qty * cost;
        existing.totalAmount += qty * cost;
        existing.count += 1;
        if (purchase.date > existing.latestDate) existing.latestDate = purchase.date;
      } else {
        supplierMap.set(purchase.supplierName, {
          totalQty: qty,
          totalCost: qty * cost,
          totalAmount: qty * cost,
          count: 1,
          latestDate: purchase.date,
        });
      }
    }
    // Merge stock-in movements into the supplier map
    for (const mov of stockInMovements) {
      const existing = supplierMap.get(mov.supplier!);
      const cost = mov.costPerUnit ?? 0;
      if (existing) {
        existing.totalQty += mov.delta;
        existing.totalCost += mov.delta * cost;
        existing.totalAmount += mov.delta * cost;
        existing.count += 1;
      } else {
        supplierMap.set(mov.supplier!, {
          totalQty: mov.delta,
          totalCost: mov.delta * cost,
          totalAmount: mov.delta * cost,
          count: 1,
          latestDate: mov.createdAt.slice(0, 10),
        });
      }
    }
    const totalPurchasedQty = Array.from(supplierMap.values()).reduce((sum, s) => sum + s.totalQty, 0);
    return Array.from(supplierMap.entries())
      .map(([supplier, data]) => ({
        supplier,
        ...data,
        avgUnitCost: data.totalCost / data.totalQty,
        percentage: totalPurchasedQty > 0 ? (data.totalQty / totalPurchasedQty) * 100 : 0,
      }))
      .sort((a, b) => b.totalQty - a.totalQty);
  }, [purchases, selected]);

  // Purchase history for the selected product, grouped by supplier
  const productPurchaseGroups = useMemo(() => {
    if (!selected) return [];
    const relevant = purchases
      .filter((p) => p.items.some((item) => item.productId === selected.id))
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20);
    const grouped = new Map<string, typeof relevant>();
    for (const purchase of relevant) {
      const group = grouped.get(purchase.supplierName) ?? [];
      group.push(purchase);
      grouped.set(purchase.supplierName, group);
    }
    return Array.from(grouped.entries());
  }, [purchases, selected]);
  
  const detailLoading = Boolean(selected && selectedDetail?.record?.id !== selected.id && detailFailedId !== selected.id);

  // ─── Quick Add Camera Scanner Functions ──────────────────────────────
  const startQuickScanner = async () => {
    if (typeof navigator !== 'undefined' && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
        });
        setQuickCameraStream(stream);
        setQuickCapturedImage(null);
        setQaError('');
        setShowQrScanner(true);
      } catch (err) {
        console.warn('Camera access denied:', err);
        setQaError('Camera access denied. Please allow camera permissions or use the regular Add Product form.');
        setShowQrScanner(false);
      }
    }
  };

  const captureQuickPhoto = () => {
    const video = document.querySelector<HTMLVideoElement>('video.qa-scanner-video');
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const captured = canvas.toDataURL('image/jpeg', 0.92);
    // Stop camera stream immediately to free resources
    if (quickCameraStream) {
      quickCameraStream.getTracks().forEach((track) => track.stop());
      setQuickCameraStream(null);
    }
    setQuickCapturedImage(captured);
    setShowQrScanner(false);
    setQaAiLoading(true);

    // Call AI to identify the product
    identifyProductImageInBackend(captured)
      .then((response) => {
        const result = response.result;
        if (result.name) {
          setQaProductName(result.name);
          setQaDescription(result.description || '');
          if (result.category && result.category !== 'General') {
            setQaCategory(result.category);
          }
        }
        setQaAiLoading(false);
      })
      .catch((err) => {
        console.warn('AI product identification failed:', err);
        setQaAiLoading(false);
      });
  };

  const retakeQuickPhoto = async () => {
    setQuickCapturedImage(null);
    setQaError('');
    // Re-start scanner
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }
    }).catch(() => null);
    if (stream) {
      setQuickCameraStream(stream);
      setShowQrScanner(true);
    } else {
      setQaError('Camera access denied.');
    }
  };

  const stopQuickScanner = () => {
    if (quickCameraStream) {
      quickCameraStream.getTracks().forEach((track) => track.stop());
      setQuickCameraStream(null);
    }
    setShowQrScanner(false);
    setQuickCapturedImage(null);
    setShowQuickAdd(false);
    setQaProductName('');
    setQaDescription('');
    setQaBuyingPrice(0);
    setQaSellingPrice(0);
    setQaQuantity(1);
    setQaCategory('General');
    setQaError('');
  };

  const submitQuickAdd = async () => {
    if (!qaProductName.trim()) {
      setQaError('Please enter a product name.');
      return;
    }
    if (qaSellingPrice <= 0) {
      setQaError('Please enter a selling price greater than zero.');
      return;
    }
    if (qaQuantity <= 0) {
      setQaError('Please enter a quantity greater than zero.');
      return;
    }
    if (!await confirm({ title: 'Create?', message: 'Do you want to create this?', confirmLabel: 'Create' })) return;
    const payload = {
      name: qaProductName.trim(),
      sku: '',
      category: qaCategory || 'General',
      unit: 'pcs',
      stock: qaQuantity,
      reorderLevel: 5,
      price: qaSellingPrice,
      costPrice: qaBuyingPrice,
      supplier: '',
      productImage: quickCapturedImage || '',
      maxStock: Math.max(qaQuantity * 2, 100),
    };
    const ok = addInventoryProduct(payload);
    if (ok) {
      stopQuickScanner();
    }
  };

  // Fetch record detail on row click
  useEffect(() => {
    let cancelled = false;
    if (!selected) return;
    getEntityDetail('inventory', selected.id)
      .then((detail) => {
        if (!cancelled) setSelectedDetail(detail);
      })
      .catch(() => {
        if (!cancelled) setDetailFailedId(selected.id);
      });
    return () => {
      cancelled = true;
    };
  }, [selected]);

  const selectProduct = (product: InventoryProduct) => {
    const next = selected?.id === product.id ? null : product;
    setSelectedDetail(null);
    setDetailFailedId(null);
    setSelected(next);
  };

  const exportRows = processedProducts.map((product) => ({
    id: product.id,
    name: product.name,
    sku: product.sku,
    category: product.category,
    unit: product.unit ?? 'pcs',
    stock: product.stock,
    reorderLevel: product.reorderLevel,
    price: product.price,
    costPerUnit: product.costPrice,
    supplier: product.supplier,
    status: product.status,
    productImage: product.productImage || '',
    maxStock: product.maxStock || 100,
  }));

  const exportHeaders: Record<string, string> = {
    id: 'ID',
    name: 'Name',
    sku: 'SKU',
    category: 'Category',
    unit: 'Unit',
    stock: 'Stock',
    reorderLevel: 'Reorder Level',
    price: 'Price',
    costPerUnit: 'Cost/Unit',
    supplier: 'Supplier',
    status: 'Status',
    productImage: 'Product Image',
    maxStock: 'Max Stock',
  };

  const handleCsvImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (!text) return;
      const lines = text.split('\n').filter(Boolean);
      if (lines.length < 2) return;
      const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
      for (let i = 1; i < lines.length; i++) {
        const vals = lines[i].split(',').map((v) => v.trim());
        const row: Record<string, string> = {};
        headers.forEach((h, idx) => { row[h] = vals[idx] ?? ''; });
        addInventoryProduct({
          name: row.name || row['product name'] || `Imported ${i}`,
          sku: row.sku || '',
          category: row.category || 'General',
          unit: row.unit || 'pcs',
          stock: Number(row.stock) || 0,
          reorderLevel: Number(row.reorderlevel) || Number(row['reorder level']) || 10,
          price: Number(row.price) || 0,
          costPrice: Number(row.costperunit) || Number(row['cost/unit'] || row['cost per unit']) || 0,
          supplier: row.supplier || '',
          maxStock: Number(row.maxstock) || Number(row['max stock']) || 100,
        });
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleBatchDelete = async () => {
    if (selectedRows.size === 0) return;
    if (!await confirm({ title: tx('Delete selected?'), message: `${tx('This will delete')} ${selectedRows.size} ${tx('products')}.`, confirmLabel: tx('Delete all'), danger: true })) return;
    for (const id of selectedRows) {
      deleteInventoryProduct(id);
    }
    setSelectedRows(new Set());
  };

  const handleBatchEdit = () => {
    if (selectedRows.size === 0) return;
    const firstId = Array.from(selectedRows)[0];
    const product = inventory.find((p) => p.id === firstId);
    if (product) openProductModal(product);
  };

  const lowStockProducts = useMemo(() =>
    inventory.filter((p) => {
      const status = getStockStatus(p.stock, p.reorderLevel);
      return status === 'Low Stock' || status === 'Out of Stock';
    }),
    [inventory],
  );

  const resetProductForm = () => {
    setEditingProductId(null);
    setProductName('');
    setSku('');
    setCategory('General');
    setUnit('pcs');
    setStock(0);
    setReorderLevel(10);
    setPrice(0);
    setCostPrice(0);
    setSupplier('');
    setProductImage('');
    setMaxStock(100);
    setGenerateBill(true);
    setBillSupplier('');
    setProductStep(0);
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) setProductImage(dataUrl);
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  };

  const mockPresets = [
    { id: 'mock:monitor', label: 'Monitor', icon: Monitor },
    { id: 'mock:mouse', label: 'Mouse', icon: MousePointer2 },
    { id: 'mock:chair', label: 'Chair', icon: Armchair },
    { id: 'mock:printer', label: 'Printer', icon: Printer },
    { id: 'mock:laptop', label: 'Laptop', icon: Laptop },
  ];

  const openProductModal = (product?: InventoryProduct) => {
    if (product) {
      setEditingProductId(product.id);
      setProductName(product.name);
      setSku(product.sku);
      setCategory(product.category || 'General');
      setUnit(product.unit || 'pcs');
      setStock(product.stock);
      setReorderLevel(product.reorderLevel);
      setPrice(product.price);
      setCostPrice(product.costPrice);
      setSupplier(product.supplier);
      setProductImage(product.productImage || '');
      setMaxStock(product.maxStock || 100);
      setGenerateBill(true);
      setBillSupplier(product.supplier || '');
    } else {
      resetProductForm();
    }
    setShowProductModal(true);
  };

  const submitProduct = async (event: FormEvent) => {
    event.preventDefault();
    const payload = {
      name: productName,
      sku,
      category: category || 'General',
      unit,
      stock,
      reorderLevel,
      price,
      costPrice,
      supplier,
      productImage,
      maxStock,
      generateBill,
      billSupplier,
    };
    if (editingProductId) {
      if (!await confirm({ title: 'Update?', message: 'Do you want to save changes?', confirmLabel: 'Update' })) return;
      const { generateBill: _, billSupplier: __, ...productPatch } = payload;
      updateInventoryProduct(editingProductId, productPatch, generateBill, billSupplier || undefined);
      setShowProductModal(false);
      resetProductForm();
      return;
    }
    if (!await confirm({ title: 'Create?', message: 'Do you want to create this?', confirmLabel: 'Create' })) return;
    const ok = addInventoryProduct(payload);
    if (ok) {
      setShowProductModal(false);
      resetProductForm();
    }
  };

  const applyPreset = (preset: typeof presets[number]) => {
    setProductName(preset.name);
    setSku(preset.sku);
    setCategory(preset.category);
    setUnit(preset.unit);
    setStock(preset.stock);
    setReorderLevel(preset.reorderLevel);
    setPrice(preset.price);
    setCostPrice(preset.costPrice);
    setSupplier(preset.supplier);
    setProductImage(preset.productImage);
    setMaxStock(preset.maxStock);
  };

  const submitCategory = async (event: FormEvent) => {
    event.preventDefault();
    if (!await confirm({ title: 'Create?', message: 'Do you want to create this?', confirmLabel: 'Create' })) return;
    const ok = addInventoryCategory(newCategory);
    if (ok) setNewCategory('');
  };

  const saveCategoryName = (oldName: string) => {
    const ok = renameInventoryCategory(oldName, editingCategoryName);
    if (ok) {
      setEditingCategory(null);
      setEditingCategoryName('');
      if (category.toLowerCase() === oldName.toLowerCase()) setCategory(editingCategoryName.trim());
    }
  };

  const resetSupplierForm = () => {
    setEditingSupplierId(null);
    setSupplierName('');
    setSupplierPhone('');
    setSupplierEmail('');
    setSupplierAddress('');
    setSupplierPan('');
    setSupplierContactPerson('');
    setSupplierPayableBalance(0);
    setSupplierNotes('');
  };

  const editSupplier = (supplierId: string) => {
    const item = suppliers.find((supplierItem) => supplierItem.id === supplierId);
    if (!item) return;
    setEditingSupplierId(item.id);
    setSupplierName(item.name);
    setSupplierPhone(item.phone);
    setSupplierEmail(item.email);
    setSupplierAddress(item.address);
    setSupplierPan(item.pan);
    setSupplierContactPerson(item.contactPerson);
    setSupplierPayableBalance(item.payableBalance);
    setSupplierNotes(item.notes);
  };

  const submitSupplier = async (event: FormEvent) => {
    event.preventDefault();
    const emailError = supplierEmail ? validateEmail(supplierEmail) : null;
    if (emailError) { setSupplierError(emailError); return; }
    setSupplierError('');
    const payload = {
      name: supplierName,
      phone: supplierPhone,
      email: supplierEmail,
      address: supplierAddress,
      pan: supplierPan,
      contactPerson: supplierContactPerson,
      payableBalance: supplierPayableBalance,
      notes: supplierNotes,
    };
    if (editingSupplierId) {
      if (!await confirm({ title: 'Update?', message: 'Do you want to save changes?', confirmLabel: 'Update' })) return;
      updateSupplier(editingSupplierId, payload);
      resetSupplierForm();
      return;
    }
    if (!await confirm({ title: 'Create?', message: 'Do you want to create this?', confirmLabel: 'Create' })) return;
    const ok = addSupplier(payload);
    if (ok) resetSupplierForm();
  };

  const submitMovement = async (event: FormEvent) => {
    event.preventDefault();
    if (!await confirm({ title: 'Record Movement?', message: 'Do you want to record this stock movement?', confirmLabel: 'Record' })) return;
    const signedDelta = ['Damage', 'Theft'].includes(movementReason)
      ? -Math.abs(movementDelta)
      : movementDelta;
    const ok = recordStockMovement({
      productId: movementProductId,
      delta: signedDelta,
      reason: movementReason,
      note: movementNote,
      supplier: movementReason === 'Stock In' ? (movementSupplier || undefined) : undefined,
      costPerUnit: movementReason === 'Stock In' ? (movementCostPerUnit || undefined) : undefined,
    });
    if (ok) {
      setShowMovementModal(false);
      setMovementDelta(1);
      setMovementNote('');
      setMovementSupplier('');
      setMovementCostPerUnit(0);
    }
  };

  // Pagination bounds calculation
  const totalItems = processedProducts.length;
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* 3 Stat Cards Redesigned exactly as reference image */}
      <div style={{ display: 'grid', gridTemplateColumns: grids.kpis, gap: sp.xl }}>
        {/* Total Products */}
        <div style={{ 
          background: 'var(--bg-card)', 
          border: '1px solid var(--border)', 
          borderRadius: br['3xl'], 
          padding: `${sp['2xl']}px ${sp['3xl']}px`, 
          display: 'flex', 
          alignItems: 'center', 
          gap: sp.xl, 
          boxShadow: 'var(--shadow-soft)' 
        }}>
          <div style={{ 
            width: 48, 
            height: 48, 
            borderRadius: br.xl, 
            background: 'var(--accent-glow)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: 'var(--accent)' 
          }}>
            <Package size={24} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xs }}>
            <span style={{ color: 'var(--text-muted)', fontSize: fs.lg, fontWeight: 500 }}>{tx('Total Products')}</span>
            <span style={{ color: 'var(--text-primary)', fontSize: fs['5xl'], fontWeight: 700 }}>{inventory.length.toLocaleString()}</span>
          </div>
        </div>

        {/* Low Stock Items — clickable to open reorder alerts */}
        <div
          onClick={() => setShowReorderModal(true)}
          style={{ 
            cursor: 'pointer',
            background: 'var(--bg-card)', 
            border: '1px solid var(--border)', 
            borderRadius: br['3xl'], 
            padding: `${sp['2xl']}px ${sp['3xl']}px`, 
            display: 'flex', 
            alignItems: 'center', 
            gap: sp.xl, 
            boxShadow: 'var(--shadow-soft)',
            transition: 'box-shadow 0.15s ease',
          }}
          onMouseEnter={(e) => { e.currentTarget.style.boxShadow = 'var(--shadow-lg)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.boxShadow = 'var(--shadow-soft)'; }}
        >
          <div style={{ 
            width: 48, 
            height: 48, 
            borderRadius: br.xl, 
            background: 'color-mix(in srgb, var(--danger) 12%, transparent)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: 'var(--danger)' 
          }}>
            <AlertTriangle size={24} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xs }}>
            <span style={{ color: 'var(--text-muted)', fontSize: fs.lg, fontWeight: 500 }}>{tx('Low Stock Items')}</span>
            <span style={{ color: 'var(--danger)', fontSize: fs['5xl'], fontWeight: 700 }}>
              {lowStockProducts.length}
            </span>
          </div>
        </div>

        {/* Total Value */}
        <div style={{ 
          background: 'var(--bg-card)', 
          border: '1px solid var(--border)', 
          borderRadius: br['3xl'], 
          padding: `${sp['2xl']}px ${sp['3xl']}px`, 
          display: 'flex', 
          alignItems: 'center', 
          gap: sp.xl, 
          boxShadow: 'var(--shadow-soft)' 
        }}>
          <div style={{ 
            width: 48, 
            height: 48, 
            borderRadius: br.xl, 
            background: 'color-mix(in srgb, var(--success) 12%, transparent)', 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center', 
            color: 'var(--success)' 
          }}>
            <DollarSign size={24} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: sp.xs }}>
            <span style={{ color: 'var(--text-muted)', fontSize: fs.lg, fontWeight: 500 }}>{tx('Total Value')}</span>
            <span style={{ color: 'var(--text-primary)', fontSize: fs['5xl'], fontWeight: 700 }}>{formatCurrency(valuation)}</span>
          </div>
        </div>
      </div>

      {/* Filter Row exactly matching reference image design */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between', 
        gap: sp.lg, 
        flexWrap: 'wrap',
        background: 'var(--bg-card)',
        border: '1px solid var(--border)',
        borderRadius: br['3xl'],
        padding: sp.xl,
        boxShadow: 'var(--shadow-soft)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', flex: '1 1 auto' }}>
          {/* Category Filter */}
          <select 
            value={categoryFilter} 
            onChange={(e) => { setCategoryFilter(e.target.value); setCurrentPage(1); }} 
            style={{...controlStyle, minHeight: 38, padding: '6px 12px', cursor: 'pointer', color: 'var(--text-primary)', width: 140}}
          >
            <option value="All">{tx('Category')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>{tx(c)}</option>
            ))}
          </select>

          {/* Status Filter */}
          <select 
            value={statusFilter} 
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }} 
            style={{...controlStyle, minHeight: 38, padding: '6px 12px', cursor: 'pointer', color: 'var(--text-primary)', width: 140}}
          >
            <option value="All">{tx('Status')}</option>
            <option value="In Stock">{tx('In Stock')}</option>
            <option value="Low Stock">{tx('Low Stock')}</option>
            <option value="Out of Stock">{tx('Out of Stock')}</option>
          </select>

          {/* Search Input */}
          <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px', minWidth: '180px' }}>
            <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', display: 'flex', alignItems: 'center' }}>
              <Search size={15} />
            </span>
            <input 
              value={search} 
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} 
              placeholder={tx('Search inventory...')} 
              style={{...controlStyle, minHeight: 38, padding: '6px 12px 6px 36px', color: 'var(--text-primary)'}} 
            />
          </div>
          {(search || categoryFilter !== 'All' || statusFilter !== 'All') && (
            <button
              onClick={() => { setSearch(''); setCategoryFilter('All'); setStatusFilter('All'); }}
              style={{...controlStyle, minHeight: 36, padding: '8px 12px', cursor: 'pointer', color: 'var(--danger)', fontWeight: 600, fontSize: 13, border: '1px solid var(--border)', background: 'var(--bg-card)', borderRadius: 10, whiteSpace: 'nowrap'}}
            >
              {tx('Clear')}
            </button>
          )}
        </div>

        {/* Sort & Actions & Add Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {/* Sort toggle */}
          <UIButton variant="outline" size="icon-sm" onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')} title={tx('Toggle Sort Order')}><ArrowUpDown size={15} /></UIButton>

          <input ref={csvInputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleCsvImport} />
          <Button variant="secondary" onClick={() => csvInputRef.current?.click()} style={{ minHeight: '38px' }}>
            <Upload size={14} /> {tx('Import')}
          </Button>
          <Button variant="secondary" onClick={() => downloadCsv('rhinokhata-inventory.csv', exportRows, exportHeaders)} style={{ minHeight: '38px' }}>
            <Download size={14} /> {tx('Export')}
          </Button>

          <Button variant="secondary" disabled={!canManageInventory} onClick={() => setShowMovementModal(true)} style={{ minHeight: '38px' }}>
            <History size={14} /> {tx('Stock Movement')}
          </Button>

          <Button variant="secondary" disabled={!canManageInventory} onClick={() => setShowCategoryModal(true)} style={{ minHeight: '38px' }}>
            <Tags size={14} /> {tx('Categories')}
          </Button>

          <Button variant="secondary" disabled={!canManageInventory} onClick={() => setShowSupplierModal(true)} style={{ minHeight: '38px' }}>
            <Truck size={14} /> {tx('Suppliers')}
          </Button>

          {/* Quick Add Camera Button */}
          <UIButton variant="default" disabled={!canManageInventory} onClick={() => { setShowQuickAdd(true); void startQuickScanner(); }}><Camera size={15} /> {tx('Quick Add')}</UIButton>

          {/* Add Product Button (styled accent) */}
          <UIButton variant="default" disabled={!canManageInventory} onClick={() => openProductModal()}><Plus size={15} /> {tx('Add Product')}</UIButton>
        </div>
      </div>

      {/* Batch Actions Toolbar — appears when rows are selected */}
      {selectedRows.size > 0 && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: sp.md, flexWrap: 'wrap',
          padding: `${sp.lg}px ${sp.xl}px`,
          background: 'color-mix(in srgb, var(--accent) 6%, transparent)',
          border: '1px solid var(--border)',
          borderRadius: br['3xl'],
        }}>
          <span style={{ color: 'var(--text-secondary)', fontSize: fs.lg, fontWeight: 500 }}>
            {selectedRows.size} {tx('selected')}
          </span>
          <UIButton variant="outline" size="sm" disabled={!canManageInventory} onClick={handleBatchEdit}>
            <Edit3 size={14} /> {tx('Edit')}
          </UIButton>
          <UIButton variant="outline" size="sm" disabled={!canManageInventory} onClick={handleBatchDelete} style={{ color: 'var(--danger)' }}>
            <Trash2 size={14} /> {tx('Delete')}
          </UIButton>
          <UIButton variant="ghost" size="sm" onClick={() => setSelectedRows(new Set())}>
            <X size={14} /> {tx('Clear selection')}
          </UIButton>
        </div>
      )}

      {plan === 'free' && (
        <Panel>
          <div style={{ padding: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
            <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
              {tx('Free plan includes 20 products. Pro adds supplier management, movement history, valuation reports, and unlimited product catalog.')}
            </p>
            <Button onClick={() => setActivePage('billing')}>{tx('Upgrade')}</Button>
          </div>
        </Panel>
      )}

      {/* Grid Layout containing Main Table and details panel */}
      <div style={{ display: 'grid', gridTemplateColumns: selected ? 'minmax(0,1fr) 340px' : '1fr', gap: sp.xl }}>
        {/* Redesigned Product Table matching reference image structure */}
        <Panel style={{ borderRadius: br['3xl'], border: '1px solid var(--border)', boxShadow: 'var(--shadow-soft)' }}>
          <div style={{ overflowX: 'auto' }}>
            <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--bg-primary)' }}>
                  <th style={{ width: 40, padding: '12px 8px', textAlign: 'center' }}>
                    <input
                      type="checkbox"
                      checked={selectedRows.size === paginatedProducts.length && paginatedProducts.length > 0}
                      onChange={() => {
                        if (selectedRows.size === paginatedProducts.length) {
                          setSelectedRows(new Set());
                        } else {
                          setSelectedRows(new Set(paginatedProducts.map((p) => p.id)));
                        }
                      }}
                    />
                  </th>
                  <th style={{ ...th, padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>{tx('Product Name')}</th>
                  <th style={{ ...th, padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>{tx('SKU')}</th>
                  <th style={{ ...th, padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>{tx('Stock Level')}</th>
                  <th style={{ ...th, padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>{tx('Unit Price')}</th>
                  <th style={{ ...th, padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)' }}>{tx('Category')}</th>
                  <th style={{ ...th, padding: '12px 16px', fontWeight: 600, color: 'var(--text-secondary)', textAlign: 'right' }}></th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product, index) => {
                  const max = product.maxStock && product.maxStock > 0 ? product.maxStock : Math.max(product.stock, product.reorderLevel * 2, 100);
                  const percent = Math.min(100, Math.max(0, (product.stock / max) * 100));

                  // Stock Warnings/Status Badges matches color of stock image
                  let stockBadge = null;
                  let barColor = 'var(--success)'; // Green standard

                  if (product.stock <= 0) {
                    stockBadge = <span style={{ background: 'color-mix(in srgb, var(--danger) 12%, transparent)', color: 'var(--danger)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase' }}>OUT</span>;
                    barColor = 'var(--danger)';
                  } else if (product.stock <= product.reorderLevel * 0.5) {
                    stockBadge = <span style={{ background: 'color-mix(in srgb, var(--danger) 10%, transparent)', color: 'var(--danger)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase' }}>WARNING</span>;
                    barColor = 'var(--danger)'; // Red bar
                  } else if (product.stock <= product.reorderLevel) {
                    stockBadge = <span style={{ background: 'color-mix(in srgb, var(--warning) 12%, transparent)', color: 'var(--warning)', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 4, textTransform: 'uppercase' }}>LOW</span>;
                    barColor = 'var(--warning)'; // Orange bar
                  }

                  return (
                    <tr
                      key={product.id}
                      onClick={() => selectProduct(product)}
                      style={{
                        borderBottom: index < paginatedProducts.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                        cursor: 'pointer',
                        background: selected?.id === product.id ? 'color-mix(in srgb, var(--accent) 6%, transparent)' : 'transparent',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (selected?.id !== product.id) e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)';
                      }}
                      onMouseLeave={(e) => {
                        if (selected?.id !== product.id) e.currentTarget.style.backgroundColor = 'transparent';
                      }}
                    >
                      {/* Checkbox */}
                      <td style={{ width: 40, padding: '12px 8px', textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={selectedRows.has(product.id)}
                          onChange={(e) => { e.stopPropagation(); const next = new Set(selectedRows); if (next.has(product.id)) { next.delete(product.id); } else { next.add(product.id); } setSelectedRows(next); }}
                          onClick={(e) => e.stopPropagation()}
                        />
                      </td>
                      {/* Product Name Column with image thumbnail */}
                      <td data-label={tx('Product Name')} style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: sp.lg }}>
                          <ProductThumbnail productImage={product.productImage} name={product.name} />
                          <span style={{ color: 'var(--text-primary)', fontSize: fs.xl, fontWeight: 600 }}>{tx(product.name)}</span>
                        </div>
                      </td>

                      {/* SKU Column */}
                      <td data-label={tx('SKU')} style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: fs.lg, fontFamily: 'monospace' }}>
                        {product.sku}
                      </td>

                      {/* Stock Level Ratio + Bar Column */}
                      <td data-label={tx('Stock Level')} style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: sp.sm, maxWidth: 160 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: sp.md, justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: fs.lg }}>
                              {product.stock}/{max}
                            </span>
                            {stockBadge}
                          </div>
                          <div style={{ width: '100%', height: 6, background: 'var(--border)', borderRadius: 999, overflow: 'hidden' }}>
                            <div style={{ width: `${percent}%`, height: '100%', background: barColor, borderRadius: 999, transition: 'width 0.2s ease' }} />
                          </div>
                        </div>
                      </td>

                      {/* Price Column */}
                      <td data-label={tx('Unit Price')} style={{ padding: '12px 16px', color: 'var(--text-primary)', fontWeight: 600, fontSize: fs.lg }}>
                        {formatCurrency(product.price)}
                      </td>

                      {/* Category Column */}
                      <td data-label={tx('Category')} style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: fs.lg }}>
                        {tx(product.category)}
                      </td>

                      {/* Actions Column (styled as nice square action blocks) */}
                      <td data-label={tx('Actions')} style={{ padding: '12px 16px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: sp.sm, justifyContent: 'flex-end' }}>
                          <UIButton variant="ghost" size="icon-sm" onClick={(e) => { e.stopPropagation(); openProductModal(product); }} title={tx('Edit')}><Edit3 size={14} /></UIButton>
                          <UIButton variant="ghost" size="icon-sm" onClick={async (e) => { e.stopPropagation(); if (await confirm({ title: 'Delete?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) { deleteInventoryProduct(product.id); if (selected?.id === product.id) setSelected(null); } }} title={tx('Delete')} style={{ color: 'var(--danger)' }}><Trash2 size={14} /></UIButton>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {!paginatedProducts.length && (
                  <tr>
                    <td colSpan={7} style={{ padding: '30px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: fs.lg }}>
                      {tx('No products found matching filters.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Bottom Pagination matching reference image layout */}
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'flex-end', 
            gap: sp.xl, 
            padding: '12px 20px', 
            borderTop: '1px solid var(--border)', 
            background: 'var(--bg-primary)' 
          }}>
            <span style={{ fontSize: fs.lg, color: 'var(--text-secondary)' }}>
              {tx('Showing')} {startItem}-{endItem} {tx('of')} {totalItems.toLocaleString()}
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              <UIButton variant="outline" size="icon-sm" disabled={currentPage === 1} onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}><ChevronLeft size={16} /></UIButton>
              <UIButton variant="outline" size="icon-sm" disabled={currentPage === totalPages} onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}><ChevronRight size={16} /></UIButton>
            </div>
          </div>
        </Panel>

        {/* Selected Product Details Panel */}
        {selected && (
          <Panel>
            <PanelHeader title={tx(selected.name)} subtitle={tx('Stock movement history')} />
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <Link href={`/details/inventory/${selected.id}`} style={detailLinkStyle}>
                  <Eye size={14} /> {tx('Open details')}
                </Link>
                <Button variant="secondary" disabled={!canManageInventory} onClick={() => openProductModal(selected)}>
                  <Edit3 size={14} /> {tx('Edit')}
                </Button>
                <Button variant="danger" disabled={!canManageInventory} onClick={async () => {
                  if (!await confirm({ title: 'Delete?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) return;
                  const ok = deleteInventoryProduct(selected.id);
                  if (ok) setSelected(null);
                }}>
                  <Trash2 size={14} /> {tx('Delete')}
                </Button>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: sp.xl, padding: `${sp.lg}px ${sp.xl}px`, background: 'var(--bg-secondary)', borderRadius: br.xl, border: '1px solid var(--border)' }}>
                <ProductThumbnail productImage={selected.productImage} name={selected.name} />
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{tx('Stock Value')}</span>
                  <span style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>{formatCurrency(selected.stock * selected.costPrice)}</span>
                </div>
              </div>

              <div>
                <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>{tx('Movements')}</p>
                {productMovements.length ? productMovements.map((movement) => {
                  const movementUnit = inventory.find((product) => product.id === movement.productId)?.unit ?? selected.unit;
                  return (
                    <div key={movement.id} style={{ borderLeft: '2px solid var(--border)', paddingLeft: 10, marginBottom: 10 }}>
                      <p style={{ color: movement.delta >= 0 ? 'var(--success)' : 'var(--danger)', fontSize: 13, fontWeight: 700 }}>
                        {movement.delta >= 0 ? '+' : '-'}{formatQuantity(Math.abs(movement.delta), movementUnit, settings.language)} - {tx(movement.reason)}
                      </p>
                      <p style={{ color: 'var(--text-muted)', fontSize: fs.xs }}>{uiFormat(settings.language, '{createdAt} by {user}', { createdAt: movement.createdAt, user: movement.user })}</p>
                      <p style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{tx(movement.note)}</p>
                      {movement.costPerUnit ? (
                        <div style={{ display: 'flex', gap: 12, marginTop: 4, fontSize: fs.xs }}>
                          <span style={{ color: 'var(--text-muted)' }}>
                            {tx('Cost/unit')}: {formatCurrency(movement.costPerUnit)}
                          </span>
                          <span style={{ color: 'var(--text-muted)' }}>
                            {tx('Total')}: {formatCurrency(Math.abs(movement.delta) * movement.costPerUnit)}
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                }) : <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tx('No movements recorded yet.')}</p>}
              </div>

              {/* Stock Batches section - purchases + stock-ins aggregated by supplier */}
              {stockBatchesBySupplier.length > 0 && (
                <div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>{tx('Stock Batches')}</p>
                  {stockBatchesBySupplier.map((batch) => (
                    <div key={batch.supplier} style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, marginBottom: 8, overflow: 'hidden' }}>
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 12px',
                        background: 'color-mix(in srgb, var(--accent) 6%, transparent)',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}>
                        <Truck size={12} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-primary)', fontSize: 12, fontWeight: 700 }}>{tx(batch.supplier)}</span>
                        <span style={{
                          marginLeft: 'auto',
                          fontSize: 10,
                          fontWeight: 700,
                          background: 'color-mix(in srgb, var(--accent) 12%, transparent)',
                          color: 'var(--accent)',
                          padding: '1px 6px',
                          borderRadius: 6,
                        }}>
                          {batch.count} {batch.count === 1 ? tx('batch') : tx('batches')}
                        </span>
                      </div>
                      <div style={{ padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: fs.xs }}>{tx('Quantity')}</span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 13 }}>
                            {formatQuantity(batch.totalQty, selected.unit, settings.language)}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: fs.xs }}>{tx('Avg cost')}</span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 12 }}>
                            {formatCurrency(batch.avgUnitCost)}/{tx(selected.unit === 'pcs' ? 'unit' : selected.unit || 'unit')}
                          </span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ color: 'var(--text-secondary)', fontSize: fs.xs }}>{tx('Total cost')}</span>
                          <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 12 }}>
                            {formatCurrency(batch.totalCost)}
                          </span>
                        </div>
                        {batch.percentage > 0 && (
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                              <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{tx('Share')}</span>
                              <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>{batch.percentage.toFixed(1)}%</span>
                            </div>
                            <div style={{ width: '100%', height: 5, background: 'var(--border)', borderRadius: 999, overflow: 'hidden' }}>
                              <div style={{ width: `${batch.percentage}%`, height: '100%', background: 'var(--accent)', borderRadius: 999 }} />
                            </div>
                          </div>
                        )}
                        <div style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                          {tx('Latest')}: {batch.latestDate}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Purchase history grouped by supplier */}
              {productPurchaseGroups.length > 0 && (
                <div>
                  <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700, marginBottom: 8 }}>{tx('Purchase History')}</p>
                  {productPurchaseGroups.map(([supplier, supplierPurchases]) => (
                    <div key={supplier} style={{ border: '1px solid var(--border-subtle)', borderRadius: 10, marginBottom: 8, overflow: 'hidden' }}>
                      {/* Supplier header */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '10px 12px',
                        background: 'color-mix(in srgb, var(--accent) 6%, transparent)',
                        borderBottom: '1px solid var(--border-subtle)',
                      }}>
                        <Truck size={12} style={{ color: 'var(--accent)', flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-primary)', fontSize: 12, fontWeight: 700 }}>{tx(supplier)}</span>
                        <span style={{ color: 'var(--text-muted)', fontSize: 10, marginLeft: 'auto' }}>
                          {supplierPurchases.length} {supplierPurchases.length === 1 ? tx('bill') : tx('bills')}
                        </span>
                      </div>
                      {/* Bill rows */}
                      {supplierPurchases.map((purchase) => {
                        const lineItem = purchase.items.find((item) => item.productId === selected.id);
                        return (
                          <div key={purchase.id} style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            padding: '8px 12px',
                            borderBottom: '1px solid var(--border-subtle)',
                            fontSize: fs.xs,
                          }}>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
                              <span style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: 12 }}>
                                {purchase.billNo}
                              </span>
                              <span style={{ color: 'var(--text-muted)', fontSize: 10 }}>
                                {uiFormat(settings.language, '{date} • {qty} {unit}', {
                                  date: purchase.date,
                                  qty: lineItem ? formatQuantity(lineItem.quantity, lineItem.unit, settings.language) : '0',
                                  unit: '',
                                })}
                              </span>
                            </div>
                            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 2, flexShrink: 0 }}>
                              <span style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: 12 }}>
                                {formatCurrency(lineItem ? lineItem.quantity * lineItem.unitCost : purchase.amount)}
                              </span>
                              <span style={{
                                fontSize: 10,
                                fontWeight: 600,
                                color: purchase.status === 'Received' ? 'var(--success)' : purchase.status === 'Pending' ? 'var(--warning)' : 'var(--text-muted)',
                              }}>
                                {tx(purchase.status)}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}

              <DetailRelatedSections detail={selectedDetail} loading={detailLoading} tx={tx} />
            </div>
          </Panel>
        )}
      </div>

      {/* Product Creation / Edit Modal - Multi-step */}
      {showProductModal && (() => {
        const stepLabels = [tx('Item'), tx('Image'), tx('Stock'), tx('Pricing'), tx('Review')];
        const canNext = (() => {
          switch (productStep) {
            case 0: return productName.trim().length > 0;
            case 1: return true;
            case 2: return true;
            case 3: return true;
            default: return true;
          }
        })();
        const goNext = () => { if (canNext) setProductStep((s) => Math.min(s + 1, 4)); };
        const goBack = () => setProductStep((s) => Math.max(s - 1, 0));

        return (
        <Modal 
          title={editingProductId ? tx('Edit Product') : tx('Add Product')} 
          subtitle={tx('Fill out product details. Click presets below to load matching reference image data.')} 
          onClose={() => {
            setShowProductModal(false);
            resetProductForm();
          }} 
          width={720}
        >
          {/* Step progress bar */}
          <div style={{ display: 'flex', gap: 6, marginBottom: sp.lg }}>
            {stepLabels.map((label, i) => (
              <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'center' }}>
                <div style={{
                  width: '100%', height: 3, borderRadius: 2,
                  background: i <= productStep ? 'var(--accent)' : 'var(--border-subtle)',
                  transition: 'background 0.3s ease',
                }} />
                <span style={{
                  color: i === productStep ? 'var(--accent)' : 'var(--text-muted)',
                  fontSize: 10, fontWeight: i === productStep ? 700 : 500, whiteSpace: 'nowrap',
                }}>{label}</span>
              </div>
            ))}
          </div>

          <form onSubmit={(e) => { e.preventDefault(); if (productStep === 4) { submitProduct(e); } else { goNext(); } }} style={{ display: 'grid', gap: sp.xl }}>

            {/* Step 0: Item Details */}
            {productStep === 0 && (
              <>
              {/* Suggested presets row matching the reference image */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12, borderRadius: 10, background: 'var(--bg-card-hover)', border: '1px solid var(--border)' }}>
                <p style={{ color: 'var(--text-secondary)', fontSize: 12, fontWeight: 700 }}>{tx('Demo Presets')}:</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {presets.map((preset) => (
                    <UIButton key={preset.name} type="button" variant="outline" size="sm" onClick={() => { applyPreset(preset); }}>
                      {preset.name.split(' ')[0]} {preset.name.includes('Monitor') ? 'Monitor' : preset.name.includes('Mouse') ? 'Mouse' : preset.name.includes('Chair') ? 'Chair' : preset.name.includes('LaserJet') ? 'Printer' : 'Macbook'}
                    </UIButton>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gap: sp.md }}>
                <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase' }}>{tx('1. What is the item?')}</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(160px, 0.6fr)', gap: 12 }}>
                  <Field label={tx('Item name')} hint={tx('Example: Dell UltraSharp 27" Monitor')}>
                    <input value={productName} onChange={(event) => setProductName(event.target.value)} placeholder="Dell Monitor" style={{ ...controlStyle, minHeight: 44 }} required />
                  </Field>
                  <Field label={tx('Item code (optional)')} hint={tx('Optional. Example: DESK-MON-27')}>
                    <input value={sku} onChange={(event) => setSku(event.target.value)} placeholder="Auto if empty" style={{ ...controlStyle, minHeight: 44 }} />
                  </Field>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: sp.md, alignItems: 'end' }}>
                  <Field label={tx('Category')} hint={tx('Group similar items together')}>
                    <select value={category} onChange={(event) => setCategory(event.target.value)} style={{ ...controlStyle, minHeight: 44 }} required>
                      {categories.map((item) => <option key={item} value={item}>{tx(item)}</option>)}
                    </select>
                  </Field>
                  <Button variant="secondary" onClick={() => setShowCategoryModal(true)} style={{ minHeight: 44 }}>
                    <Tags size={14} /> {tx('Manage')}
                  </Button>
                </div>
                {!productName.trim() && (
                  <span style={{ color: 'var(--danger)', fontSize: fs.xs }}>{tx('Item name is required')}</span>
                )}
              </div>
              </>
            )}

            {/* Step 1: Unit & Image */}
            {productStep === 1 && (
              <div style={{ display: 'grid', gap: sp.md }}>
                <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase' }}>{tx('2. How do you count and display it?')}</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.8fr', gap: sp.xl, alignItems: 'start' }}>
                  <Field label={tx('Unit')} hint={uiFormat(settings.language, 'Use {unit} for {example}.', { unit: tx(selectedUnit.label), example: tx(selectedUnit.example) })}>
                    <select value={unit} onChange={(event) => setUnit(event.target.value)} style={{ ...controlStyle, minHeight: 44 }}>
                      {unitOptions.map((item) => <option key={item.value} value={item.value}>{tx(item.label)} ({item.short})</option>)}
                    </select>
                  </Field>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase' }}>
                        {tx('Product Image (optional)')}
                      </span>
                      {productImage && (
                        <UIButton type="button" variant="ghost" size="sm" onClick={() => setProductImage('')}><RotateCcw size={12} /> {tx('Clear')}</UIButton>
                      )}
                    </div>

                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />

                    <div style={{ border: `2px dashed ${productImage ? 'var(--accent)' : 'var(--border)'}`, borderRadius: br.xl, padding: productImage ? 8 : 24, transition: 'border-color 0.2s ease', cursor: productImage ? 'default' : 'pointer' }} onClick={() => !productImage && fileInputRef.current?.click()}>
                      {productImage ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          <div style={{ position: 'relative', width: '100%', height: 120, borderRadius: 8, overflow: 'hidden', background: 'var(--bg-card-hover)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {productImage.startsWith('http') || productImage.startsWith('/') || productImage.startsWith('data:') ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={productImage} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 8 }} onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                            ) : (
                              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, opacity: 0.7 }}>
                                {(() => { const Icon = mockPresets.find((p) => p.id === productImage)?.icon; return Icon ? <Icon size={36} /> : <Package size={36} />; })()}
                                <span style={{ color: 'var(--text-muted)', fontSize: fs.xs }}>{productImage.replace('mock:', '')}</span>
                              </div>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '0 10px' }}>
                              <ImageIcon size={14} color="var(--text-muted)" />
                              <input value={productImage} onChange={(event) => setProductImage(event.target.value)} placeholder="https://... or mock:preset" style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 12, width: '100%', minHeight: 36, padding: 0 }} />
                            </div>
                            <UIButton type="button" variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}><Upload size={14} /> {tx('Upload')}</UIButton>
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '16px 0' }} onClick={() => fileInputRef.current?.click()}>
                          <div style={{ width: 48, height: 48, borderRadius: br.xl, background: 'var(--accent-glow)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
                            <Upload size={22} />
                          </div>
                          <p style={{ color: 'var(--text-secondary)', fontSize: 13, fontWeight: 600, margin: 0 }}>{tx('Click to upload an image')}</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: fs.xs, margin: 0 }}>{tx('or paste a URL or type a mock:preset below')}</p>
                          <div style={{ width: '100%', maxWidth: 340, display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: 8, padding: '0 10px', marginTop: 4 }}>
                            <ImageIcon size={14} color="var(--text-muted)" />
                            <input value={productImage} onChange={(event) => setProductImage(event.target.value)} placeholder="https://... or mock:monitor" style={{ background: 'transparent', border: 'none', outline: 'none', color: 'var(--text-primary)', fontSize: 12, width: '100%', minHeight: 38, padding: 0 }} onClick={(e) => e.stopPropagation()} />
                          </div>
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                      {mockPresets.map((preset) => (
                        <UIButton type="button" key={preset.id} variant={productImage === preset.id ? 'default' : 'outline'} size="sm" onClick={() => setProductImage(preset.id)}>
                          <preset.icon size={16} /> {preset.label}
                        </UIButton>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Stock Levels */}
            {productStep === 2 && (
              <div style={{ display: 'grid', gap: sp.md }}>
                <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase' }}>{tx('3. Stock Levels')}</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <Field label={uiFormat(settings.language, 'Current stock in {unit}', { unit: tx(selectedUnit.label) })} hint={tx('What you have in the shop now')}>
                    <input type="number" min={0} step={quantityStep} inputMode="decimal" value={stock} onChange={(event) => setStock(Math.max(0, Number(event.target.value)))} style={{ ...controlStyle, minHeight: 44 }} />
                  </Field>
                  <Field label={uiFormat(settings.language, 'Low stock warning in {unit}', { unit: tx(selectedUnit.label) })} hint={tx('Alert when stock reaches this amount')}>
                    <input type="number" min={0} step={quantityStep} inputMode="decimal" value={reorderLevel} onChange={(event) => setReorderLevel(Math.max(0, Number(event.target.value)))} style={{ ...controlStyle, minHeight: 44 }} />
                  </Field>
                  <Field label={uiFormat(settings.language, 'Max Stock Capacity', {})} hint={tx('Used for table progress bars')}>
                    <input type="number" min={1} value={maxStock} onChange={(event) => setMaxStock(Math.max(1, Number(event.target.value)))} style={{ ...controlStyle, minHeight: 44 }} />
                  </Field>
                </div>
              </div>
            )}

            {/* Step 3: Pricing & Supplier */}
            {productStep === 3 && (
              <div style={{ display: 'grid', gap: sp.md }}>
                <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase' }}>{tx('4. Price details')}</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                  <Field label={uiFormat(settings.language, 'Selling price per {unit}', { unit: tx(selectedUnit.label) })} hint={tx('Customer pays this amount')}>
                    <input type="number" min={0} step={0.01} inputMode="decimal" value={price} onChange={(event) => setPrice(Math.max(0, Number(event.target.value)))} style={{ ...controlStyle, minHeight: 44 }} />
                  </Field>
                  <Field label={uiFormat(settings.language, 'Buying cost per {unit}', { unit: tx(selectedUnit.label) })} hint={tx('You paid this amount')}>
                    <input type="number" min={0} step={0.01} inputMode="decimal" value={costPrice} onChange={(event) => setCostPrice(Math.max(0, Number(event.target.value)))} style={{ ...controlStyle, minHeight: 44 }} />
                  </Field>
                  <Field label={tx('Supplier')} hint={tx('Optional. Who provides this item?')}>
                    <input list="supplier-options" value={supplier} onChange={(event) => setSupplier(event.target.value)} placeholder="Wholesaler" style={{ ...controlStyle, minHeight: 44 }} />
                    <datalist id="supplier-options">
                      {(() => {
                        const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                        const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase()));
                        const all = [...suppliers, ...partySups.map(p => ({ id: p.id, name: p.name }))];
                        return all.map((item, i) => <option key={item.id + '-' + i} value={item.name} />);
                      })()}
                    </datalist>
                  </Field>
                </div>
                {/* Auto-generate supplier bill toggle */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: !supplier.trim() || !stock ? 'not-allowed' : 'pointer', userSelect: 'none' }}>
                    <input
                      type="checkbox"
                      checked={generateBill}
                      onChange={(e) => setGenerateBill(e.target.checked)}
                      disabled={!supplier.trim() || !stock}
                      style={{ width: 16, height: 16, accentColor: 'var(--accent)', cursor: 'pointer' }}
                    />
                    <span style={{ color: !supplier.trim() || !stock ? 'var(--text-muted)' : 'var(--text-secondary)', fontSize: 13, fontWeight: 500 }}>
                      {tx('Auto-generate supplier bill')}
                    </span>
                  </label>
                  {(!supplier.trim() || !stock) && (
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, paddingLeft: 24 }}>
                      {tx('Enter a supplier name and stock quantity to enable this option')}
                    </span>
                  )}
                </div>
                {/* Bill supplier picker — appears when auto-bill is active */}
                {generateBill && supplier.trim() && stock > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 600, minWidth: 80 }}>
                      {tx('Bill supplier:')}
                    </span>
                    <select
                      value={billSupplier || supplier}
                      onChange={(e) => setBillSupplier(e.target.value)}
                      style={{ ...controlStyle, minHeight: 36, fontSize: 12, flex: 1, maxWidth: 280 }}
                    >
                      <option value={supplier}>{supplier || tx('Primary supplier')}</option>
                      {(() => {
                        const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                        const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase())).map(p => ({ id: p.id, name: p.name }));
                        const all = [...suppliers, ...partySups].filter((s) => s.name !== supplier);
                        return all.map((s) => (
                          <option key={s.id} value={s.name}>{s.name}</option>
                        ));
                      })()}
                    </select>
                    {billSupplier && billSupplier !== supplier && (
                      <span style={{ color: 'var(--warning)', fontSize: fs.xs }}>
                        {tx('Bill will go to')} {billSupplier}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Step 4: Review & Submit */}
            {productStep === 4 && (
              <div style={{ display: 'grid', gap: sp.md }}>
                <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase' }}>{tx('5. Review & Confirm')}</p>
                <div style={{ display: 'grid', gap: 8, padding: 16, borderRadius: 10, background: 'var(--bg-card-hover)', border: '1px solid var(--border)' }}>
                  {[
                    { label: tx('Item name'), value: productName },
                    { label: tx('Item code'), value: sku || tx('Auto-generated') },
                    { label: tx('Category'), value: tx(category) },
                    { label: tx('Unit'), value: tx(selectedUnit.label) },
                    { label: tx('Current stock'), value: `${stock} ${tx(selectedUnit.short)}` },
                    { label: tx('Low stock warning'), value: `${reorderLevel} ${tx(selectedUnit.short)}` },
                    { label: tx('Max capacity'), value: `${maxStock} ${tx(selectedUnit.short)}` },
                    { label: tx('Selling price'), value: formatCurrency(price, settings.language) },
                    { label: tx('Buying cost'), value: formatCurrency(costPrice, settings.language) },
                    { label: tx('Supplier'), value: supplier || tx('None') },
                    { label: tx('Auto-generate bill'), value: generateBill ? tx('Yes') : tx('No') },
                  ].map((row, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', borderBottom: i < 10 ? '1px solid var(--border-subtle)' : 'none' }}>
                      <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{row.label}</span>
                      <span style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 600 }}>{row.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: sp.md, flexWrap: 'wrap' }}>
              <Button variant="secondary" onClick={() => {
                if (productStep === 0) {
                  setShowProductModal(false);
                  resetProductForm();
                } else {
                  goBack();
                }
              }}>{productStep === 0 ? tx('Cancel') : tx('Back')}</Button>
              <Button type="submit" disabled={productStep < 4 && !canNext}>
                {productStep === 4
                  ? (editingProductId ? tx('Update item') : tx('Save item'))
                  : tx('Next')}
              </Button>
            </div>
          </form>
        </Modal>
        );
      })()}

      {/* Categories modal */}
      {showCategoryModal && (
        <Modal title={tx('Manage categories')} subtitle={tx('Create your own groups like Dairy, Snacks, Hardware, or Services.')} onClose={() => setShowCategoryModal(false)} width={620}>
          <div style={{ display: 'grid', gap: 14 }}>
            <form onSubmit={submitCategory} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) auto', gap: sp.md, alignItems: 'end' }}>
              <Field label={tx('New category')} hint={tx('Use simple names that staff understand')}>
                <input value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="Example: Dairy" style={{ ...controlStyle, minHeight: 44 }} />
              </Field>
              <Button type="submit" style={{ minHeight: 44 }}>
                <Plus size={14} /> {tx('Add')}
              </Button>
            </form>

            <div style={{ display: 'grid', gap: 8 }}>
              {categories.map((item) => {
                const usedCount = inventory.filter((product) => product.category.toLowerCase() === item.toLowerCase()).length;
                const isEditing = editingCategory === item;
                return (
                  <div
                    key={item}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'minmax(0, 1fr) auto',
                      gap: sp.md,
                      alignItems: 'center',
                      padding: 10,
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 10,
                      background: 'var(--bg-primary)',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      {isEditing ? (
                        <input
                          value={editingCategoryName}
                          onChange={(event) => setEditingCategoryName(event.target.value)}
                          style={{ ...controlStyle, minHeight: 40 }}
                          autoFocus
                        />
                      ) : (
                        <>
                          <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 750 }}>{tx(item)}</p>
                          <p style={{ color: 'var(--text-muted)', fontSize: fs.xs }}>
                            {uiFormat(settings.language, '{count} items using this category', { count: usedCount })}
                          </p>
                        </>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {isEditing ? (
                        <>
                          <Button variant="secondary" onClick={() => {
                            setEditingCategory(null);
                            setEditingCategoryName('');
                          }}>
                            {tx('Cancel')}
                          </Button>
                          <Button onClick={() => saveCategoryName(item)}>{tx('Save name')}</Button>
                        </>
                      ) : (
                        <>
                          <Button variant="secondary" onClick={() => {
                            setEditingCategory(item);
                            setEditingCategoryName(item);
                          }}>
                            <Edit3 size={14} /> {tx('Rename')}
                          </Button>
                          <Button
                            variant="danger"
                            disabled={item === 'General'}
                            title={item === 'General' ? tx('Cannot delete the default category.') : usedCount > 0 ? tx('Items will be moved to General.') : tx('Delete category')}
                            onClick={async () => {
                              const msg = usedCount > 0 ? `Delete "${item}"? ${usedCount} item(s) will be reassigned to "General".` : 'This cannot be undone.';
                              if (!await confirm({ title: 'Delete?', message: msg, confirmLabel: 'Delete', danger: true })) return;
                              inventory.filter((p) => p.category.toLowerCase() === item.toLowerCase()).forEach((p) => {
                                updateInventoryProduct(p.id, { ...p, category: 'General' });
                              });
                              const ok = deleteInventoryCategory(item);
                              if (ok && category.toLowerCase() === item.toLowerCase()) setCategory('General');
                            }}
                          >
                            <Trash2 size={14} /> {tx('Delete')}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </Modal>
      )}

      {/* Supplier Modal */}
      {showSupplierModal && (
        <Modal title={tx('Manage suppliers')} subtitle={tx('Keep supplier phone, PAN, address, and payable balance in one place.')} onClose={() => {
          setShowSupplierModal(false);
          resetSupplierForm();
        }} width={760}>
          <div style={{ display: 'grid', gap: sp.xl }}>
            <form onSubmit={submitSupplier} style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <Field label={tx('Supplier name')}>
                  <input value={supplierName} onChange={(event) => setSupplierName(event.target.value)} style={{ ...controlStyle, minHeight: 44 }} required />
                </Field>
                <Field label={tx('Contact person')}>
                  <input value={supplierContactPerson} onChange={(event) => setSupplierContactPerson(event.target.value)} style={{ ...controlStyle, minHeight: 44 }} />
                </Field>
                <Field label={tx('Phone')}>
                  <input value={supplierPhone} onChange={(event) => setSupplierPhone(event.target.value)} style={{ ...controlStyle, minHeight: 44 }} />
                </Field>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                <Field label={tx('Email')}>
                  <input type="email" value={supplierEmail} onChange={(event) => { setSupplierEmail(event.target.value); setSupplierError(''); }} style={{ ...controlStyle, minHeight: 44 }} />
                </Field>
                {supplierError && <p style={{ color: 'var(--danger-text)', fontSize: 12 }}>{supplierError}</p>}
                <Field label={tx('PAN / VAT No.')}>
                  <input value={supplierPan} onChange={(event) => setSupplierPan(event.target.value)} style={{ ...controlStyle, minHeight: 44 }} />
                </Field>
                <Field label={tx('Payable balance')} hint={tx('Amount you still need to pay this supplier')}>
                  <input type="number" min={0} inputMode="decimal" value={supplierPayableBalance} onChange={(event) => setSupplierPayableBalance(Number(event.target.value))} style={{ ...controlStyle, minHeight: 44 }} />
                </Field>
              </div>
              <Field label={tx('Address')}>
                <input value={supplierAddress} onChange={(event) => setSupplierAddress(event.target.value)} style={{ ...controlStyle, minHeight: 44 }} />
              </Field>
              <Field label={tx('Notes')}>
                <textarea value={supplierNotes} onChange={(event) => setSupplierNotes(event.target.value)} style={{ ...controlStyle, minHeight: 76, resize: 'vertical' }} />
              </Field>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md, flexWrap: 'wrap' }}>
                {editingSupplierId && <Button variant="secondary" onClick={resetSupplierForm}>{tx('Cancel edit')}</Button>}
                <Button type="submit">{editingSupplierId ? tx('Save supplier') : tx('Add supplier')}</Button>
              </div>
            </form>

            <Panel>
              <PanelHeader title={tx('Supplier list')} subtitle={uiFormat(settings.language, '{count} suppliers ({partyCount} from parties)', { 
    count: [...new Map([...suppliers, ...parties.filter(p => p.type === 'Supplier' || p.type === 'Both').map(p => ({ id: p.id, name: p.name, phone: p.phone, email: p.email, address: p.address, pan: p.pan, contactPerson: '', payableBalance: 0, notes: p.notes, createdAt: p.createdAt }))].map(s => [s.name.toLowerCase(), s])).values()].length,
    partyCount: parties.filter(p => p.type === 'Supplier' || p.type === 'Both').length 
})} />
              <div style={{ overflowX: 'auto' }}>
                <table className="responsive-card-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--border)' }}>
                      {['Supplier', 'Contact', 'PAN / VAT No.', 'Payable', 'Actions'].map((header) => (
                        <th key={header} style={{ padding: '11px 14px', color: 'var(--text-muted)', fontSize: fs.xs, fontWeight: 650, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{tx(header)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                      const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase())).map(p => ({ id: p.id, name: p.name, phone: p.phone, email: p.email, address: p.address, pan: p.pan, contactPerson: '', payableBalance: 0, notes: p.notes, createdAt: p.createdAt }));
                      const allItems = [...suppliers, ...partySups];
                      return allItems.map((item, index) => (
                      <tr key={item.id} style={{ borderBottom: index < allItems.length - 1 ? '1px solid var(--border-subtle)' : 'none' }}>
                        <td data-label={tx('Supplier')} data-card-primary="true" style={{ padding: '11px 14px' }}>
                          <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 750 }}>
                            {item.name}
                            {!('contactPerson' in item && item.contactPerson !== undefined) && <span style={{ marginLeft: 6, fontSize: 9, color: 'var(--text-muted)', background: 'color-mix(in srgb, var(--accent) 10%, transparent)', padding: '1px 4px', borderRadius: 4 }}>{tx('Party')}</span>}
                          </p>
                          <p style={{ color: 'var(--text-muted)', fontSize: fs.xs }}>{item.address || tx('No address')}</p>
                        </td>
                        <td data-label={tx('Contact')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>
                          <div>{item.contactPerson || tx('No contact person')}</div>
                          <div style={{ color: 'var(--text-muted)' }}>{item.phone || tx('No phone')}</div>
                        </td>
                        <td data-label={tx('PAN / VAT No.')} style={{ padding: '11px 14px', color: 'var(--text-secondary)', fontSize: 12 }}>{item.pan || tx('Not added')}</td>
                        <td data-label={tx('Payable')} style={{ padding: '11px 14px', color: item.payableBalance ? 'var(--warning)' : 'var(--success)', fontSize: 13, fontWeight: 750 }}>{formatCurrency(item.payableBalance)}</td>
                        <td data-label={tx('Actions')} data-card-actions="true" style={{ padding: '11px 14px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                            <Button variant="secondary" onClick={() => editSupplier(item.id)}><Edit3 size={14} /> {tx('Edit')}</Button>
                            <Button variant="danger" onClick={async () => { if (await confirm({ title: 'Delete?', message: 'This cannot be undone.', confirmLabel: 'Delete', danger: true })) deleteSupplier(item.id); }}><Trash2 size={14} /> {tx('Delete')}</Button>
                          </div>
                        </td>
                      </tr>
                    ));
                    })()}
                    {!suppliers.length && !parties.filter(p => p.type === 'Supplier' || p.type === 'Both').length && (
                      <tr>
                        <td colSpan={5} style={{ padding: 18, color: 'var(--text-muted)', fontSize: 13 }}>{tx('No suppliers added yet.')}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
        </Modal>
      )}

      {/* Stock movement modal */}
      {showMovementModal && (
        <Modal title={tx('Record Stock Movement')} subtitle={tx('Stock-in, adjustment, damage, theft, or return')} onClose={() => { setShowMovementModal(false); setMovementSupplier(""); setMovementCostPerUnit(0); }}>
          <form onSubmit={submitMovement} style={{ display: 'grid', gap: 13 }}>
            <Field label={tx('Product')}>
              <select value={movementProductId} onChange={(event) => setMovementProductId(event.target.value)} style={controlStyle}>
                {inventory.map((product) => <option key={product.id} value={product.id}>{tx(product.name)} ({formatQuantity(product.stock, product.unit, settings.language)})</option>)}
              </select>
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <Field label={tx('Reason')}>
                <select value={movementReason} onChange={(event) => setMovementReason(event.target.value as MovementReason)} style={controlStyle}>
                  {reasons.map((reason) => <option key={reason} value={reason}>{tx(reason)}</option>)}
                </select>
              </Field>
              <Field label={tx('Quantity change')} hint={uiFormat(settings.language, 'Count this in {unit}.', { unit: tx(movementUnit.label) })}>
                <input type="number" min={0} step={movementStep} inputMode="decimal" value={movementDelta} onChange={(event) => setMovementDelta(Number(event.target.value))} style={controlStyle} />
              </Field>
            </div>
            <Field label={tx('Reason note')}>
              <textarea value={movementNote} onChange={(event) => setMovementNote(event.target.value)} style={{ ...controlStyle, minHeight: 90, resize: 'vertical' }} />
            </Field>
            {/* Supplier & Cost Price fields - only shown for Stock In */}
            {movementReason === 'Stock In' && (
              <>
                <Field label={tx('Supplier (optional)')} hint={tx('Track which supplier this stock came from')}>
                  <select value={movementSupplier} onChange={(e) => setMovementSupplier(e.target.value)} style={controlStyle}>
                    <option value="">{tx('-- Select supplier --')}</option>
                    {(() => {
                      const supNames = new Set(suppliers.map(s => s.name.toLowerCase()));
                      const partySups = parties.filter(p => (p.type === 'Supplier' || p.type === 'Both') && !supNames.has(p.name.toLowerCase())).map(p => ({ id: p.id, name: p.name }));
                      const all = [...suppliers, ...partySups];
                      return all.map((s) => <option key={s.id} value={s.name}>{s.name}</option>);
                    })()}
                  </select>
                </Field>
                <Field label={tx('Cost per unit')} hint={tx('Optional. Affects stock valuation & avg cost')}>
                  <input type="number" min={0} step={0.01} inputMode="decimal" value={movementCostPerUnit} onChange={(e) => setMovementCostPerUnit(Math.max(0, Number(e.target.value)))} style={controlStyle} placeholder="0.00" />
                </Field>
              </>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md }}>
              <Button variant="secondary" onClick={() => {
                setShowMovementModal(false);
                setMovementSupplier('');
                setMovementCostPerUnit(0);
              }}>{tx('Cancel')}</Button>
              <Button type="submit">{tx('Save Movement')}</Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ─── Quick Add: Camera Scanner Overlay ───────────────────────────── */}
      {showQuickAdd && showQrScanner && !quickCapturedImage && (
        <div className="qa-scanner-overlay" style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: '#070a13',
          display: 'flex',
          flexDirection: 'column',
          color: 'var(--accent-contrast)',
          fontFamily: 'system-ui, sans-serif'
        }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `${sp.xl}px ${sp['2xl']}px`, borderBottom: '1px solid rgba(255,255,255,0.08)', background: 'var(--bg-primary)' }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: sp.md }}>
              <Camera size={18} style={{ color: 'var(--accent-cyan)' }} /> {tx('Quick Add — Camera Scanner')}
            </h3>
            <UIButton variant="ghost" onClick={stopQuickScanner} style={{ color: 'var(--text-muted)' }}><X size={22} /></UIButton>
          </div>

          {/* Camera Preview */}
          <div style={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            <video
              ref={(video) => {
                if (video && quickCameraStream && !video.srcObject) {
                  video.srcObject = quickCameraStream;
                }
              }}
              className="qa-scanner-video"
              autoPlay
              playsInline
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            {/* Scanner guide frame with laser effect */}
            <div style={{
              position: 'absolute',
              width: '75%',
              height: '55%',
              border: '1px dashed rgba(255,255,255,0.3)',
              borderRadius: 16,
              zIndex: 5,
              boxShadow: '0 0 0 9999px rgba(7,10,19,0.65)'
            }}>
              {/* Corner accents */}
              <div style={{ position: 'absolute', top: -2, left: -2, width: 24, height: 24, borderTop: '4px solid var(--accent-cyan)', borderLeft: '4px solid var(--accent-cyan)', borderTopLeftRadius: 12 }} />
              <div style={{ position: 'absolute', top: -2, right: -2, width: 24, height: 24, borderTop: '4px solid var(--accent-cyan)', borderRight: '4px solid var(--accent-cyan)', borderTopRightRadius: 12 }} />
              <div style={{ position: 'absolute', bottom: -2, left: -2, width: 24, height: 24, borderBottom: '4px solid var(--accent-cyan)', borderLeft: '4px solid var(--accent-cyan)', borderBottomLeftRadius: 12 }} />
              <div style={{ position: 'absolute', bottom: -2, right: -2, width: 24, height: 24, borderBottom: '4px solid var(--accent-cyan)', borderRight: '4px solid var(--accent-cyan)', borderBottomRightRadius: 12 }} />
            </div>
            {/* Scanning laser line */}
            <div className="qa-scanner-laser" />
            <style>{`
              @keyframes qaScanLaser {
                0%, 100% { top: 25%; }
                50% { top: 75%; }
              }
              .qa-scanner-laser {
                position: absolute;
                left: 15%;
                right: 15%;
                height: 3px;
                background: linear-gradient(90deg, transparent, var(--accent-cyan), var(--accent-contrast), var(--accent-cyan), transparent);
                box-shadow: 0 0 12px var(--accent-cyan), 0 0 24px var(--accent);
                animation: qaScanLaser 2.5s ease-in-out infinite;
                z-index: 10;
              }
            `}</style>
          </div>

          {/* Bottom controls */}
          <div style={{ background: 'var(--bg-primary)', borderTop: '1px solid rgba(255,255,255,0.08)', padding: `${sp['2xl']}px ${sp.xl}px`, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <UIButton
              variant="ghost"
              onClick={captureQuickPhoto}
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                border: '4px solid var(--accent-contrast)',
                background: 'rgba(255,255,255,0.2)',
                boxShadow: '0 0 20px rgba(255,255,255,0.2)',
                padding: 0,
              }}
            >
              <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'var(--accent-contrast)' }} />
            </UIButton>
          </div>
        </div>
      )}

      {/* ─── Quick Add: Image Preview & Form Modal ─────────────────────── */}
      {showQuickAdd && quickCapturedImage && (
        <Modal
          title={tx('Quick Add Product')}
          subtitle={tx('Product photo captured. Fill in the prices and quantity to save.')}
          onClose={stopQuickScanner}
          width={600}
        >
          <div style={{ display: 'grid', gap: 20 }}>
            {/* Error message */}
            {qaError && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 14px',
                borderRadius: 8,
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.25)',
                color: 'var(--danger)',
                fontSize: 13,
                fontWeight: 500,
              }}>
                <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                <span>{qaError}</span>
              </div>
            )}

            {/* AI Loading State */}
            {qaAiLoading && (
              <div style={{
                padding: '24px 20px',
                background: 'linear-gradient(135deg, color-mix(in srgb, var(--success) 5%, transparent) 0%, color-mix(in srgb, var(--accent) 5%, transparent) 100%)',
                borderRadius: br.xl,
                border: '1px solid color-mix(in srgb, var(--accent) 12%, transparent)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 12,
                textAlign: 'center',
              }}>
                <div className="qa-ai-pulse" style={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  background: 'var(--accent)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--accent-contrast)',
                  position: 'relative',
                }}>
                  <Sparkles size={22} />
                </div>
                <style>{`
                  @keyframes qaAiPulse {
                    0%, 100% { box-shadow: 0 0 0 0 rgba(15, 118, 110, 0.4); }
                    50% { box-shadow: 0 0 0 16px rgba(15, 118, 110, 0); }
                  }
                  .qa-ai-pulse {
                    animation: qaAiPulse 1.5s ease-in-out infinite;
                  }
                  @keyframes qaShimmer {
                    0% { background-position: -200px 0; }
                    100% { background-position: calc(200px + 100%) 0; }
                  }
                  .qa-shimmer {
                    background: linear-gradient(90deg, var(--border) 0%, var(--bg-card-hover) 50%, var(--border) 100%);
                    background-size: 200px 100%;
                    animation: qaShimmer 1.5s ease-in-out infinite;
                    border-radius: 6px;
                  }
                `}</style>
                <div>
                  <p style={{ color: 'var(--success)', fontSize: 14, fontWeight: 700 }}>AI is identifying your product…</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>Analyzing the image with Gamma 12B</p>
                </div>
                {/* Shimmer skeleton fields */}
                <div style={{ width: '100%', display: 'grid', gap: sp.md, marginTop: 8 }}>
                  <div className="qa-shimmer" style={{ height: 44, width: '100%', background: 'color-mix(in srgb, var(--text-primary) 10%, var(--bg-card))' }} />
                  <div className="qa-shimmer" style={{ height: 44, width: '70%' }} />
                  <div className="qa-shimmer" style={{ height: 60, width: '100%' }} />
                </div>
              </div>
            )}

            {/* Captured image preview */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: sp.xl,
              padding: sp.xl,
              background: 'var(--bg-card-hover)',
              borderRadius: br.xl,
              border: '1px solid var(--border)'
            }}>
              <div style={{
                width: 100,
                height: 100,
                borderRadius: 10,
                overflow: 'hidden',
                border: '1px solid var(--border)',
                flexShrink: 0,
                background: 'var(--bg-card-hover)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <Image
                  src={quickCapturedImage}
                  alt="Captured product"
                  width={100}
                  height={100}
                  unoptimized
                  style={{ objectFit: 'cover', width: '100%', height: '100%' }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                <p style={{ color: 'var(--text-primary)', fontSize: 13, fontWeight: 700 }}>{qaProductName || tx('New Product')}</p>
                <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{qaDescription || tx('No description added.')}</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <UIButton variant="outline" size="sm" onClick={retakeQuickPhoto}><RotateCcw size={12} /> {tx('Retake Photo')}</UIButton>
                </div>
              </div>
            </div>

            {/* Product Name & Description */}
            <div style={{ display: 'grid', gap: 12 }}>
              <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                <Sparkles size={12} style={{ display: 'inline', marginRight: 4 }} />{tx('Product Info')}
              </p>
              <Field label={tx('Product Name *')} hint={tx('Enter a name for this product')}>
                <input
                  value={qaProductName}
                  onChange={(e) => setQaProductName(e.target.value)}
                  placeholder={tx('e.g. Packaged Milk')}
                  style={{ ...controlStyle, minHeight: 44 }}
                  required
                />
              </Field>
              <Field label={tx('Category')}>
                <select value={qaCategory} onChange={(e) => setQaCategory(e.target.value)} style={{ ...controlStyle, minHeight: 44 }}>
                  {categories.map((c) => <option key={c} value={c}>{tx(c)}</option>)}
                </select>
              </Field>
              <Field label={tx('Description (optional)')}>
                <textarea
                  value={qaDescription}
                  onChange={(e) => setQaDescription(e.target.value)}
                  placeholder={tx('Brief description or notes')}
                  style={{ ...controlStyle, minHeight: 60, resize: 'vertical' }}
                />
              </Field>
            </div>

            {/* Prices & Quantity - only user fills these */}
            <div style={{ display: 'grid', gap: 12 }}>
              <p style={{ color: 'var(--accent)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                {tx('Pricing & Stock')}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                <Field label={tx('Buying Price')} hint={tx('What you paid')}>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={qaBuyingPrice}
                    onChange={(e) => setQaBuyingPrice(Math.max(0, Number(e.target.value)))}
                    style={{ ...controlStyle, minHeight: 44 }}
                    placeholder="0.00"
                  />
                </Field>
                <Field label={tx('Selling Price *')} hint={tx('Customer pays this')}>
                  <input
                    type="number"
                    min={0}
                    step={0.01}
                    value={qaSellingPrice}
                    onChange={(e) => setQaSellingPrice(Math.max(0, Number(e.target.value)))}
                    style={{ ...controlStyle, minHeight: 44 }}
                    placeholder="0.00"
                    required
                  />
                </Field>
                <Field label={tx('Quantity *')} hint={tx('Current stock count')}>
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={qaQuantity}
                    onChange={(e) => setQaQuantity(Math.max(1, Number(e.target.value)))}
                    style={{ ...controlStyle, minHeight: 44 }}
                    placeholder="1"
                    required
                  />
                </Field>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: sp.md, borderTop: '1px solid var(--border)', paddingTop: sp.xl }}>
              <Button variant="secondary" onClick={stopQuickScanner}>
                {tx('Cancel')}
              </Button>
              <Button
                onClick={submitQuickAdd}
                style={{ minHeight: 44, background: 'var(--accent)' }}
              >
                <CheckCircle2 size={16} /> {tx('Save Product')}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Reorder Alerts Modal */}
      {showReorderModal && (
        <Modal
          title={tx('Reorder Alerts')}
          subtitle={tx('Products that need restocking')}
          onClose={() => setShowReorderModal(false)}
          width={680}
        >
          <div style={{ display: 'grid', gap: 12 }}>
            {lowStockProducts.length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 14, textAlign: 'center', padding: 24 }}>
                {tx('All products are well stocked.')}
              </p>
            )}
            {lowStockProducts.map((product) => {
              const status = getStockStatus(product.stock, product.reorderLevel);
              const suggestedQty = Math.max(product.reorderLevel * 2 - product.stock, 1);
              return (
                <div key={product.id} style={{
                  display: 'flex', alignItems: 'center', gap: sp.lg,
                  padding: `${sp.lg}px ${sp.xl}px`,
                  background: 'var(--bg-card-hover)',
                  border: '1px solid var(--border)',
                  borderRadius: br.xl,
                }}>
                  <ProductThumbnail productImage={product.productImage} name={product.name} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: fs.lg }}>{tx(product.name)}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {tx('Stock')}: {product.stock} / {tx('Reorder at')}: {product.reorderLevel}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 10, fontWeight: 700,
                      background: status === 'Out of Stock' ? 'color-mix(in srgb, var(--danger) 12%, transparent)' : 'color-mix(in srgb, var(--warning) 12%, transparent)',
                      color: status === 'Out of Stock' ? 'var(--danger)' : 'var(--warning)',
                    }}>
                      {status === 'Out of Stock' ? tx('OUT') : tx('LOW')}
                    </span>
                    <div style={{ marginTop: 4, fontSize: 12, color: 'var(--text-secondary)' }}>
                      {tx('Suggested')}: <strong>{suggestedQty}</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {confirmDialog}
    </div>
  );
}

function DetailRelatedSections({ detail, loading, tx }: { detail: EntityDetail | null; loading: boolean; tx: (value: string) => string }) {
  if (loading) return <p style={{ color: 'var(--text-muted)', fontSize: 12 }}>{tx('Loading details...')}</p>;
  const related = detail?.related ?? {};
  const sections = Object.entries(related).filter(([, rows]) => rows.length);
  if (!sections.length) return null;
  return (
    <div style={{ display: 'grid', gap: sp.md }}>
      <p style={{ color: 'var(--text-muted)', fontSize: 10, textTransform: 'uppercase', fontWeight: 700 }}>{tx('Related details')}</p>
      {sections.map(([name, rows]) => (
        <div key={name} style={{ border: '1px solid var(--border)', borderRadius: 10, padding: 12, background: 'var(--bg-subtle)' }}>
          <p style={{ color: 'var(--text-primary)', fontSize: fs.xs, fontWeight: 800, textTransform: 'uppercase', marginBottom: 8 }}>{tx(labelize(name))}</p>
          {rows.slice(0, 4).map((row, index) => (
            <div key={`${name}-${index}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '6px 0', borderTop: index ? '1px solid var(--border-subtle)' : 'none' }}>
              <span style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{String(row.name ?? row.customer ?? row.productName ?? row.title ?? row.id ?? tx('Record'))}</span>
              <strong style={{ color: 'var(--text-primary)', fontSize: 12 }}>{String(row.amount ?? row.delta ?? row.status ?? row.date ?? '')}</strong>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function labelize(value: string) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/^./, (char) => char.toUpperCase());
}
