import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  AlertCircle,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { ApiError } from '../services/api';
import { onboardingService } from '../services/onboardingService';
import {
  ApplicationStatusResponse,
  DocumentUploadDto,
  RestaurantApplicationSummary,
} from '../types/api';

const MAX_DOC_BYTES = 5 * 1024 * 1024;
const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const ALLOWED_DOC_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];
const CUISINES = [
  'Indian',
  'South Indian',
  'North Indian',
  'Italian',
  'Pan-Asian',
  'Mexican',
  'Mediterranean',
  'Bakery & Desserts',
  'Fast Casual',
  'Multi-Cuisine',
];

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const RestaurantOnboardingPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const initialTab = location.pathname.includes('application-status') ? 'status' : 'apply';
  const [activeTab, setActiveTab] = useState<'apply' | 'status'>(initialTab);

  useEffect(() => {
    setActiveTab(location.pathname.includes('application-status') ? 'status' : 'apply');
  }, [location.pathname]);

  // 12-field application form state
  const [restaurantName, setRestaurantName] = useState('');
  const [ownerFullName, setOwnerFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [cuisineType, setCuisineType] = useState('Indian');
  const [businessRegistrationId, setBusinessRegistrationId] = useState('');
  const [foodLicenseNumber, setFoodLicenseNumber] = useState('');
  const [description, setDescription] = useState('');
  const [logoDataUrl, setLogoDataUrl] = useState('');
  const [logoFileName, setLogoFileName] = useState('');
  const [documents, setDocuments] = useState<DocumentUploadDto[]>([]);

  const [submitError, setSubmitError] = useState<{
    message: string;
    code?: string;
    applicationCode?: string;
  } | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<RestaurantApplicationSummary | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Status check state
  const [statusCode, setStatusCode] = useState('');
  const [statusEmail, setStatusEmail] = useState('');
  const [statusResult, setStatusResult] = useState<ApplicationStatusResponse | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
      setSubmitError({ message: 'Restaurant logo must be PNG, JPEG, or WEBP format.' });
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      setSubmitError({ message: 'Restaurant logo must be under 2 MB.' });
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    setLogoDataUrl(dataUrl);
    setLogoFileName(file.name);
    setSubmitError(null);
  };

  const handleDocumentsChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    if (documents.length + files.length > 5) {
      setSubmitError({ message: 'You can upload up to 5 supporting documents.' });
      return;
    }

    const nextDocs: DocumentUploadDto[] = [];
    for (const file of files) {
      if (!ALLOWED_DOC_TYPES.includes(file.type)) {
        setSubmitError({
          message: `Unsupported format for "${file.name}". Upload PDF, PNG, or JPEG files only.`,
        });
        return;
      }
      if (file.size === 0 || file.size > MAX_DOC_BYTES) {
        setSubmitError({ message: `"${file.name}" must be under 5 MB.` });
        return;
      }
      const contentDataUrl = await readFileAsDataUrl(file);
      nextDocs.push({
        fileName: file.name,
        contentType: file.type,
        fileSizeBytes: file.size,
        contentDataUrl,
      });
    }

    setDocuments((prev) => [...prev, ...nextDocs]);
    setSubmitError(null);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (documents.length === 0) {
      setSubmitError({ message: 'Please upload at least one supporting business or food licence document.' });
      return;
    }

    setIsSubmitting(true);
    try {
      const summary = await onboardingService.submitApplication({
        restaurantName,
        ownerFullName,
        email,
        phone,
        address,
        city,
        postalCode,
        cuisineType,
        businessRegistrationId,
        foodLicenseNumber,
        description,
        logoDataUrl: logoDataUrl || undefined,
        logoFileName: logoFileName || undefined,
        documents,
      });
      setSubmittedSummary(summary);
      setStatusCode(summary.applicationCode);
      setStatusEmail(summary.email);
    } catch (err: unknown) {
      if (err instanceof ApiError && typeof err.data === 'object' && err.data) {
        const data = err.data as { code?: string; applicationCode?: string; message?: string };
        setSubmitError({
          message: data.message || err.message,
          code: data.code,
          applicationCode: data.applicationCode,
        });
      } else {
        setSubmitError({ message: (err as Error)?.message || 'Failed to submit restaurant application.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckStatus = async (e?: React.FormEvent, overrideCode?: string, overrideEmail?: string) => {
    if (e) e.preventDefault();
    setStatusError(null);
    setStatusResult(null);
    setIsCheckingStatus(true);
    try {
      const res = await onboardingService.checkStatus(
        overrideCode ?? statusCode,
        overrideEmail ?? statusEmail,
      );
      setStatusResult(res);
    } catch (err: unknown) {
      setStatusError((err as Error)?.message || 'No matching application found.');
    } finally {
      setIsCheckingStatus(false);
    }
  };

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5] px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-[#14171B] text-white rounded-4xl p-8 shadow-xl flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FF5A1F]/20 text-[#FF5A1F] text-xs font-bold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" /> Restaurant Partner Onboarding
            </span>
            <h1 className="text-3xl font-black font-editorial">Partner with QuickBite</h1>
            <p className="text-sm text-warm-200 max-w-2xl">
              Submit your business credentials and food licence for admin verification. Accounts remain inactive until approved and activated via your registered email.
            </p>
          </div>
          <div className="flex bg-white/10 p-1.5 rounded-2xl shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('apply');
                navigate('/restaurant/apply');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'apply' ? 'bg-[#FF5A1F] text-white shadow' : 'text-warm-200 hover:text-white'
              }`}
            >
              New Application
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('status');
                navigate('/restaurant/application-status');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'status' ? 'bg-[#FF5A1F] text-white shadow' : 'text-warm-200 hover:text-white'
              }`}
            >
              Check Status
            </button>
          </div>
        </div>

        {activeTab === 'apply' && (
          <>
            {submittedSummary ? (
              <div className="bg-white rounded-4xl p-8 sm:p-10 border border-warm-200 shadow-xl space-y-6">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shrink-0">
                    <Clock className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold uppercase">
                      Status: {submittedSummary.status} · Account: {submittedSummary.accountStatus}
                    </span>
                    <h2 className="text-2xl font-black font-editorial text-[#14171B]">
                      Application Submitted ({submittedSummary.applicationCode})
                    </h2>
                    <p className="text-sm text-charcoal-700">
                      Save your Application ID <span className="font-mono font-bold text-[#14171B]">{submittedSummary.applicationCode}</span>. QuickBite administrators have been alerted to review your documents.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-warm-50 p-4 rounded-2xl border border-warm-200 text-xs">
                  <div>
                    <span className="text-charcoal-600 block">Restaurant Name</span>
                    <strong className="text-[#14171B]">{submittedSummary.restaurantName}</strong>
                  </div>
                  <div>
                    <span className="text-charcoal-600 block">Registered Email</span>
                    <strong className="text-[#14171B]">{submittedSummary.email}</strong>
                  </div>
                  <div>
                    <span className="text-charcoal-600 block">Submission Count</span>
                    <strong className="text-[#14171B]">
                      #{submittedSummary.submissionCount} {submittedSummary.resubmitted ? '(Resubmitted)' : ''}
                    </strong>
                  </div>
                  <div>
                    <span className="text-charcoal-600 block">Admin Notification Dispatch</span>
                    <strong className="text-[#14171B]">{submittedSummary.adminEmailDeliveryStatus || 'Recorded'}</strong>
                  </div>
                </div>

                {(submittedSummary.adminEmailDeliveryStatus?.startsWith('NOT_SENT') ||
                  submittedSummary.adminEmailDeliveryStatus?.startsWith('FAILED')) && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex items-start gap-2.5">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Real SMTP Email Not Dispatched Yet:</strong>{' '}
                      {submittedSummary.adminEmailDeliveryStatus}. Set <code>MAIL_USERNAME</code> and a Gmail App Password in <code>MAIL_PASSWORD</code> for <code>auth-service</code> to send live emails. Your application is still saved in <strong>Admin &gt; Restaurant Applications</strong>.
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('status');
                      navigate('/restaurant/application-status');
                      handleCheckStatus(undefined, submittedSummary.applicationCode, submittedSummary.email);
                    }}
                    className="px-6 py-3 bg-[#FF5A1F] hover:bg-tangerine-600 text-white font-bold rounded-2xl text-sm cursor-pointer"
                  >
                    Track Application Status
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedSummary(null)}
                    className="px-6 py-3 bg-warm-100 hover:bg-warm-200 text-[#14171B] font-bold rounded-2xl text-sm cursor-pointer"
                  >
                    Submit Another Application
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-white rounded-4xl p-8 sm:p-10 border border-warm-200 shadow-xl space-y-6"
              >
                {submitError && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span className="font-medium">{submitError.message}</span>
                    </div>
                    <div className="flex flex-wrap gap-3 pl-6">
                      {submitError.code === 'ACCOUNT_EXISTS_LOGIN' && (
                        <Link to="/login" className="text-[#FF5A1F] font-bold underline">
                          Go to Login
                        </Link>
                      )}
                      {submitError.applicationCode && (
                        <button
                          type="button"
                          onClick={() => {
                            setStatusCode(submitError.applicationCode!);
                            setStatusEmail(email);
                            setActiveTab('status');
                            navigate('/restaurant/application-status');
                            handleCheckStatus(undefined, submitError.applicationCode!, email);
                          }}
                          className="text-[#FF5A1F] font-bold underline cursor-pointer"
                        >
                          View Existing Application Status ({submitError.applicationCode})
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      1. Restaurant Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={restaurantName}
                      onChange={(e) => setRestaurantName(e.target.value)}
                      placeholder="Saffron Table Bistro"
                      className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      2. Owner&apos;s Full Name *
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={ownerFullName}
                        onChange={(e) => setOwnerFullName(e.target.value)}
                        placeholder="Ananya Rao"
                        className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      3. Registered Email *
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="owner@restaurant.com"
                        className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      4. Contact Number *
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      5. Street Address *
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-charcoal-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="42 MG Road"
                        className="w-full pl-10 pr-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      6a. City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Bengaluru"
                      className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      6b. Postal Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="560001"
                      className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      7. Cuisine Type *
                    </label>
                    <select
                      value={cuisineType}
                      onChange={(e) => setCuisineType(e.target.value)}
                      className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    >
                      {CUISINES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      8. Business Registration ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={businessRegistrationId}
                      onChange={(e) => setBusinessRegistrationId(e.target.value)}
                      placeholder="GSTIN / CIN / Reg ID"
                      className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                      9. Food Licence Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={foodLicenseNumber}
                      onChange={(e) => setFoodLicenseNumber(e.target.value)}
                      placeholder="FSSAI-2026-00918"
                      className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider mb-1.5">
                    10. Restaurant Description *
                  </label>
                  <textarea
                    required
                    minLength={10}
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your kitchen specialties, dining concept, and hygiene standards (minimum 10 characters)..."
                    className="w-full px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-warm-50 border border-warm-200 space-y-3">
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                      11. Supporting Documents * (PDF / PNG / JPEG, max 5 MB)
                    </label>
                    <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-warm-300 bg-white hover:border-[#FF5A1F] cursor-pointer text-xs font-bold text-charcoal-700">
                      <Upload className="w-4 h-4 text-[#FF5A1F]" />
                      <span>Upload Business Reg / Food Licence</span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                        onChange={handleDocumentsChange}
                        className="hidden"
                      />
                    </label>
                    {documents.length > 0 && (
                      <ul className="space-y-2">
                        {documents.map((doc, idx) => (
                          <li
                            key={`${doc.fileName}-${idx}`}
                            className="flex items-center justify-between px-3 py-2 bg-white rounded-xl border border-warm-200 text-xs"
                          >
                            <span className="flex items-center gap-2 truncate">
                              <FileText className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0" />
                              <span className="truncate font-medium">{doc.fileName}</span>
                              <span className="text-charcoal-500">({formatBytes(doc.fileSizeBytes)})</span>
                            </span>
                            <button
                              type="button"
                              onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                              className="text-rose-600 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-warm-50 border border-warm-200 space-y-3">
                    <label className="block text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                      12. Restaurant Profile Image / Logo (PNG / JPEG / WEBP, max 2 MB)
                    </label>
                    <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-warm-300 bg-white hover:border-[#FF5A1F] cursor-pointer text-xs font-bold text-charcoal-700">
                      <ImageIcon className="w-4 h-4 text-[#FF5A1F]" />
                      <span>{logoFileName ? 'Replace Restaurant Logo' : 'Upload Restaurant Logo'}</span>
                      <input
                        type="file"
                        accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                        onChange={handleLogoChange}
                        className="hidden"
                      />
                    </label>
                    {logoDataUrl && (
                      <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-warm-200">
                        <img
                          src={logoDataUrl}
                          alt="Restaurant logo preview"
                          className="w-12 h-12 rounded-xl object-cover border border-warm-200"
                        />
                        <div className="min-w-0 flex-1 text-xs">
                          <div className="font-semibold truncate">{logoFileName}</div>
                          <button
                            type="button"
                            onClick={() => {
                              setLogoDataUrl('');
                              setLogoFileName('');
                            }}
                            className="text-rose-600 hover:underline text-[11px] cursor-pointer"
                          >
                            Remove logo
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pt-2 border-t border-warm-100">
                  <div className="flex items-center gap-2 text-xs text-charcoal-600">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Duplicate email, phone, and business registration checks run automatically.</span>
                  </div>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-8 py-3.5 bg-[#FF5A1F] hover:bg-tangerine-600 disabled:opacity-60 text-white font-bold rounded-2xl text-sm shadow-glow-tangerine cursor-pointer"
                  >
                    {isSubmitting ? 'Submitting Application...' : 'Submit Partner Application'}
                  </button>
                </div>
              </form>
            )}
          </>
        )}

        {activeTab === 'status' && (
          <div className="bg-white rounded-4xl p-8 sm:p-10 border border-warm-200 shadow-xl space-y-6">
            <div>
              <h2 className="text-xl font-black font-editorial text-[#14171B]">
                Check Restaurant Application Status
              </h2>
              <p className="text-xs text-charcoal-600 mt-1">
                Enter your unique Application ID and the registered email address used during onboarding.
              </p>
            </div>

            <form onSubmit={handleCheckStatus} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={statusCode}
                onChange={(e) => setStatusCode(e.target.value)}
                placeholder="Application ID (e.g. QB-APP-...)"
                className="px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm font-mono"
              />
              <input
                type="email"
                required
                value={statusEmail}
                onChange={(e) => setStatusEmail(e.target.value)}
                placeholder="Registered Email"
                className="px-4 py-2.5 bg-warm-50 border border-warm-200 rounded-xl text-sm"
              />
              <button
                type="submit"
                disabled={isCheckingStatus}
                className="px-6 py-2.5 bg-[#FF5A1F] hover:bg-tangerine-600 text-white font-bold rounded-xl text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                <span>{isCheckingStatus ? 'Checking...' : 'Check Status'}</span>
              </button>
            </form>

            {statusError && (
              <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{statusError}</span>
              </div>
            )}

            {statusResult && (
              <div className="p-6 rounded-3xl bg-warm-50 border border-warm-200 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-mono text-charcoal-600">{statusResult.applicationCode}</span>
                    <h3 className="text-xl font-black text-[#14171B]">{statusResult.restaurantName}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        statusResult.status === 'APPROVED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : statusResult.status === 'REJECTED'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {statusResult.status === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {statusResult.status === 'REJECTED' && <XCircle className="w-3.5 h-3.5" />}
                      {statusResult.status === 'PENDING' && <Clock className="w-3.5 h-3.5" />}
                      {statusResult.status}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-white border border-warm-200 text-xs font-bold text-[#14171B]">
                      Account: {statusResult.accountStatus}
                    </span>
                  </div>
                </div>

                <p className="text-sm text-charcoal-700">{statusResult.nextStepMessage}</p>

                {statusResult.rejectionReason && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-2">
                    <div className="font-bold uppercase tracking-wider">Rejection Reason</div>
                    <div>{statusResult.rejectionReason}</div>
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(statusResult.email);
                        setRestaurantName(statusResult.restaurantName);
                        setSubmittedSummary(null);
                        setActiveTab('apply');
                        navigate('/restaurant/apply');
                      }}
                      className="inline-flex items-center gap-1.5 mt-1 px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Resubmit with Updated Details
                    </button>
                  </div>
                )}

                <div className="text-xs text-charcoal-600 flex flex-wrap gap-4 pt-2 border-t border-warm-200">
                  <span>Submitted: {new Date(statusResult.submittedAt).toLocaleString()}</span>
                  {statusResult.decidedAt && (
                    <span>Reviewed: {new Date(statusResult.decidedAt).toLocaleString()}</span>
                  )}
                  <span>Submissions: #{statusResult.submissionCount}</span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

