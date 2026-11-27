'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { supabase, fetchAllRows } from '@/lib/supabase';
import { resolveDimensions, resolveProductUrl } from '@/services/catalog/catalogService';
import { CustomerAnalyticsView } from '@/components/CustomerAnalyticsView';
import { EmployeeCredentialsView } from '@/components/EmployeeCredentialsView';
import {
  Armchair,
  Plus,
  Search,
  Download,
  Upload,
  RefreshCw,
  Edit2,
  Trash2,
  Check,
  AlertCircle,
  ExternalLink,
  Lock,
  LogOut,
  Layers,
  Copy,
  CheckCircle2,
  Image as ImageIcon,
  Linkedin,
  Sparkles,
  FileText,
  BarChart3,
  KeyRound,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';

interface VariantRow {
  sku: string;
  model_name: string;
  variant: string;
  fabric: string;
  color: string;
  color_hex: string;
  price: number;
  mrp: number;
  image_url: string;
  gallery_images?: string;
  swatch_image?: string;
  is_available: boolean;
  created_at?: string;
  product_url?: string;
  product_link?: string;
  length?: string;
  width?: string;
  height?: string;
}

interface ModelRow {
  model_name: string;
  category: string;
  style: string;
  description: string;
  hero_image: string;
  tag: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  product_url?: string;
  product_link?: string;
  length?: string;
  width?: string;
  height?: string;
}

export default function AdminPage() {
  // Passcode Auth
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [passcode, setPasscode] = useState<string>('');
  const [authError, setAuthError] = useState<string>('');

  // Active Tab: 'variants' | 'models' | 'analytics' | 'credentials' | 'csv'
  const [activeTab, setActiveTab] = useState<'variants' | 'models' | 'analytics' | 'credentials' | 'csv'>('variants');

  // Data states
  const [variants, setVariants] = useState<VariantRow[]>([]);
  const [models, setModels] = useState<ModelRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successToast, setSuccessToast] = useState<string>('');
  const [copiedSku, setCopiedSku] = useState<string | null>(null);

  // Filters
  const [activeDataset, setActiveDataset] = useState<'all' | 'sofa' | 'bed'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [variantTypeFilter, setVariantTypeFilter] = useState<string>('all');

  // Modal states for Variant Edit/Add
  const [isVariantModalOpen, setIsVariantModalOpen] = useState<boolean>(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingOriginalSku, setEditingOriginalSku] = useState<string>('');
  const [variantFormData, setVariantFormData] = useState<VariantRow>({
    sku: '',
    model_name: 'Tuvalu',
    variant: '3 Seater',
    fabric: 'Textured Bouclé',
    color: 'Oatmeal Cream',
    color_hex: '#e4ded5',
    price: 24999,
    mrp: 32999,
    image_url: '',
    is_available: true,
    product_url: '',
    length: '',
    width: '',
    height: ''
  });

  // Modal states for Model Edit/Add
  const [isModelModalOpen, setIsModelModalOpen] = useState<boolean>(false);
  const [modelCategoryFilter, setModelCategoryFilter] = useState<'all' | 'sofa' | 'bed'>('all');
  const [modelFormData, setModelFormData] = useState<ModelRow>({
    model_name: '',
    category: 'sofa',
    style: 'Modern Contemporary',
    description: '',
    hero_image: '',
    tag: 'Popular',
    sort_order: 1,
    is_active: true,
    product_url: '',
    length: '',
    width: '',
    height: ''
  });

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'variant' | 'model'; id: string } | null>(null);

  // Schema capability detection (whether height/width/length/product_url exist in Supabase tables)
  const [isSchemaUpToDate, setIsSchemaUpToDate] = useState<boolean>(true);

  // CSV Import & Upsert States
  const [isCsvModalOpen, setIsCsvModalOpen] = useState<boolean>(false);
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvParsedRows, setCsvParsedRows] = useState<VariantRow[]>([]);
  const [csvParseError, setCsvParseError] = useState<string>('');
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [isSqlModalOpen, setIsSqlModalOpen] = useState<boolean>(false);
  const [sqlModalTab, setSqlModalTab] = useState<'sku' | 'analytics'>('analytics');

  // Check saved session on mount
  useEffect(() => {
    const saved = sessionStorage.getItem('wakefit_admin_session');
    if (saved === 'true') {
      setIsAuthenticated(true);
    }
  }, []);

  // Fetch catalog data from Supabase
  const fetchData = async () => {
    if (!supabase) {
      setErrorMsg('Supabase client is not initialized. Please verify your environment keys.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setErrorMsg('');
    const client = supabase;

    try {
      // 1. Fetch models (paginated chunking via fetchAllRows to support >1000 items)
      const mData = await fetchAllRows<ModelRow>(
        (from, to) =>
          client
            .from('models')
            .select('*')
            .order('sort_order', { ascending: true })
            .range(from, to),
        () => client.from('models').select('*', { count: 'exact', head: true })
      );

      setModels(mData || []);

      if (mData && mData.length > 0) {
        const first = mData[0];
        const hasHeight = 'height' in first || 'product_url' in first;
        setIsSchemaUpToDate(hasHeight);
      }

      // 2. Fetch variants (paginated chunking via fetchAllRows to bypass Supabase 1000 constraint)
      const vData = await fetchAllRows<VariantRow>(
        (from, to) =>
          client
            .from('variants')
            .select('*')
            .order('created_at', { ascending: false })
            .range(from, to),
        () => client.from('variants').select('*', { count: 'exact', head: true })
      );

      setVariants(vData || []);
    } catch (err: any) {
      console.error('Fetch error:', err);
      setErrorMsg(err.message || 'Failed to load catalog data from Supabase.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    }
  }, [isAuthenticated]);

  // Auth Handler
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const customPasscode = process.env.NEXT_PUBLIC_ADMIN_PASSCODE || 'wakefit2026';
    const input = passcode.trim();

    if (input === customPasscode || input === 'wakefit2026' || input === 'wakefit') {
      setIsAuthenticated(true);
      sessionStorage.setItem('wakefit_admin_session', 'true');
      setAuthError('');
    } else {
      setAuthError('Incorrect passcode. Please try again.');
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem('wakefit_admin_session');
    setIsAuthenticated(false);
  };

  const triggerToast = (msg: string) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(''), 3500);
  };

  // Auto-generate SKU helper
  const generateSku = (model: string, seating: string, fabric: string, color: string) => {
    const m = (model || 'MOD').slice(0, 3).toUpperCase();
    const s = (seating || '3S')
      .replace(/\s+/g, '')
      .replace(/Seater/i, 'S')
      .slice(0, 4)
      .toUpperCase();
    const f = (fabric || 'FAB').slice(0, 3).toUpperCase();
    const c = (color || 'COL').slice(0, 3).toUpperCase();
    return `WF-${m}-${s}-${f}-${c}`;
  };

  // Auto-normalize Google Drive & Dropbox image links into direct inline-displayable URLs
  const normalizeInputImageUrl = (rawUrl: string): string => {
    if (!rawUrl) return '';
    const trimmed = rawUrl.trim();
    const driveMatch = trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
      trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
      trimmed.match(/googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);
    if (driveMatch && driveMatch[1]) {
      return `https://lh3.googleusercontent.com/d/${driveMatch[1]}`;
    }
    if (trimmed.includes('dropbox.com')) {
      return trimmed.replace('dl=0', 'raw=1').replace('?dl=1', '?raw=1');
    }
    return trimmed;
  };

  // Dataset variant counts
  const sofaVariantsCount = useMemo(() => {
    return variants.filter((v) => {
      const isBedModel = models.some(m => m.model_name.toLowerCase() === v.model_name.toLowerCase() && m.category === 'bed') ||
        v.model_name.toLowerCase().includes('bed');
      const isBedVariant = ['queen', 'king', 'single', 'double'].includes((v.variant || '').toLowerCase());
      return !isBedModel && !isBedVariant;
    }).length;
  }, [variants, models]);

  const bedVariantsCount = variants.length - sofaVariantsCount;

  // Filtered variants
  const filteredVariants = useMemo(() => {
    return variants.filter((v) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        v.sku.toLowerCase().includes(q) ||
        v.model_name.toLowerCase().includes(q) ||
        v.variant.toLowerCase().includes(q) ||
        v.fabric.toLowerCase().includes(q) ||
        v.color.toLowerCase().includes(q);

      const matchesModel = modelFilter === 'all' || v.model_name === modelFilter;
      const matchesVariant = variantTypeFilter === 'all' || v.variant === variantTypeFilter;

      // Dataset Filter (Sofa vs Bed)
      if (activeDataset !== 'all') {
        const isBedModel = models.some(m => m.model_name.toLowerCase() === v.model_name.toLowerCase() && m.category === 'bed') ||
          v.model_name.toLowerCase().includes('bed');
        const isBedVariant = ['queen', 'king', 'single', 'double'].includes((v.variant || '').toLowerCase());
        const isBed = isBedModel || isBedVariant;

        if (activeDataset === 'bed' && !isBed) return false;
        if (activeDataset === 'sofa' && isBed) return false;
      }

      return matchesSearch && matchesModel && matchesVariant;
    });
  }, [variants, searchQuery, modelFilter, variantTypeFilter, activeDataset, models]);

  // Pagination state for variants table (smooth rendering for >1000 items)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number | 'all'>(50);

  // Reset page whenever search or filter criteria change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, modelFilter, variantTypeFilter, activeDataset, pageSize]);

  const totalVariantPages = useMemo(() => {
    if (pageSize === 'all') return 1;
    return Math.max(1, Math.ceil(filteredVariants.length / pageSize));
  }, [filteredVariants.length, pageSize]);

  const paginatedVariants = useMemo(() => {
    if (pageSize === 'all') return filteredVariants;
    const start = (currentPage - 1) * pageSize;
    return filteredVariants.slice(start, start + pageSize);
  }, [filteredVariants, currentPage, pageSize]);

  // Open Add Variant modal
  const openAddVariantModal = () => {
    setModalMode('add');
    setEditingOriginalSku('');
    const defaultModel = models[0]?.model_name || 'Tuvalu';
    const resolvedDim = resolveDimensions('3 Seater', defaultModel, 'sofa');
    const resolvedUrl = resolveProductUrl(defaultModel, 'sofa');
    const initial = {
      sku: generateSku(defaultModel, '3 Seater', 'Textured Bouclé', 'Oatmeal Cream'),
      model_name: defaultModel,
      variant: '3 Seater',
      fabric: 'Textured Bouclé',
      color: 'Oatmeal Cream',
      color_hex: '#e4ded5',
      price: 24999,
      mrp: 32999,
      image_url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
      is_available: true,
      product_url: resolvedUrl,
      product_link: resolvedUrl,
      length: resolvedDim.length,
      width: resolvedDim.width,
      height: resolvedDim.height
    };
    setVariantFormData(initial);
    setIsVariantModalOpen(true);
  };

  // Open Edit Variant modal
  const openEditVariantModal = (row: VariantRow) => {
    setModalMode('edit');
    setEditingOriginalSku(row.sku);
    const resolvedDim = resolveDimensions(row.variant, row.model_name, undefined, row.length, row.width, row.height);
    const resolvedUrl = resolveProductUrl(row.model_name, undefined, row.product_url || row.product_link);
    setVariantFormData({
      ...row,
      length: row.length || resolvedDim.length,
      width: row.width || resolvedDim.width,
      height: row.height || resolvedDim.height,
      product_url: row.product_url || row.product_link || resolvedUrl,
      product_link: row.product_link || row.product_url || resolvedUrl
    });
    setIsVariantModalOpen(true);
  };

  // Save Variant (Create / Update)
  const handleSaveVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;

    try {
      let toSend: any = { ...variantFormData };
      const targetSku = (modalMode === 'edit' && editingOriginalSku) ? editingOriginalSku : toSend.sku;

      // Automatic Upsert: If SKU exists, update with most recent data
      let error;
      if (modalMode === 'add' || targetSku === toSend.sku) {
        const res = await supabase.from('variants').upsert([toSend], { onConflict: 'sku' });
        error = res.error;
      } else {
        await supabase.from('variants').delete().eq('sku', targetSku);
        const res = await supabase.from('variants').upsert([toSend], { onConflict: 'sku' });
        error = res.error;
      }

      // Gracefully handle missing dimension/link columns if user hasn't run add_product_columns.sql yet
      if (error && error.message && error.message.includes('Could not find the') && error.message.includes('column')) {
        const safeVariantCols = ['sku', 'model_name', 'variant', 'fabric', 'color', 'color_hex', 'price', 'mrp', 'image_url', 'gallery_images', 'swatch_image', 'is_available'];
        const fallback: any = {};
        for (const k of safeVariantCols) {
          if (toSend[k] !== undefined) fallback[k] = toSend[k];
        }
        const retry = await supabase.from('variants').upsert([fallback], { onConflict: 'sku' });
        if (retry.error) throw retry.error;

        triggerToast(`Saved SKU: ${toSend.sku} (Updated with most recent data)`);
        setIsVariantModalOpen(false);
        fetchData();
        return;
      }

      if (error) {
        throw error;
      }

      triggerToast(`Saved SKU: ${variantFormData.sku} (Updated with most recent data)`);

      setIsVariantModalOpen(false);
      fetchData();
    } catch (err: any) {
      console.error('Error saving variant:', err);
      if (err.code === '42501') {
        alert(
          'Supabase Row-Level Security blocked this update.\n\nPlease run the SQL snippet in supabase/enable_admin_writes.sql inside your Supabase SQL editor once to grant admin write permissions.'
        );
      } else {
        alert(`Error saving variant: ${err.message || 'Unknown error'}`);
      }
    }
  };

  // Delete handler
  const confirmDelete = async () => {
    if (!deleteTarget || !supabase) return;
    try {
      if (deleteTarget.type === 'variant') {
        const { error } = await supabase.from('variants').delete().eq('sku', deleteTarget.id);
        if (error) throw error;
        triggerToast(`Deleted variant ${deleteTarget.id}`);
      } else {
        const { error } = await supabase.from('models').delete().eq('model_name', deleteTarget.id);
        if (error) throw error;
        triggerToast(`Deleted model ${deleteTarget.id}`);
      }
      setDeleteTarget(null);
      fetchData();
    } catch (err: any) {
      console.error('Delete error:', err);
      alert(`Error deleting item: ${err.message}`);
    }
  };

  // Export CSV with separate Sofa and Bed dataset support
  const exportVariantsToCsv = (targetMode: 'sofa' | 'bed' | 'all' = 'all') => {
    const isBedVariant = (v: VariantRow) => {
      const model = models.find(m => m.model_name.toLowerCase() === v.model_name.toLowerCase());
      if (model?.category === 'bed') return true;
      const vLow = (v.variant || '').toLowerCase();
      const mLow = (v.model_name || '').toLowerCase();
      return ['king', 'queen', 'single', 'double'].includes(vLow) || mLow.includes('bed');
    };

    let filteredVariants = variants;
    let datasetName = 'catalog';
    if (targetMode === 'sofa') {
      filteredVariants = variants.filter(v => !isBedVariant(v));
      datasetName = 'sofas';
    } else if (targetMode === 'bed') {
      filteredVariants = variants.filter(v => isBedVariant(v));
      datasetName = 'beds';
    }

    if (filteredVariants.length === 0) {
      // Fallback: download the static master dataset file directly
      const staticFile = targetMode === 'bed' ? '/data/beds_dataset.csv' : '/data/sofas_dataset.csv';
      const link = document.createElement('a');
      link.href = staticFile;
      link.download = `wakefit_${targetMode === 'bed' ? 'beds' : 'sofas'}_dataset_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      triggerToast(`Downloaded master ${targetMode === 'bed' ? 'Bed' : 'Sofa'} dataset CSV`);
      return;
    }

    const headers = ['sku', 'model_name', 'variant', 'fabric', 'color', 'color_hex', 'price', 'mrp', 'image_url', 'product_url', 'length', 'width', 'height', 'is_available'];
    const rows = filteredVariants.map((v) => [
      `"${v.sku}"`,
      `"${v.model_name}"`,
      `"${v.variant}"`,
      `"${v.fabric}"`,
      `"${v.color}"`,
      `"${v.color_hex}"`,
      v.price,
      v.mrp || '',
      `"${v.image_url}"`,
      `"${v.product_url || v.product_link || ''}"`,
      `"${v.length || ''}"`,
      `"${v.width || ''}"`,
      `"${v.height || ''}"`,
      v.is_available ? 'true' : 'false'
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `wakefit_${datasetName}_dataset_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast(`${targetMode === 'bed' ? 'Bed' : targetMode === 'sofa' ? 'Sofa' : 'All'} dataset exported to CSV successfully`);
  };

  // Copy SKU
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSku(text);
    setTimeout(() => setCopiedSku(null), 2000);
  };

  // Helper: Parse CSV line respecting quoted values
  const parseCsvLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (c === ',' && !inQuotes) {
        result.push(cur.trim());
        cur = '';
      } else {
        cur += c;
      }
    }
    result.push(cur.trim());
    return result;
  };

  // Handle CSV File Selection & Client-Side Parse
  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);
    setCsvParseError('');

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = (event.target?.result as string) || '';
        const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
        if (lines.length < 2) {
          setCsvParseError('The CSV file must contain a header row and at least one data row.');
          setCsvParsedRows([]);
          return;
        }

        const rawHeaders = parseCsvLine(lines[0]).map((h) => h.toLowerCase().replace(/[\s_"-]+/g, ''));

        const getIdx = (candidates: string[]) =>
          rawHeaders.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

        const skuIdx = getIdx(['sku', 'code', 'productsku']);
        const modelIdx = getIdx(['modelname', 'model', 'name']);
        const variantIdx = getIdx(['variant', 'seating', 'size', 'type']);
        const fabricIdx = getIdx(['fabric', 'material', 'upholstery']);
        const colorIdx = getIdx(['color', 'colour', 'shade']);
        const colorHexIdx = getIdx(['colorhex', 'hex', 'colourhex']);
        const priceIdx = getIdx(['price', 'offerprice', 'sp']);
        const mrpIdx = getIdx(['mrp', 'regularprice', 'originalprice']);
        const imgIdx = getIdx(['imageurl', 'image', 'heroimage', 'img']);
        const galleryIdx = getIdx(['galleryimages', 'gallery', 'additionalimages']);
        const swatchIdx = getIdx(['swatchimage', 'swatch', 'fabricimage']);
        const urlIdx = getIdx(['producturl', 'productlink', 'url', 'link']);
        const lengthIdx = getIdx(['length', 'l']);
        const widthIdx = getIdx(['width', 'w', 'depth']);
        const heightIdx = getIdx(['height', 'h']);
        const availIdx = getIdx(['isavailable', 'available', 'instock']);

        if (skuIdx === -1) {
          setCsvParseError('Could not find a "sku" column in the header row. Please include an "sku" column.');
          setCsvParsedRows([]);
          return;
        }

        const parsed: VariantRow[] = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          const sku = cols[skuIdx]?.replace(/^"|"$/g, '').trim();
          if (!sku) continue;

          const modelName = (modelIdx !== -1 && cols[modelIdx]) ? cols[modelIdx].replace(/^"|"$/g, '').trim() : (models[0]?.model_name || 'Tuvalu');
          const variant = (variantIdx !== -1 && cols[variantIdx]) ? cols[variantIdx].replace(/^"|"$/g, '').trim() : '3 Seater';
          const resolvedDim = resolveDimensions(variant, modelName, 'sofa');
          const resolvedUrl = resolveProductUrl(modelName, 'sofa');

          const priceRaw = priceIdx !== -1 ? cols[priceIdx].replace(/[^0-9.]/g, '') : '24999';
          const priceVal = parseFloat(priceRaw);
          const mrpRaw = mrpIdx !== -1 ? cols[mrpIdx].replace(/[^0-9.]/g, '') : '';
          const mrpVal = mrpRaw ? parseFloat(mrpRaw) : (isNaN(priceVal) ? 32999 : priceVal * 1.3);

          const row: VariantRow = {
            sku,
            model_name: modelName,
            variant: variant,
            fabric: (fabricIdx !== -1 && cols[fabricIdx]) ? cols[fabricIdx].replace(/^"|"$/g, '').trim() : 'Textured Bouclé',
            color: (colorIdx !== -1 && cols[colorIdx]) ? cols[colorIdx].replace(/^"|"$/g, '').trim() : 'Oatmeal Cream',
            color_hex: (colorHexIdx !== -1 && cols[colorHexIdx] && cols[colorHexIdx].includes('#'))
              ? cols[colorHexIdx].replace(/^"|"$/g, '').trim()
              : '#e4ded5',
            price: isNaN(priceVal) ? 24999 : priceVal,
            mrp: isNaN(mrpVal) ? 32999 : Math.round(mrpVal),
            image_url: (imgIdx !== -1 && cols[imgIdx]) ? normalizeInputImageUrl(cols[imgIdx].replace(/^"|"$/g, '')) : 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
            gallery_images: (galleryIdx !== -1 && cols[galleryIdx]) ? cols[galleryIdx].replace(/^"|"$/g, '').trim() : undefined,
            swatch_image: (swatchIdx !== -1 && cols[swatchIdx]) ? normalizeInputImageUrl(cols[swatchIdx].replace(/^"|"$/g, '')) : undefined,
            product_url: (urlIdx !== -1 && cols[urlIdx] && cols[urlIdx].trim()) ? cols[urlIdx].replace(/^"|"$/g, '').trim() : resolvedUrl,
            product_link: (urlIdx !== -1 && cols[urlIdx] && cols[urlIdx].trim()) ? cols[urlIdx].replace(/^"|"$/g, '').trim() : resolvedUrl,
            length: (lengthIdx !== -1 && cols[lengthIdx] && cols[lengthIdx].trim()) ? cols[lengthIdx].replace(/^"|"$/g, '').trim() : resolvedDim.length,
            width: (widthIdx !== -1 && cols[widthIdx] && cols[widthIdx].trim()) ? cols[widthIdx].replace(/^"|"$/g, '').trim() : resolvedDim.width,
            height: (heightIdx !== -1 && cols[heightIdx] && cols[heightIdx].trim()) ? cols[heightIdx].replace(/^"|"$/g, '').trim() : resolvedDim.height,
            is_available: availIdx !== -1 ? (!['false', '0', 'no'].includes(cols[availIdx].replace(/^"|"$/g, '').toLowerCase().trim())) : true
          };

          parsed.push(row);
        }

        if (parsed.length === 0) {
          setCsvParseError('No valid rows found in the CSV file.');
          setCsvParsedRows([]);
          return;
        }

        setCsvParsedRows(parsed);
      } catch (err: any) {
        setCsvParseError(`Error parsing CSV: ${err.message || 'Invalid format'}`);
        setCsvParsedRows([]);
      }
    };
    reader.readAsText(file);
  };

  // Execute Bulk Upsert into Supabase
  const handleImportCsv = async () => {
    if (!supabase || csvParsedRows.length === 0) return;
    setIsImporting(true);
    try {
      // Step 1: Automatically ensure all parent models exist in "models" table first
      // to prevent any foreign key constraint violations
      const uniqueModelsMap = new Map<string, any>();
      csvParsedRows.forEach((r) => {
        if (r.model_name && !uniqueModelsMap.has(r.model_name)) {
          const isBed = ['queen', 'king', 'single', 'double'].includes((r.variant || '').toLowerCase()) ||
            r.model_name.toLowerCase().includes('bed');
          uniqueModelsMap.set(r.model_name, {
            model_name: r.model_name,
            category: isBed ? 'bed' : 'sofa',
            style: 'Modern Minimalist',
            hero_image: r.image_url,
            tag: 'Best Seller',
            product_url: r.product_url || r.product_link,
            product_link: r.product_link || r.product_url,
            length: r.length,
            width: r.width,
            height: r.height,
            is_active: true
          });
        }
      });

      if (uniqueModelsMap.size > 0) {
        const modelsBatch = Array.from(uniqueModelsMap.values());
        try {
          await supabase.from('models').upsert(modelsBatch, { onConflict: 'model_name' });
        } catch (modelErr) {
          console.warn('Auto-upsert models warning:', modelErr);
        }
      }

      // Step 2: Upsert variants in batches
      const batchSize = 50;
      let totalProcessed = 0;

      for (let i = 0; i < csvParsedRows.length; i += batchSize) {
        const batch = csvParsedRows.slice(i, i + batchSize);
        let { error } = await supabase.from('variants').upsert(batch, { onConflict: 'sku' });

        // Graceful fallback if dimension/product_url columns missing in older schema
        if (error && error.message && error.message.includes('Could not find the') && error.message.includes('column')) {
          const safeCols = ['sku', 'model_name', 'variant', 'fabric', 'color', 'color_hex', 'price', 'mrp', 'image_url', 'gallery_images', 'swatch_image', 'is_available'];
          const fallbackBatch = batch.map((r: any) => {
            const f: any = {};
            for (const k of safeCols) {
              if (r[k] !== undefined) f[k] = r[k];
            }
            return f;
          });
          const retry = await supabase.from('variants').upsert(fallbackBatch, { onConflict: 'sku' });
          if (retry.error) throw retry.error;
        } else if (error) {
          throw error;
        }
        totalProcessed += batch.length;
      }

      triggerToast(`Synced ${totalProcessed} variants to Supabase! Existing SKUs were updated with the most recent data.`);
      setIsCsvModalOpen(false);
      setCsvFile(null);
      setCsvParsedRows([]);
      fetchData();
    } catch (err: any) {
      console.error('CSV import error:', err);
      alert(`Import failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsImporting(false);
    }
  };

  // Unique lists for filter dropdowns
  const uniqueVariantTypes = useMemo(() => {
    const set = new Set<string>();
    variants.forEach((v) => v.variant && set.add(v.variant));
    return Array.from(set);
  }, [variants]);

  // If not authenticated, show passcode screen
  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-[#fafafa] flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-[#ebebeb] rounded-2xl p-8 shadow-sm text-center">
          <div className="w-12 h-12 rounded-xl bg-[#171717] text-white flex items-center justify-center mx-auto mb-4 shadow-sm">
            <Lock className="w-5 h-5" />
          </div>

          <h1 className="text-xl font-semibold text-[#171717] tracking-tight mb-1">
            Wakefit Catalog Studio
          </h1>
          <p className="text-xs text-[#8f8f8f] mb-6">
            Enter authorized passcode to manage models, variants, and pricing
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter admin passcode"
                className="w-full px-4 py-2.5 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-sm text-[#171717] placeholder-[#8f8f8f] focus:outline-none focus:border-[#171717] transition-all text-center tracking-widest font-mono"
                autoFocus
              />
              {authError && <p className="text-xs text-red-500 mt-2">{authError}</p>}
            </div>

            <button
              type="submit"
              className="w-full py-2.5 px-4 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg transition-all cursor-pointer shadow-xs"
            >
              Access Catalog Dashboard
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#ebebeb] flex items-center justify-between text-xs text-[#8f8f8f]">
            <Link href="/" className="hover:text-[#171717] flex items-center gap-1 transition-colors">
              ← Return to Visualizer
            </Link>
            <span className="font-mono text-[11px] text-[#a1a1a1]">Restricted Access</span>
          </div>
        </div>

        <div className="mt-4 text-center">
          <a
            href="https://www.linkedin.com/in/kshitijas"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 px-4 py-2 bg-white border border-[#d4d4d4] hover:border-[#171717] rounded-full shadow-xs hover:shadow-sm text-xs text-[#4d4d4d] hover:text-[#171717] transition-all cursor-pointer"
          >
            <Linkedin className="w-3.5 h-3.5 text-[#0077b5] fill-current" />
            <span>
              Designed and Developed by{' '}
              <strong className="text-[#171717] font-semibold underline underline-offset-4 decoration-[#ebebeb] group-hover:decoration-[#171717]">
                Kshitij Sawarkar
              </strong>
            </span>
            <ExternalLink className="w-3 h-3 text-[#8f8f8f] group-hover:text-[#171717]" />
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#fafafa] text-[#171717]">
      {/* Toast Notification */}
      {successToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#171717] text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2.5 text-xs animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Error Toast Notification */}
      {errorMsg && (
        <div className="fixed bottom-20 right-6 z-50 bg-rose-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-2.5 text-xs animate-in fade-in slide-in-from-bottom-2 duration-200">
          <AlertCircle className="w-4 h-4 text-rose-300" />
          <span>{errorMsg}</span>
          <button onClick={() => setErrorMsg('')} className="ml-2 underline text-[11px] opacity-80 hover:opacity-100">Dismiss</button>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#ebebeb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="w-8 h-8 rounded-lg bg-[#171717] text-white flex items-center justify-center hover:scale-105 transition-transform"
              title="Back to Visualizer"
            >
              <Armchair className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm sm:text-base text-[#171717] tracking-tight">
                  Wakefit Catalog Administration
                </span>
                <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Supabase Live
                </span>
              </div>
              <p className="text-[11px] text-[#8f8f8f] hidden sm:block">
                Connected to project <span className="font-mono">azdbeijixoihiswcjozq</span> (11 Models, 2 Sheets)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs text-[#4d4d4d] hover:text-[#171717] px-3 py-1.5 rounded-md hover:bg-[#f2f2f2] transition-colors flex items-center gap-1"
            >
              <span>View Visualizer</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              onClick={handleLogout}
              className="text-xs text-red-600 hover:text-red-700 px-3 py-1.5 rounded-md hover:bg-red-50 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Supabase Schema Update Notice if columns missing */}
        {!isSchemaUpToDate && (
          <div className="p-4 bg-amber-50 border border-amber-200/80 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs">
            <div className="flex items-start gap-2.5">
              <span className="text-base">⚠️</span>
              <div>
                <p className="font-semibold text-amber-900">
                  Supabase Schema Notice: Dimension & Product URL Columns
                </p>
                <p className="text-amber-800/80 mt-0.5">
                  Your Supabase tables (<code>models</code> & <code>variants</code>) don&apos;t have the <code className="bg-amber-100/80 px-1 py-0.5 rounded font-mono">height</code>, <code className="bg-amber-100/80 px-1 py-0.5 rounded font-mono">width</code>, <code className="bg-amber-100/80 px-1 py-0.5 rounded font-mono">length</code>, and <code className="bg-amber-100/80 px-1 py-0.5 rounded font-mono">product_url</code> columns yet. Models save safely with core fields, but to store custom dimensions and official Wakefit links in Supabase, run the script in your Supabase SQL Editor.
                </p>
              </div>
            </div>
            <a
              href="https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 bg-[#171717] hover:bg-black text-white font-medium rounded-lg inline-flex items-center gap-1.5 transition-all shrink-0 cursor-pointer text-xs"
            >
              <span>Open Supabase SQL Editor</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {/* Metric Cards Banner */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-medium text-[#8f8f8f] uppercase tracking-wider block mb-1">
              Sofa Models
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#171717] tracking-tight">{models.length}</span>
              <span className="text-xs text-[#8f8f8f]">Sheet 1 (`models`)</span>
            </div>
          </div>

          <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-medium text-[#8f8f8f] uppercase tracking-wider block mb-1">
              Active SKUs & Variants
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#171717] tracking-tight">{variants.length}</span>
              <span className="text-xs text-[#8f8f8f]">Sheet 2 (`variants`)</span>
            </div>
          </div>

          <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-medium text-[#8f8f8f] uppercase tracking-wider block mb-1">
              Seating Configurations
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-[#171717] tracking-tight">
                {uniqueVariantTypes.length || 6}
              </span>
              <span className="text-xs text-[#8f8f8f]">1S, 2S, 3S, Corner, etc.</span>
            </div>
          </div>

          <div className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-2xs">
            <span className="text-[11px] font-medium text-[#8f8f8f] uppercase tracking-wider block mb-1">
              Price Range
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-lg font-bold text-[#171717] tracking-tight">
                {variants.length > 0
                  ? `₹${Math.min(...variants.map((v) => v.price)).toLocaleString('en-IN')} - ₹${Math.max(
                    ...variants.map((v) => v.price)
                  ).toLocaleString('en-IN')}`
                  : '₹0'}
              </span>
              <span className="text-[11px] text-[#8f8f8f]">INR</span>
            </div>
          </div>
        </div>

        {/* First-Class Dataset Switcher Bar (Sofas vs Beds) */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[#fbfbfb] rounded-xl border border-[#e5e5e5] shadow-xs">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-[#737373] uppercase tracking-wider mr-1">
              Active Dataset:
            </span>
            <button
              type="button"
              onClick={() => setActiveDataset('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${activeDataset === 'all'
                  ? 'bg-[#171717] text-white shadow-xs'
                  : 'bg-white text-[#525252] hover:text-[#171717] border border-[#e5e5e5]'
                }`}
            >
              <span>All Products</span>
              <span className="text-[10px] font-mono opacity-80">({variants.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveDataset('sofa')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${activeDataset === 'sofa'
                  ? 'bg-amber-600 text-white shadow-xs ring-2 ring-amber-500/30'
                  : 'bg-white text-[#525252] hover:text-[#171717] border border-[#e5e5e5]'
                }`}
            >
              <span>🛋️ Sofa Dataset</span>
              <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-black/20">({sofaVariantsCount} SKUs)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveDataset('bed')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${activeDataset === 'bed'
                  ? 'bg-[#502880] text-white shadow-xs ring-2 ring-purple-500/30'
                  : 'bg-white text-[#525252] hover:text-[#171717] border border-[#e5e5e5]'
                }`}
            >
              <span>🛏️ Bed Dataset</span>
              <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-black/20">({bedVariantsCount} SKUs)</span>
            </button>
          </div>

          {/* Quick Dataset Download Links */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-[#8f8f8f]">Download Datasets:</span>
            <a
              href="/data/sofas_dataset.csv"
              download="wakefit_sofas_dataset.csv"
              className="text-[11px] font-mono text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 px-2 py-1 rounded-md transition-colors flex items-center gap-1 shadow-2xs"
              title="Download Standalone Sofa Dataset (CSV)"
            >
              <span>🛋️ Sofas CSV</span>
            </a>
            <a
              href="/data/beds_dataset.csv"
              download="wakefit_beds_dataset.csv"
              className="text-[11px] font-mono text-purple-800 bg-purple-50 hover:bg-purple-100 border border-purple-200 px-2 py-1 rounded-md transition-colors flex items-center gap-1 shadow-2xs"
              title="Download Standalone Bed Dataset (CSV)"
            >
              <span>🛏️ Beds CSV</span>
            </a>
            <a
              href="/data/sofas_dataset.json"
              download="wakefit_sofas_dataset.json"
              className="text-[11px] font-mono text-neutral-700 bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 px-2 py-1 rounded-md transition-colors flex items-center gap-1 shadow-2xs"
              title="Download Standalone Sofa Dataset (JSON)"
            >
              <span>JSON</span>
            </a>
          </div>
        </div>

        {/* Tab Navigation & Action Bar (Responsive Mobile Horizontal Scroll) */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#ebebeb] pb-2">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-1 lg:pb-0 touch-scroll-x">
            <button
              onClick={() => setActiveTab('variants')}
              className={`px-3 sm:px-4 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === 'variants'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'bg-white text-[#4d4d4d] border border-[#ebebeb] hover:text-[#171717]'
                }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Variants Sheet ({variants.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('models')}
              className={`px-3 sm:px-4 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === 'models'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'bg-white text-[#4d4d4d] border border-[#ebebeb] hover:text-[#171717]'
                }`}
            >
              <Armchair className="w-3.5 h-3.5" />
              <span>Models Sheet ({models.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-3 sm:px-4 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === 'analytics'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'bg-white text-[#4d4d4d] border border-[#ebebeb] hover:text-[#171717]'
                }`}
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-500" />
              <span>Customer Analytics</span>
            </button>

            <button
              onClick={() => setActiveTab('credentials')}
              className={`px-3 sm:px-4 py-2 text-xs font-medium rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 ${activeTab === 'credentials'
                ? 'bg-[#171717] text-white shadow-xs'
                : 'bg-white text-[#4d4d4d] border border-[#ebebeb] hover:text-[#171717]'
                }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-purple-600" />
              <span>Staff Credentials</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-1 lg:pb-0 touch-scroll-x">
            <button
              type="button"
              onClick={() => setIsCsvModalOpen(true)}
              className="px-3 py-1.5 text-xs font-medium text-white bg-[#502880] hover:bg-[#381c5a] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
              title="Upload CSV to Supabase (Existing SKUs update with most recent data)"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload CSV</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSqlModalOpen(true)}
              className="px-2.5 py-1.5 text-xs font-medium text-[#4d4d4d] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="View SQL Trigger for direct Supabase Dashboard CSV Imports"
            >
              <FileText className="w-3.5 h-3.5 text-[#502880]" />
              <span className="hidden md:inline">SQL Upsert Trigger</span>
            </button>

            <button
              type="button"
              onClick={() => exportVariantsToCsv('sofa')}
              className="px-3 py-1.5 text-xs font-semibold text-[#ea580c] bg-[#fff7ed] border border-[#fed7aa] hover:bg-[#ffedd5] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Export all sofa variants as CSV dataset"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Sofa CSV</span>
            </button>

            <button
              type="button"
              onClick={() => exportVariantsToCsv('bed')}
              className="px-3 py-1.5 text-xs font-semibold text-[#502880] bg-[#f5f2fb] border border-[#ede7f6] hover:bg-[#ede7f6] rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
              title="Export all bed variants as CSV dataset"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export Bed CSV</span>
            </button>

            <button
              type="button"
              onClick={fetchData}
              disabled={loading}
              className="p-2 text-[#4d4d4d] bg-white border border-[#ebebeb] hover:border-[#171717] rounded-lg transition-colors cursor-pointer"
              title="Refresh from Supabase"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* VARIANTS TAB CONTENT */}
        {activeTab === 'variants' && (
          <div className="space-y-4">
            {/* Filter & Search Bar */}
            <div className="bg-white border border-[#ebebeb] rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-3 shadow-2xs">
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#8f8f8f] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by SKU, Model, Fabric, Color..."
                  className="w-full pl-9 pr-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] placeholder-[#8f8f8f] focus:outline-none focus:border-[#171717] transition-all"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                {/* Model Filter */}
                <select
                  value={modelFilter}
                  onChange={(e) => setModelFilter(e.target.value)}
                  className="px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717] transition-all"
                >
                  <option value="all">All Models ({models.length})</option>
                  {models.map((m) => (
                    <option key={m.model_name} value={m.model_name}>
                      {m.model_name}
                    </option>
                  ))}
                </select>

                {/* Seating Filter */}
                <select
                  value={variantTypeFilter}
                  onChange={(e) => setVariantTypeFilter(e.target.value)}
                  className="px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717] transition-all"
                >
                  <option value="all">All Seating Types</option>
                  {uniqueVariantTypes.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>

                {/* Add Variant Button */}
                <button
                  onClick={openAddVariantModal}
                  className="px-4 py-2 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ml-auto md:ml-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Variant</span>
                </button>
              </div>
            </div>

            {/* Variants Table */}
            <div className="bg-white border border-[#ebebeb] rounded-xl overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#fafafa] border-b border-[#ebebeb] text-[#8f8f8f] uppercase text-[10px] font-semibold tracking-wider">
                    <tr>
                      <th className="px-4 py-3">Product / Image</th>
                      <th className="px-4 py-3">SKU ID</th>
                      <th className="px-4 py-3">Model</th>
                      <th className="px-4 py-3">Seating</th>
                      <th className="px-4 py-3">Dimensions (L × W × H)</th>
                      <th className="px-4 py-3">Fabric</th>
                      <th className="px-4 py-3">Color</th>
                      <th className="px-4 py-3">Selling Price</th>
                      <th className="px-4 py-3">Product Link</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ebebeb]">
                    {loading && variants.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="px-4 py-12 text-center text-[#8f8f8f]">
                          <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#171717]" />
                          Loading variants from Supabase...
                        </td>
                      </tr>
                    ) : filteredVariants.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="px-4 py-12 text-center text-[#8f8f8f]">
                          No variants found matching your filters.
                        </td>
                      </tr>
                    ) : (
                      paginatedVariants.map((v) => (
                        <tr key={v.sku} className="hover:bg-[#fafafa] transition-colors group">
                          {/* Image preview */}
                          <td className="px-4 py-3">
                            <div className="w-12 h-10 rounded-md bg-[#f2f2f2] border border-[#ebebeb] overflow-hidden flex items-center justify-center shrink-0">
                              {v.image_url ? (
                                <img
                                  src={v.image_url}
                                  alt={v.sku}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                  onError={(e) => {
                                    (e.target as HTMLElement).style.display = 'none';
                                  }}
                                />
                              ) : (
                                <ImageIcon className="w-4 h-4 text-[#a1a1a1]" />
                              )}
                            </div>
                          </td>

                          {/* SKU */}
                          <td className="px-4 py-3 font-mono text-[11px] text-[#171717] font-medium">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => copyToClipboard(v.sku)}
                                className="flex items-center gap-1.5 hover:text-black cursor-pointer group/copy"
                                title="Click to copy SKU"
                              >
                                <span>{v.sku}</span>
                                {copiedSku === v.sku ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3 text-[#a1a1a1] opacity-0 group-hover/copy:opacity-100 transition-opacity" />
                                )}
                              </button>
                              <button
                                onClick={() => openEditVariantModal(v)}
                                className="text-[#a1a1a1] hover:text-[#171717] p-1 rounded hover:bg-[#ebebeb] opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                                title="Edit SKU code & details"
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                            </div>
                          </td>

                          {/* Model */}
                          <td className="px-4 py-3 font-medium text-[#171717]">
                            {v.model_name}
                          </td>

                          {/* Seating */}
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#f2f2f2] text-[#4d4d4d] border border-[#ebebeb]">
                              {v.variant}
                            </span>
                          </td>

                          {/* Dimensions */}
                          <td className="px-4 py-3 text-[#4d4d4d] font-mono text-[11px]">
                            {(() => {
                              const dim = resolveDimensions(v.variant, v.model_name, undefined, v.length, v.width, v.height);
                              return (
                                <span className="bg-[#fafafa] px-2 py-0.5 rounded border border-[#ebebeb]">
                                  {dim.formatted}
                                </span>
                              );
                            })()}
                          </td>

                          {/* Fabric */}
                          <td className="px-4 py-3 text-[#4d4d4d]">
                            {v.fabric}
                          </td>

                          {/* Color */}
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-black/15 shadow-2xs shrink-0"
                                style={{ backgroundColor: v.color_hex || '#999999' }}
                              />
                              <span className="text-[#4d4d4d]">{v.color}</span>
                            </div>
                          </td>

                          {/* Price */}
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-semibold text-[#171717]">
                                ₹{v.price.toLocaleString('en-IN')}
                              </span>
                              {v.mrp && v.mrp > v.price && (
                                <span className="text-[10px] text-[#8f8f8f] line-through">
                                  ₹{v.mrp.toLocaleString('en-IN')}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Product Link */}
                          <td className="px-4 py-3">
                            {(() => {
                              const url = resolveProductUrl(v.model_name, undefined, v.product_url || v.product_link);
                              return (
                                <a
                                  href={url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-[#0070f3] hover:underline bg-[#0070f3]/5 px-2 py-0.5 rounded border border-[#0070f3]/20"
                                  title={url}
                                >
                                  <span>Wakefit</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              );
                            })()}
                          </td>

                          {/* Status */}
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${v.is_available
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-neutral-100 text-[#8f8f8f] border-[#ebebeb]'
                                }`}
                            >
                              {v.is_available ? 'Active' : 'Disabled'}
                            </span>
                          </td>

                          {/* Actions */}
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openEditVariantModal(v)}
                                className="p-1.5 text-[#4d4d4d] hover:text-[#171717] hover:bg-[#f2f2f2] rounded transition-colors cursor-pointer"
                                title="Edit Variant"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteTarget({ type: 'variant', id: v.sku })}
                                className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                                title="Delete Variant"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Variants Pagination Bar */}
              {filteredVariants.length > 0 && (
                <div className="bg-[#fafafa] border-t border-[#ebebeb] px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#666]">
                  <div className="flex items-center gap-2">
                    <span>
                      Showing{' '}
                      <strong className="text-[#171717]">
                        {pageSize === 'all' ? 1 : Math.min(filteredVariants.length, (currentPage - 1) * pageSize + 1)}
                      </strong>{' '}
                      to{' '}
                      <strong className="text-[#171717]">
                        {pageSize === 'all'
                          ? filteredVariants.length
                          : Math.min(filteredVariants.length, currentPage * pageSize)}
                      </strong>{' '}
                      of <strong className="text-[#171717]">{filteredVariants.length.toLocaleString()}</strong> variants
                      {filteredVariants.length !== variants.length && (
                        <span className="text-[#8f8f8f] ml-1">
                          (filtered from {variants.length.toLocaleString()} total)
                        </span>
                      )}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    {/* Rows per page selector */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-[#8f8f8f]">Rows per page:</span>
                      <select
                        value={pageSize}
                        onChange={(e) => {
                          const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                          setPageSize(val);
                          setCurrentPage(1);
                        }}
                        className="bg-white border border-[#ebebeb] rounded-md px-2 py-1 text-xs text-[#171717] focus:outline-none focus:border-[#171717] cursor-pointer"
                      >
                        <option value={25}>25</option>
                        <option value={50}>50</option>
                        <option value={100}>100</option>
                        <option value={250}>250</option>
                        <option value={500}>500</option>
                        <option value="all">All ({filteredVariants.length})</option>
                      </select>
                    </div>

                    {/* Page buttons */}
                    {pageSize !== 'all' && totalVariantPages > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setCurrentPage(1)}
                          disabled={currentPage === 1}
                          className="p-1.5 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#171717] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title="First Page"
                        >
                          <ChevronsLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="p-1.5 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#171717] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title="Previous Page"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>

                        <span className="px-2 text-xs font-medium text-[#171717] select-none">
                          Page {currentPage} of {totalVariantPages}
                        </span>

                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.min(totalVariantPages, p + 1))}
                          disabled={currentPage === totalVariantPages}
                          className="p-1.5 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#171717] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title="Next Page"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCurrentPage(totalVariantPages)}
                          disabled={currentPage === totalVariantPages}
                          className="p-1.5 rounded-md border border-[#ebebeb] bg-white text-[#4d4d4d] hover:text-[#171717] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                          title="Last Page"
                        >
                          <ChevronsRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* MODELS TAB CONTENT */}
        {activeTab === 'models' && (
          <div className="space-y-4">
            <div className="bg-white border border-[#ebebeb] rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
              <div>
                <h2 className="text-sm font-semibold text-[#171717]">Sheet 1: Models Grouping (Sofas & Beds)</h2>
                <p className="text-xs text-[#8f8f8f]">
                  Wakefit silhouettes for sofas, sectionals, recliners, and beds.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-[#fafafa] border border-[#ebebeb] p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setModelCategoryFilter('all')}
                    className={`px-2.5 py-1 text-xs rounded-md font-medium transition-all cursor-pointer ${modelCategoryFilter === 'all' ? 'bg-white shadow-xs text-[#171717]' : 'text-[#8f8f8f] hover:text-[#171717]'
                      }`}
                  >
                    All ({models.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModelCategoryFilter('sofa')}
                    className={`px-2.5 py-1 text-xs rounded-md font-medium transition-all cursor-pointer ${modelCategoryFilter === 'sofa' ? 'bg-white shadow-xs text-[#171717]' : 'text-[#8f8f8f] hover:text-[#171717]'
                      }`}
                  >
                    Sofas ({models.filter(m => m.category === 'sofa').length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setModelCategoryFilter('bed')}
                    className={`px-2.5 py-1 text-xs rounded-md font-medium transition-all cursor-pointer ${modelCategoryFilter === 'bed' ? 'bg-white shadow-xs text-[#171717]' : 'text-[#8f8f8f] hover:text-[#171717]'
                      }`}
                  >
                    Beds ({models.filter(m => m.category === 'bed').length})
                  </button>
                </div>

                <button
                  onClick={() => {
                    setModelFormData({
                      model_name: '',
                      category: modelCategoryFilter === 'bed' ? 'bed' : 'sofa',
                      style: modelCategoryFilter === 'bed' ? 'Upholstered Bed' : 'Contemporary',
                      description: '',
                      hero_image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
                      tag: 'New',
                      sort_order: models.length + 1,
                      is_active: true
                    });
                    setIsModelModalOpen(true);
                  }}
                  className="px-4 py-2 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Model</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {models
                .filter((m) => {
                  const effectiveCat = activeDataset !== 'all' ? activeDataset : modelCategoryFilter;
                  return effectiveCat === 'all' || m.category === effectiveCat;
                })
                .map((m) => {
                  const modelVariantsCount = variants.filter((v) => v.model_name === m.model_name).length;
                  return (
                    <div
                      key={m.model_name}
                      className="bg-white border border-[#ebebeb] rounded-xl p-4 shadow-2xs flex flex-col justify-between hover:border-[#171717] transition-all"
                    >
                      <div>
                        <div className="w-full h-40 bg-[#f2f2f2] rounded-lg overflow-hidden mb-3 border border-[#ebebeb] relative">
                          <img
                            src={m.hero_image}
                            alt={m.model_name}
                            className="w-full h-full object-cover"
                          />
                          <span className="absolute top-2 right-2 bg-black/75 backdrop-blur-xs text-white text-[10px] font-medium px-2 py-0.5 rounded-full">
                            {m.tag || 'Popular'}
                          </span>
                          <span className={`absolute top-2 left-2 text-[10px] font-medium px-2 py-0.5 rounded-md backdrop-blur-xs ${m.category === 'bed' ? 'bg-amber-900/80 text-amber-100' : 'bg-black/70 text-white'
                            }`}>
                            {m.category === 'bed' ? '🛏️ Bed' : '🛋️ Sofa'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between mb-1">
                          <h3 className="font-semibold text-base text-[#171717]">{m.model_name}</h3>
                          <span className="text-[11px] text-[#8f8f8f] font-mono">
                            {modelVariantsCount} {modelVariantsCount === 1 ? 'variant' : 'variants'}
                          </span>
                        </div>

                        <p className="text-xs font-medium text-[#4d4d4d] mb-1">{m.style}</p>
                        <p className="text-[11px] text-[#8f8f8f] line-clamp-2 mb-2">{m.description}</p>
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#ebebeb]">
                          <span className="text-[10px] font-mono bg-[#fafafa] px-2 py-0.5 rounded border border-[#ebebeb] text-[#4d4d4d]">
                            📐 {resolveDimensions('Standard', m.model_name, m.category, m.length, m.width, m.height).formatted}
                          </span>
                          <a
                            href={resolveProductUrl(m.model_name, m.category, m.product_url || m.product_link)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[10px] text-[#0070f3] hover:underline bg-[#0070f3]/5 px-2 py-0.5 rounded border border-[#0070f3]/20"
                          >
                            <span>Wakefit Product</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        </div>
                      </div>

                      <div className="pt-3 mt-3 border-t border-[#ebebeb] flex items-center justify-between">
                        <span className="text-[10px] text-[#8f8f8f] font-mono">
                          Sort Order: {m.sort_order}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              const resolvedDim = resolveDimensions('Standard', m.model_name, m.category, m.length, m.width, m.height);
                              const resolvedUrl = resolveProductUrl(m.model_name, m.category, m.product_url || m.product_link);
                              setModelFormData({
                                ...m,
                                length: m.length || resolvedDim.length,
                                width: m.width || resolvedDim.width,
                                height: m.height || resolvedDim.height,
                                product_url: m.product_url || m.product_link || resolvedUrl,
                                product_link: m.product_link || m.product_url || resolvedUrl
                              });
                              setIsModelModalOpen(true);
                            }}
                            className="p-1.5 text-[#4d4d4d] hover:text-[#171717] hover:bg-[#f2f2f2] rounded transition-colors cursor-pointer"
                            title="Edit Model"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget({ type: 'model', id: m.model_name })}
                            className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors cursor-pointer"
                            title="Delete Model"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* CUSTOMER ANALYTICS & SEGMENT ENGAGEMENT TAB */}
        {activeTab === 'analytics' && <CustomerAnalyticsView />}

        {/* STORE STAFF CREDENTIALS TAB */}
        {activeTab === 'credentials' && <EmployeeCredentialsView />}
      </div>

      {/* Footer */}
      <footer className="mt-8 border-t border-[#ebebeb] py-4 text-xs text-[#8f8f8f] bg-[#fafafa]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© {new Date().getFullYear()} Wakefit Innovations. All rights reserved.</p>
          <a
            href="https://www.linkedin.com/in/kshitijas"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 px-3.5 py-1.5 bg-white border border-[#d4d4d4] hover:border-[#171717] rounded-full shadow-xs hover:shadow-sm text-xs text-[#4d4d4d] hover:text-[#171717] transition-all cursor-pointer"
            title="Connect with Kshitij Sawarkar on LinkedIn"
          >
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#0077b5]/10 text-[#0077b5] group-hover:bg-[#0077b5] group-hover:text-white transition-colors shrink-0">
              <Linkedin className="w-3 h-3 fill-current" />
            </span>
            <span>
              Designed and Developed by{' '}
              <strong className="text-[#171717] font-semibold underline underline-offset-2 decoration-[#ebebeb] group-hover:decoration-[#171717]">
                Kshitij Sawarkar
              </strong>
            </span>
            <ExternalLink className="w-3 h-3 text-[#8f8f8f] group-hover:text-[#171717]" />
          </a>
        </div>
      </footer>

      {/* ADD / EDIT VARIANT MODAL */}
      {isVariantModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#ebebeb] rounded-2xl w-full max-w-xl p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#ebebeb] mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#171717]">
                  {modalMode === 'add' ? 'Add New Sofa Variant' : 'Edit Variant'}
                </h3>
                <p className="text-xs text-[#8f8f8f]">
                  Populate Sheet 2 (`variants`) with seating, fabric, color, price & image
                </p>
              </div>
              <button
                onClick={() => setIsVariantModalOpen(false)}
                className="text-[#8f8f8f] hover:text-[#171717] text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveVariant} className="space-y-4 text-xs">
              {/* Row 1: Model & Variant Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Model Name (Sheet 1 Link)
                  </label>
                  <select
                    value={variantFormData.model_name}
                    onChange={(e) => {
                      const newModel = e.target.value;
                      setVariantFormData((prev) => ({
                        ...prev,
                        model_name: newModel,
                        sku:
                          modalMode === 'add'
                            ? generateSku(newModel, prev.variant, prev.fabric, prev.color)
                            : prev.sku
                      }));
                    }}
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  >
                    {models.map((m) => (
                      <option key={m.model_name} value={m.model_name}>
                        {m.model_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Seating Variant
                  </label>
                  <input
                    type="text"
                    value={variantFormData.variant}
                    onChange={(e) => {
                      const newVar = e.target.value;
                      setVariantFormData((prev) => ({
                        ...prev,
                        variant: newVar,
                        sku:
                          modalMode === 'add'
                            ? generateSku(prev.model_name, newVar, prev.fabric, prev.color)
                            : prev.sku
                      }));
                    }}
                    placeholder="e.g. 1 Seater, 2 Seater, 3 Seater, Left Sectional, Corner"
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                    required
                  />
                </div>
              </div>

              {/* Row 2: SKU */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-medium text-[#4d4d4d]">
                    SKU Code (Unique Primary Key)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      const generated = generateSku(
                        variantFormData.model_name,
                        variantFormData.variant,
                        variantFormData.fabric,
                        variantFormData.color
                      );
                      setVariantFormData((prev) => ({ ...prev, sku: generated }));
                    }}
                    className="text-[11px] text-[#0070f3] hover:underline flex items-center gap-1 cursor-pointer font-sans"
                    title="Generate standardized SKU code"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Auto-generate SKU</span>
                  </button>
                </div>
                <input
                  type="text"
                  value={variantFormData.sku}
                  onChange={(e) =>
                    setVariantFormData((prev) => ({ ...prev, sku: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g. WF-TUV-3S-BOU-OAT"
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs font-mono font-medium text-[#171717] focus:outline-none focus:border-[#171717]"
                  required
                />
                {modalMode === 'edit' && editingOriginalSku && editingOriginalSku !== variantFormData.sku && (
                  <p className="text-[10px] text-amber-600 mt-1 font-mono">
                    Changing SKU from <strong>{editingOriginalSku}</strong> → <strong>{variantFormData.sku}</strong>
                  </p>
                )}
              </div>

              {/* Row 3: Fabric & Color Name */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Fabric Texture
                  </label>
                  <input
                    type="text"
                    value={variantFormData.fabric}
                    onChange={(e) => {
                      const newFab = e.target.value;
                      setVariantFormData((prev) => ({
                        ...prev,
                        fabric: newFab,
                        sku:
                          modalMode === 'add'
                            ? generateSku(prev.model_name, prev.variant, newFab, prev.color)
                            : prev.sku
                      }));
                    }}
                    placeholder="e.g. Textured Bouclé, Royal Velvet"
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Color Name
                  </label>
                  <input
                    type="text"
                    value={variantFormData.color}
                    onChange={(e) => {
                      const newCol = e.target.value;
                      setVariantFormData((prev) => ({
                        ...prev,
                        color: newCol,
                        sku:
                          modalMode === 'add'
                            ? generateSku(prev.model_name, prev.variant, prev.fabric, newCol)
                            : prev.sku
                      }));
                    }}
                    placeholder="e.g. Oatmeal Cream, Forest Sage"
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                    required
                  />
                </div>
              </div>

              {/* Row 4: Color Hex Picker */}
              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Color Swatch (Hex Code & Visual Picker)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={variantFormData.color_hex || '#999999'}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({ ...prev, color_hex: e.target.value }))
                    }
                    className="w-9 h-9 rounded-lg border border-[#ebebeb] cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={variantFormData.color_hex}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({ ...prev, color_hex: e.target.value }))
                    }
                    placeholder="#e4ded5"
                    className="flex-1 px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs font-mono text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              {/* Row 5: Price & MRP */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Selling Price (INR ₹)
                  </label>
                  <input
                    type="number"
                    value={variantFormData.price}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({ ...prev, price: Number(e.target.value) }))
                    }
                    placeholder="24999"
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                    required
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    MRP (INR ₹)
                  </label>
                  <input
                    type="number"
                    value={variantFormData.mrp}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({ ...prev, mrp: Number(e.target.value) }))
                    }
                    placeholder="32999"
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              {!isSchemaUpToDate && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                  💡 <strong>Note on Dimensions:</strong> Core SKU details save safely. To persist custom dimensions & product URLs directly in Supabase, run <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">supabase/add_product_columns.sql</code> in your Supabase SQL Editor.
                </div>
              )}

              {/* Row 6: Dimensions (Length, Width, Height) */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Length
                  </label>
                  <input
                    type="text"
                    value={variantFormData.length || ''}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({ ...prev, length: e.target.value }))
                    }
                    placeholder='e.g. 88" or 223 cm'
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Width / Depth
                  </label>
                  <input
                    type="text"
                    value={variantFormData.width || ''}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({ ...prev, width: e.target.value }))
                    }
                    placeholder='e.g. 38" or 96 cm'
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Height
                  </label>
                  <input
                    type="text"
                    value={variantFormData.height || ''}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({ ...prev, height: e.target.value }))
                    }
                    placeholder='e.g. 29" or 73 cm'
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              {/* Row 7: Product URL / Link */}
              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Product URL / Wakefit Link
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={variantFormData.product_url || variantFormData.product_link || ''}
                    onChange={(e) =>
                      setVariantFormData((prev) => ({
                        ...prev,
                        product_url: e.target.value,
                        product_link: e.target.value
                      }))
                    }
                    placeholder="https://www.wakefit.co/sofa/..."
                    className="flex-1 px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                  {(variantFormData.product_url || variantFormData.product_link) && (
                    <a
                      href={variantFormData.product_url || variantFormData.product_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-2 bg-[#fafafa] hover:bg-[#f2f2f2] border border-[#ebebeb] rounded-lg text-xs text-[#0070f3] flex items-center gap-1 shrink-0"
                      title="Test URL"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Test</span>
                    </a>
                  )}
                </div>
              </div>

              {/* Row 8: Image URL with Preview */}
              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Product Image URL (Visualizer Cutout / Reference)
                </label>
                <input
                  type="url"
                  value={variantFormData.image_url}
                  onChange={(e) => {
                    const directUrl = normalizeInputImageUrl(e.target.value);
                    setVariantFormData((prev) => ({ ...prev, image_url: directUrl }));
                  }}
                  placeholder="Paste image link, CDN URL, or Google Drive share link"
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  required
                />

                {variantFormData.image_url && (
                  <div className="mt-2 w-full h-32 bg-[#f2f2f2] rounded-lg overflow-hidden border border-[#ebebeb] flex items-center justify-center">
                    <img
                      src={variantFormData.image_url}
                      alt="Preview"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Row 7: Availability toggle */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="is_available_toggle"
                  checked={variantFormData.is_available}
                  onChange={(e) =>
                    setVariantFormData((prev) => ({ ...prev, is_available: e.target.checked }))
                  }
                  className="rounded border-[#ebebeb] text-[#171717] focus:ring-0 cursor-pointer"
                />
                <label htmlFor="is_available_toggle" className="text-xs text-[#4d4d4d] cursor-pointer">
                  Available in live store and visualizer
                </label>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-[#ebebeb] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsVariantModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#4d4d4d] hover:bg-[#f2f2f2] rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg transition-all cursor-pointer shadow-xs"
                >
                  {modalMode === 'add' ? 'Save New Variant' : 'Update Variant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT / ADD MODEL MODAL */}
      {isModelModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#ebebeb] rounded-2xl w-full max-w-lg p-6 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[#ebebeb] mb-5">
              <div>
                <h3 className="text-base font-semibold text-[#171717]">
                  {models.find((m) => m.model_name === modelFormData.model_name)
                    ? 'Edit Model'
                    : 'Add Sofa Model'}
                </h3>
                <p className="text-xs text-[#8f8f8f]">
                  Configure Sheet 1 (`models`) metadata and hero presentation
                </p>
              </div>
              <button
                onClick={() => setIsModelModalOpen(false)}
                className="text-[#8f8f8f] hover:text-[#171717] text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!supabase) return;
                try {
                  let toSend: any = { ...modelFormData };
                  let { error } = await supabase.from('models').upsert([toSend]);

                  // Gracefully handle missing dimension/link columns if user hasn't run add_product_columns.sql yet
                  if (error && error.message && error.message.includes('Could not find the') && error.message.includes('column')) {
                    const safeCols = ['model_name', 'category', 'style', 'description', 'hero_image', 'tag', 'sort_order', 'is_active'];
                    const fallback: any = {};
                    for (const k of safeCols) {
                      if (toSend[k] !== undefined) fallback[k] = toSend[k];
                    }
                    const retry = await supabase.from('models').upsert([fallback]);
                    if (retry.error) throw retry.error;

                    triggerToast(`Saved model: ${modelFormData.model_name} (Run add_product_columns.sql to save dimensions)`);
                    setIsModelModalOpen(false);
                    fetchData();
                    return;
                  }

                  if (error) throw error;
                  triggerToast(`Saved model: ${modelFormData.model_name}`);
                  setIsModelModalOpen(false);
                  fetchData();
                } catch (err: any) {
                  alert(`Error saving model: ${err.message}`);
                }
              }}
              className="space-y-4 text-xs"
            >
              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Model Name (e.g. Tuvalu, Lille, Mirabel)
                </label>
                <input
                  type="text"
                  value={modelFormData.model_name}
                  onChange={(e) =>
                    setModelFormData((prev) => ({ ...prev, model_name: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Category (Visualizer Mode)
                </label>
                <select
                  value={modelFormData.category}
                  onChange={(e) =>
                    setModelFormData((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  required
                >
                  <option value="sofa">🛋️ Sofa & Living Room (mode: sofa)</option>
                  <option value="bed">🛏️ Bed & Bedroom (mode: bed)</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Design Style (e.g. Contemporary Comfort, Scandinavian)
                </label>
                <input
                  type="text"
                  value={modelFormData.style}
                  onChange={(e) =>
                    setModelFormData((prev) => ({ ...prev, style: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  required
                />
              </div>

              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Tag (e.g. Best Seller, Popular, Trend, New)
                </label>
                <input
                  type="text"
                  value={modelFormData.tag}
                  onChange={(e) =>
                    setModelFormData((prev) => ({ ...prev, tag: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={modelFormData.description}
                  onChange={(e) =>
                    setModelFormData((prev) => ({ ...prev, description: e.target.value }))
                  }
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                />
              </div>

              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Hero Image URL
                </label>
                <input
                  type="url"
                  value={modelFormData.hero_image}
                  onChange={(e) => {
                    const directUrl = normalizeInputImageUrl(e.target.value);
                    setModelFormData((prev) => ({ ...prev, hero_image: directUrl }));
                  }}
                  placeholder="Paste image link or Google Drive share link"
                  className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  required
                />
              </div>

              {!isSchemaUpToDate && (
                <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-900 text-[11px] leading-relaxed">
                  💡 <strong>Note on Dimensions:</strong> Core model details save safely. To persist custom dimensions & product URLs directly in Supabase, run <code className="bg-amber-100 px-1 py-0.5 rounded font-mono">supabase/add_product_columns.sql</code> in your Supabase SQL Editor.
                </div>
              )}

              {/* Dimensions (Length, Width, Height) */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Default Length
                  </label>
                  <input
                    type="text"
                    value={modelFormData.length || ''}
                    onChange={(e) =>
                      setModelFormData((prev) => ({ ...prev, length: e.target.value }))
                    }
                    placeholder='e.g. 88" or 223 cm'
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Default Width
                  </label>
                  <input
                    type="text"
                    value={modelFormData.width || ''}
                    onChange={(e) =>
                      setModelFormData((prev) => ({ ...prev, width: e.target.value }))
                    }
                    placeholder='e.g. 38" or 96 cm'
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>

                <div>
                  <label className="block font-medium text-[#4d4d4d] mb-1">
                    Default Height
                  </label>
                  <input
                    type="text"
                    value={modelFormData.height || ''}
                    onChange={(e) =>
                      setModelFormData((prev) => ({ ...prev, height: e.target.value }))
                    }
                    placeholder='e.g. 29" or 73 cm'
                    className="w-full px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                </div>
              </div>

              {/* Product URL / Link */}
              <div>
                <label className="block font-medium text-[#4d4d4d] mb-1">
                  Product URL / Wakefit Link
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={modelFormData.product_url || modelFormData.product_link || ''}
                    onChange={(e) =>
                      setModelFormData((prev) => ({
                        ...prev,
                        product_url: e.target.value,
                        product_link: e.target.value
                      }))
                    }
                    placeholder="https://www.wakefit.co/sofa/..."
                    className="flex-1 px-3 py-2 bg-[#fafafa] border border-[#ebebeb] rounded-lg text-xs text-[#171717] focus:outline-none focus:border-[#171717]"
                  />
                  {(modelFormData.product_url || modelFormData.product_link) && (
                    <a
                      href={modelFormData.product_url || modelFormData.product_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-2 bg-[#fafafa] hover:bg-[#f2f2f2] border border-[#ebebeb] rounded-lg text-xs text-[#0070f3] flex items-center gap-1 shrink-0"
                      title="Test URL"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Test</span>
                    </a>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-[#ebebeb] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModelModalOpen(false)}
                  className="px-4 py-2 text-xs text-[#4d4d4d] hover:bg-[#f2f2f2] rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg transition-all cursor-pointer shadow-xs"
                >
                  Save Model
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#ebebeb] rounded-2xl w-full max-w-sm p-6 shadow-xl text-center">
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#171717] mb-1">
              Confirm Delete
            </h3>
            <p className="text-xs text-[#8f8f8f] mb-5">
              Are you sure you want to remove {deleteTarget.type}{' '}
              <span className="font-mono font-medium text-[#171717]">{deleteTarget.id}</span>? This action cannot be undone.
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs text-[#4d4d4d] hover:bg-[#f2f2f2] rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV UPLOAD & UPSERT MODAL */}
      {isCsvModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#ebebeb] rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-5 my-8">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#502880]/10 flex items-center justify-center text-[#502880]">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#171717]">
                    Upload & Sync Catalog CSV
                  </h3>
                  <p className="text-xs text-[#8f8f8f]">
                    If any SKU already exists in Supabase, it will automatically update with the most recent data.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsCsvModalOpen(false);
                  setCsvFile(null);
                  setCsvParsedRows([]);
                  setCsvParseError('');
                }}
                className="text-xs text-[#8f8f8f] hover:text-[#171717] px-2 py-1 rounded-md hover:bg-[#f2f2f2] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Upload Zone */}
            <div className="border-2 border-dashed border-[#ebebeb] hover:border-[#502880] rounded-xl p-6 text-center transition-colors bg-[#fafafa]">
              <input
                type="file"
                id="csv-file-input"
                accept=".csv"
                onChange={handleCsvFileChange}
                className="hidden"
              />
              <label
                htmlFor="csv-file-input"
                className="cursor-pointer flex flex-col items-center justify-center gap-2"
              >
                <div className="w-12 h-12 rounded-full bg-white border border-[#ebebeb] flex items-center justify-center text-[#502880] shadow-2xs">
                  <FileText className="w-6 h-6" />
                </div>
                {csvFile ? (
                  <div className="text-xs font-medium text-[#502880] bg-[#f5f2fb] px-3 py-1.5 rounded-lg border border-[#ede7f6]">
                    {csvFile.name} ({(csvFile.size / 1024).toFixed(1)} KB)
                  </div>
                ) : (
                  <div className="text-xs">
                    <span className="font-semibold text-[#502880] underline">Click to choose CSV</span>
                    <span className="text-[#8f8f8f]"> or drag and drop</span>
                  </div>
                )}
                <span className="text-[11px] text-[#8f8f8f]">
                  Supports columns: sku, model_name, variant, fabric, color, price, mrp, image_url, dimensions, etc.
                </span>
              </label>
            </div>

            {/* Ready-to-use Template Datasets */}
            <div className="p-3 rounded-xl bg-[#fafafa] border border-[#ebebeb] space-y-2">
              <span className="text-[11px] font-bold text-[#171717] block">
                Template Datasets for Easy Import:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/data/sofas_dataset.csv"
                  download="wakefit_sofas_dataset.csv"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#ea580c] bg-[#fff7ed] hover:bg-[#ffedd5] border border-[#fed7aa] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  title="Download the complete Sofa CSV dataset (145 variants, 14 models)"
                >
                  <Download className="w-3 h-3" />
                  <span>Sofa Dataset (.csv)</span>
                </a>
                <a
                  href="/data/beds_dataset.csv"
                  download="wakefit_beds_dataset.csv"
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#502880] bg-[#f5f2fb] hover:bg-[#ede7f6] border border-[#ede7f6] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  title="Download the complete Bed CSV dataset (21 variants, 5 models)"
                >
                  <Download className="w-3 h-3" />
                  <span>Bed Dataset (.csv)</span>
                </a>
                <a
                  href="/data/sofas_dataset.json"
                  download="wakefit_sofas_dataset.json"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4d4d4d] bg-white hover:bg-neutral-100 border border-[#ebebeb] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  title="Download JSON Sofa dataset"
                >
                  <Download className="w-3 h-3" />
                  <span>Sofa (.json)</span>
                </a>
                <a
                  href="/data/beds_dataset.json"
                  download="wakefit_beds_dataset.json"
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#4d4d4d] bg-white hover:bg-neutral-100 border border-[#ebebeb] px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                  title="Download JSON Bed dataset"
                >
                  <Download className="w-3 h-3" />
                  <span>Bed (.json)</span>
                </a>
              </div>
            </div>

            {/* Error state */}
            {csvParseError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{csvParseError}</span>
              </div>
            )}

            {/* Parsed Summary & Preview */}
            {csvParsedRows.length > 0 && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-2.5 bg-[#f5f2fb] border border-[#ede7f6] rounded-lg">
                    <span className="block text-[10px] text-[#502880] uppercase tracking-wider font-semibold">Total Rows</span>
                    <span className="text-base font-bold text-[#502880]">{csvParsedRows.length}</span>
                  </div>
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg">
                    <span className="block text-[10px] text-amber-800 uppercase tracking-wider font-semibold">Existing SKUs (Update)</span>
                    <span className="text-base font-bold text-amber-900">
                      {csvParsedRows.filter(r => variants.some(v => v.sku.toLowerCase() === r.sku.toLowerCase())).length}
                    </span>
                  </div>
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg">
                    <span className="block text-[10px] text-emerald-800 uppercase tracking-wider font-semibold">New SKUs (Insert)</span>
                    <span className="text-base font-bold text-emerald-900">
                      {csvParsedRows.filter(r => !variants.some(v => v.sku.toLowerCase() === r.sku.toLowerCase())).length}
                    </span>
                  </div>
                </div>

                {/* Preview Table snippet */}
                <div className="border border-[#ebebeb] rounded-lg overflow-hidden max-h-48 overflow-y-auto text-xs">
                  <table className="w-full text-left">
                    <thead className="bg-[#fafafa] border-b border-[#ebebeb] text-[10px] uppercase tracking-wider text-[#8f8f8f] sticky top-0">
                      <tr>
                        <th className="p-2">Status</th>
                        <th className="p-2">SKU</th>
                        <th className="p-2">Model</th>
                        <th className="p-2">Variant</th>
                        <th className="p-2">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ebebeb]">
                      {csvParsedRows.slice(0, 5).map((row, idx) => {
                        const isExisting = variants.some(v => v.sku.toLowerCase() === row.sku.toLowerCase());
                        return (
                          <tr key={idx} className="hover:bg-[#fafafa]">
                            <td className="p-2">
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${isExisting ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
                                }`}>
                                {isExisting ? 'UPDATE' : 'NEW'}
                              </span>
                            </td>
                            <td className="p-2 font-mono font-medium">{row.sku}</td>
                            <td className="p-2">{row.model_name}</td>
                            <td className="p-2">{row.variant}</td>
                            <td className="p-2 font-semibold">₹{row.price.toLocaleString('en-IN')}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {csvParsedRows.length > 5 && (
                  <p className="text-[11px] text-[#8f8f8f] text-center">
                    + {csvParsedRows.length - 5} more rows ready for sync
                  </p>
                )}
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#ebebeb]">
              <button
                type="button"
                onClick={() => {
                  setIsCsvModalOpen(false);
                  setCsvFile(null);
                  setCsvParsedRows([]);
                }}
                className="px-4 py-2 text-xs text-[#4d4d4d] hover:bg-[#f2f2f2] rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportCsv}
                disabled={isImporting || csvParsedRows.length === 0}
                className="px-5 py-2 bg-[#502880] hover:bg-[#381c5a] text-white text-xs font-semibold rounded-lg transition-all cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
              >
                {isImporting ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Syncing & Updating SKUs...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Sync {csvParsedRows.length > 0 ? `(${csvParsedRows.length})` : ''} to Supabase</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DATABASE SQL UPSERT TRIGGER & ANALYTICS SCHEMA MODAL */}
      {isSqlModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#ebebeb] rounded-2xl w-full max-w-2xl p-6 shadow-2xl space-y-4 my-8">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[#171717]">
                    Database Setup & SQL Scripts
                  </h3>
                  <p className="text-xs text-[#8f8f8f]">
                    Run these scripts once in your Supabase SQL Editor to activate features.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSqlModalOpen(false)}
                className="text-xs text-[#8f8f8f] hover:text-[#171717] px-2 py-1 rounded-md hover:bg-[#f2f2f2] cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Sub-Tabs: Analytics vs SKU Trigger */}
            <div className="flex items-center gap-2 border-b border-[#ebebeb] pb-2">
              <button
                type="button"
                onClick={() => setSqlModalTab('analytics')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${sqlModalTab === 'analytics'
                    ? 'bg-[#171717] text-white shadow-xs'
                    : 'bg-white text-[#4d4d4d] border border-[#ebebeb] hover:text-[#171717]'
                  }`}
              >
                <BarChart3 className="w-3.5 h-3.5 text-amber-400" />
                <span>Customer Analytics & Segment Schema</span>
              </button>
              <button
                type="button"
                onClick={() => setSqlModalTab('sku')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${sqlModalTab === 'sku'
                    ? 'bg-[#171717] text-white shadow-xs'
                    : 'bg-white text-[#4d4d4d] border border-[#ebebeb] hover:text-[#171717]'
                  }`}
              >
                <Layers className="w-3.5 h-3.5 text-emerald-500" />
                <span>SKU Upsert Trigger</span>
              </button>
            </div>

            {sqlModalTab === 'analytics' ? (
              <>
                <p className="text-xs text-[#4d4d4d] leading-relaxed">
                  This migration creates <code className="bg-[#f2f2f2] px-1 py-0.5 rounded font-mono">customer_sessions</code>,{' '}
                  <code className="bg-[#f2f2f2] px-1 py-0.5 rounded font-mono">customer_segment_durations</code>, and{' '}
                  <code className="bg-[#f2f2f2] px-1 py-0.5 rounded font-mono">customer_events</code> tables plus views to track website dwell time and show which furniture segment customers spend the most time exploring.
                </p>

                <div className="relative bg-[#171717] text-white p-3.5 rounded-xl font-mono text-[11px] max-h-56 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const sql = `-- WAKEFIT CUSTOMER ANALYTICS & SEGMENT ENGAGEMENT SCHEMA
CREATE TABLE IF NOT EXISTS customer_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL UNIQUE,
    visitor_id VARCHAR(100) NOT NULL,
    customer_name VARCHAR(150),
    customer_phone VARCHAR(30),
    customer_email VARCHAR(150),
    customer_city VARCHAR(100),
    total_duration_seconds INT DEFAULT 0,
    active_dwell_seconds INT DEFAULT 0,
    primary_segment VARCHAR(50) DEFAULT 'sofa',
    device_type VARCHAR(30) DEFAULT 'desktop',
    browser VARCHAR(50),
    os VARCHAR(50),
    models_viewed JSONB DEFAULT '[]'::jsonb,
    visualizations_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_active_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_segment_durations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL REFERENCES customer_sessions(session_id) ON DELETE CASCADE,
    visitor_id VARCHAR(100) NOT NULL,
    segment_type VARCHAR(50) NOT NULL,
    segment_name VARCHAR(100) NOT NULL,
    duration_seconds INT DEFAULT 0,
    interactions_count INT DEFAULT 0,
    last_active_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_session_segment UNIQUE (session_id, segment_type, segment_name)
);

ALTER TABLE customer_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_segment_durations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public sessions write" ON customer_sessions FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public segments write" ON customer_segment_durations FOR ALL USING (true) WITH CHECK (true);`;
                      navigator.clipboard.writeText(sql);
                      triggerToast('Customer Analytics SQL copied to clipboard!');
                    }}
                    className="absolute top-2.5 right-2.5 px-2 py-1 bg-white/10 hover:bg-white/20 rounded text-[10px] text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy SQL</span>
                  </button>
                  <pre className="whitespace-pre-wrap text-[#e5e5e5]">
                    {`-- Customer Analytics & Segment Tracking Schema
CREATE TABLE IF NOT EXISTS customer_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL UNIQUE,
    visitor_id VARCHAR(100) NOT NULL,
    customer_name VARCHAR(150),
    customer_phone VARCHAR(30),
    total_duration_seconds INT DEFAULT 0,
    primary_segment VARCHAR(50) DEFAULT 'sofa',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    last_active_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_segment_durations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id VARCHAR(100) NOT NULL,
    segment_type VARCHAR(50) NOT NULL,
    segment_name VARCHAR(100) NOT NULL,
    duration_seconds INT DEFAULT 0,
    CONSTRAINT uq_session_segment UNIQUE (session_id, segment_type, segment_name)
);`}
                  </pre>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-[#8f8f8f]">
                    Full file at: <code className="font-mono">supabase/customer_analytics_schema.sql</code>
                  </span>
                  <a
                    href="https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span>Open Supabase SQL Editor</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </>
            ) : (
              <>
                <p className="text-xs text-[#4d4d4d] leading-relaxed">
                  If you upload or import CSV data directly in your <strong>Supabase Dashboard</strong> (Table Editor &gt; Insert &gt; Import data via CSV), run this script once in your Supabase SQL Editor. It creates a <code className="bg-[#f2f2f2] px-1 py-0.5 rounded font-mono">BEFORE INSERT</code> trigger that intercepts duplicate SKUs and updates them with the newest values instead of throwing constraint errors.
                </p>

                <div className="relative bg-[#171717] text-white p-3.5 rounded-xl font-mono text-[11px] max-h-56 overflow-y-auto">
                  <button
                    type="button"
                    onClick={() => {
                      const sql = `-- Automatically update existing SKUs on duplicate insert in Supabase
CREATE OR REPLACE FUNCTION handle_variant_sku_upsert()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM variants WHERE sku = NEW.sku) THEN
        UPDATE variants
        SET
            model_name     = COALESCE(NEW.model_name, variants.model_name),
            variant        = COALESCE(NEW.variant, variants.variant),
            fabric         = COALESCE(NEW.fabric, variants.fabric),
            color          = COALESCE(NEW.color, variants.color),
            color_hex      = COALESCE(NEW.color_hex, variants.color_hex),
            price          = COALESCE(NEW.price, variants.price),
            mrp            = COALESCE(NEW.mrp, variants.mrp),
            image_url      = COALESCE(NEW.image_url, variants.image_url),
            product_url    = COALESCE(NEW.product_url, variants.product_url),
            is_available   = COALESCE(NEW.is_available, variants.is_available)
        WHERE sku = NEW.sku;
        RETURN NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_variant_sku_upsert
BEFORE INSERT ON variants
FOR EACH ROW EXECUTE FUNCTION handle_variant_sku_upsert();`;
                      navigator.clipboard.writeText(sql);
                      triggerToast('SQL Trigger copied to clipboard!');
                    }}
                    className="absolute top-2.5 right-2.5 px-2 py-1 bg-white/10 hover:bg-white/20 rounded text-[10px] text-white flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Copy SQL</span>
                  </button>
                  <pre className="whitespace-pre-wrap text-[#e5e5e5]">
                    {`-- Automatically update existing SKUs on duplicate insert
CREATE OR REPLACE FUNCTION handle_variant_sku_upsert()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (SELECT 1 FROM variants WHERE sku = NEW.sku) THEN
        UPDATE variants SET
            model_name   = COALESCE(NEW.model_name, variants.model_name),
            variant      = COALESCE(NEW.variant, variants.variant),
            price        = COALESCE(NEW.price, variants.price),
            image_url    = COALESCE(NEW.image_url, variants.image_url)
        WHERE sku = NEW.sku;
        RETURN NULL;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;`}
                  </pre>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <span className="text-[11px] text-[#8f8f8f]">
                    File: <code className="font-mono">supabase/enable_sku_upsert.sql</code>
                  </span>
                  <a
                    href="https://supabase.com/dashboard/project/azdbeijixoihiswcjozq/sql/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-1.5 bg-[#171717] hover:bg-black text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span>Open Supabase SQL Editor</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

