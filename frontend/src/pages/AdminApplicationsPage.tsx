import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  History,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Send,
  Shield,
  Trash2,
  X,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { ApplicationFilter, onboardingService } from '../services/onboardingService';
import {
  AdminAuditLog,
  RestaurantApplicationDetail,
  RestaurantApplicationSummary,
} from '../types/api';

const FILTERS: { key: ApplicationFilter; label: string }[] = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'RESUBMITTED', label: 'Resubmitted' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'REMOVED', label: 'Removed' },
  { key: 'ALL', label: 'All Applications' },
];

export const AdminApplicationsPage: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [filter, setFilter] = useState<ApplicationFilter>('ALL');
  const [applications, setApplications] = useState<RestaurantApplicationSummary[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<RestaurantApplicationDetail | null>(null);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLog[]>([]);
  const [showAuditModal, setShowAuditModal] = useState(false);

  const [rejectReason, setRejectReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [removeReason, setRemoveReason] = useState('');
  const [showRemoveBox, setShowRemoveBox] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<{
    fileName: string;
    contentType: string;
    url: string;
  } | null>(null);

  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isActing, setIsActing] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadList = async (activeFilter: ApplicationFilter = filter) => {
    setIsLoadingList(true);
    try {
      const list = await onboardingService.listApplications(activeFilter);
      setApplications(list);
      if (!id && list.length > 0 && !selectedDetail) {
        loadDetail(list[0].applicationId);
      }
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Failed to load applications' });
    } finally {
      setIsLoadingList(false);
    }
  };

  const loadDetail = async (applicationId: number) => {
    setIsLoadingDetail(true);
    setShowRejectBox(false);
    setRejectReason('');
    setShowRemoveBox(false);
    setRemoveReason('');
    try {
      const detail = await onboardingService.getApplicationDetail(applicationId);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Failed to load application details' });
    } finally {
      setIsLoadingDetail(false);
    }
  };

  useEffect(() => {
    loadList(filter);
  }, [filter]);

  useEffect(() => {
    if (id) {
      const parsed = Number(id);
      if (!Number.isNaN(parsed)) {
        loadDetail(parsed);
      }
    }
  }, [id]);

  useEffect(() => {
    return () => {
      if (previewDoc?.url) {
        URL.revokeObjectURL(previewDoc.url);
      }
    };
  }, [previewDoc]);

  const handleApprove = async () => {
    if (!selectedDetail) return;
    setIsActing(true);
    setBanner(null);
    try {
      const updated = await onboardingService.approveApplication(selectedDetail.applicationId);
      setSelectedDetail(updated);
      setBanner({
        type: 'success',
        message: `Application ${updated.applicationCode} approved. Single-use activation token issued (${updated.applicantEmailDeliveryStatus || 'recorded'}).`,
      });
      await loadList(filter);
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Approval failed' });
    } finally {
      setIsActing(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail) return;
    if (rejectReason.trim().length < 5) {
      setBanner({ type: 'error', message: 'Please enter a rejection reason of at least 5 characters.' });
      return;
    }
    setIsActing(true);
    setBanner(null);
    try {
      const updated = await onboardingService.rejectApplication(selectedDetail.applicationId, rejectReason.trim());
      setSelectedDetail(updated);
      setShowRejectBox(false);
      setRejectReason('');
      setBanner({
        type: 'success',
        message: `Application ${updated.applicationCode} rejected (${updated.applicantEmailDeliveryStatus || 'recorded'}).`,
      });
      await loadList(filter);
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Rejection failed' });
    } finally {
      setIsActing(false);
    }
  };

  const handleResendActivation = async () => {
    if (!selectedDetail) return;
    setIsActing(true);
    setBanner(null);
    try {
      const updated = await onboardingService.resendActivation(selectedDetail.applicationId);
      setSelectedDetail(updated);
      setBanner({
        type: 'success',
        message: `New activation link generated (${updated.applicantEmailDeliveryStatus || 'recorded'}).`,
      });
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Could not resend activation email' });
    } finally {
      setIsActing(false);
    }
  };

  const handleRemoveApproved = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDetail) return;
    if (removeReason.trim().length < 5) {
      setBanner({ type: 'error', message: 'Please enter a removal reason of at least 5 characters.' });
      return;
    }
    setIsActing(true);
    setBanner(null);
    try {
      const updated = await onboardingService.removeApplication(
        selectedDetail.applicationId,
        removeReason.trim(),
      );
      setSelectedDetail(updated);
      setShowRemoveBox(false);
      setRemoveReason('');
      setBanner({
        type: 'success',
        message: `Restaurant "${updated.restaurantName}" removed from QuickBite (${updated.applicantEmailDeliveryStatus || 'recorded'}).`,
      });
      await loadList(filter);
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Failed to remove restaurant' });
      await loadDetail(selectedDetail.applicationId);
      await loadList(filter);
    } finally {
      setIsActing(false);
    }
  };

  const openDocument = async (docId: number, fileName: string, contentType: string, downloadOnly = false) => {
    if (!selectedDetail) return;
    try {
      const blobUrl = await onboardingService.fetchDocumentBlobUrl(selectedDetail.applicationId, docId);
      if (downloadOnly) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      } else {
        if (previewDoc?.url) URL.revokeObjectURL(previewDoc.url);
        setPreviewDoc({ fileName, contentType, url: blobUrl });
      }
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Unable to open document' });
    }
  };

  const loadAuditLogs = async () => {
    try {
      const logs = await onboardingService.listAuditLogs();
      setAuditLogs(logs);
      setShowAuditModal(true);
    } catch (err: unknown) {
      setBanner({ type: 'error', message: (err as Error)?.message || 'Failed to load audit logs' });
    }
  };

  return (
    <div className="pt-28 pb-20 min-h-screen bg-[#FAF8F5] px-4">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white rounded-4xl p-6 sm:p-8 border border-warm-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#FF5A1F] uppercase tracking-wider">
              <Shield className="w-4 h-4" /> Admin &gt; Restaurant Applications
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-editorial text-[#14171B] mt-1">
              Partner Onboarding &amp; Approvals
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadAuditLogs}
              className="px-4 py-2 rounded-xl bg-warm-100 hover:bg-warm-200 text-xs font-bold text-[#14171B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <History className="w-4 h-4 text-[#FF5A1F]" /> Audit Trail
            </button>
            <button
              type="button"
              onClick={() => loadList(filter)}
              className="px-4 py-2 rounded-xl bg-[#14171B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
            <Link
              to="/admin/dashboard"
              className="px-4 py-2 rounded-xl border border-warm-200 text-xs font-bold text-charcoal-700 hover:bg-warm-50"
            >
              Back to Overview
            </Link>
          </div>
        </div>

        {banner && (
          <div
            className={`p-4 rounded-2xl border text-xs flex items-center gap-2 ${
              banner.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}
          >
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{banner.message}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                filter === f.key
                  ? 'bg-[#FF5A1F] text-white border-[#FF5A1F] shadow-sm'
                  : 'bg-white text-charcoal-700 border-warm-200 hover:bg-warm-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Application List */}
          <div className="lg:col-span-5 bg-white rounded-4xl border border-warm-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-warm-100 flex items-center justify-between">
              <h2 className="font-bold text-sm text-[#14171B]">Applications ({applications.length})</h2>
            </div>
            <div className="divide-y divide-warm-100 max-h-[680px] overflow-y-auto">
              {isLoadingList ? (
                <div className="p-8 text-center text-xs text-charcoal-600">Loading applications...</div>
              ) : applications.length === 0 ? (
                <div className="p-8 text-center text-xs text-charcoal-600">
                  No applications match the "{filter}" filter.
                </div>
              ) : (
                applications.map((app) => {
                  const active = selectedDetail?.applicationId === app.applicationId;
                  return (
                    <button
                      key={app.applicationId}
                      type="button"
                      onClick={() => {
                        navigate(`/admin/applications/${app.applicationId}`);
                        loadDetail(app.applicationId);
                      }}
                      className={`w-full text-left p-4 transition-colors cursor-pointer ${
                        active ? 'bg-tangerine-500/5 border-l-4 border-l-[#FF5A1F]' : 'hover:bg-warm-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-[#14171B]">{app.restaurantName}</div>
                          <div className="text-xs text-charcoal-600">
                            {app.ownerFullName} · {app.city}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            app.status === 'APPROVED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : app.status === 'REJECTED'
                              ? 'bg-rose-100 text-rose-800'
                              : app.status === 'REMOVED'
                              ? 'bg-slate-200 text-slate-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {app.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-charcoal-500">
                        <span className="font-mono">{app.applicationCode}</span>
                        <span>· {app.accountStatus}</span>
                        {app.resubmitted && (
                          <span className="px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 font-semibold">
                            Resubmitted #{app.submissionCount}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Detail & Decision Pane */}
          <div className="lg:col-span-7 bg-white rounded-4xl border border-warm-200 shadow-sm p-6 sm:p-8">
            {isLoadingDetail ? (
              <div className="py-16 text-center text-sm text-charcoal-600">Loading application profile...</div>
            ) : !selectedDetail ? (
              <div className="py-16 text-center text-sm text-charcoal-600">
                Select an application on the left to inspect its profile, documents, and audit log.
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-warm-100">
                  <div className="flex items-center gap-4">
                    {selectedDetail.logoDataUrl ? (
                      <img
                        src={selectedDetail.logoDataUrl}
                        alt={selectedDetail.restaurantName}
                        className="w-16 h-16 rounded-2xl object-cover border border-warm-200"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-warm-100 flex items-center justify-center text-[#FF5A1F] font-black text-xl">
                        {selectedDetail.restaurantName.charAt(0)}
                      </div>
                    )}
                    <div>
                      <span className="text-xs font-mono text-charcoal-600">
                        {selectedDetail.applicationCode} · Submission #{selectedDetail.submissionCount}
                      </span>
                      <h2 className="text-2xl font-black font-editorial text-[#14171B]">
                        {selectedDetail.restaurantName}
                      </h2>
                      <div className="text-xs text-charcoal-600">
                        {selectedDetail.cuisineType} · Account: <strong>{selectedDetail.accountStatus}</strong>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                      selectedDetail.status === 'APPROVED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : selectedDetail.status === 'REJECTED'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {selectedDetail.status === 'APPROVED' && <CheckCircle2 className="w-3.5 h-3.5" />}
                    {selectedDetail.status === 'REJECTED' && <XCircle className="w-3.5 h-3.5" />}
                    {selectedDetail.status === 'PENDING' && <Clock className="w-3.5 h-3.5" />}
                    {selectedDetail.status}
                  </span>
                </div>

                {/* View Profile Section */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-warm-50 p-4 rounded-2xl border border-warm-200">
                  <div>
                    <span className="text-charcoal-500 block">Owner Full Name</span>
                    <strong className="text-[#14171B]">{selectedDetail.ownerFullName}</strong>
                  </div>
                  <div>
                    <span className="text-charcoal-500 flex items-center gap-1">
                      <Mail className="w-3 h-3" /> Registered Email
                    </span>
                    <strong className="text-[#14171B]">{selectedDetail.email}</strong>
                  </div>
                  <div>
                    <span className="text-charcoal-500 flex items-center gap-1">
                      <Phone className="w-3 h-3" /> Contact Number
                    </span>
                    <strong className="text-[#14171B]">{selectedDetail.phone}</strong>
                  </div>
                  <div>
                    <span className="text-charcoal-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> Location
                    </span>
                    <strong className="text-[#14171B]">
                      {selectedDetail.address}, {selectedDetail.city} - {selectedDetail.postalCode}
                    </strong>
                  </div>
                  <div>
                    <span className="text-charcoal-500 block">Business Registration ID</span>
                    <strong className="font-mono text-[#14171B]">{selectedDetail.businessRegistrationId}</strong>
                  </div>
                  <div>
                    <span className="text-charcoal-500 block">Food Licence Number</span>
                    <strong className="font-mono text-[#14171B]">{selectedDetail.foodLicenseNumber}</strong>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-charcoal-500 block">Restaurant Description</span>
                    <p className="text-[#14171B] mt-0.5">{selectedDetail.description}</p>
                  </div>
                  <div className="sm:col-span-2 pt-2 border-t border-warm-200 text-[11px] text-charcoal-600 space-y-0.5">
                    <div>Admin Notification: {selectedDetail.adminEmailDeliveryStatus || 'N/A'}</div>
                    {selectedDetail.applicantEmailDeliveryStatus && (
                      <div>Applicant Email: {selectedDetail.applicantEmailDeliveryStatus}</div>
                    )}
                  </div>
                </div>

                {/* View Documents Section */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                    Supporting Documents ({selectedDetail.documents.length})
                  </h3>
                  <div className="space-y-2">
                    {selectedDetail.documents.map((doc) => (
                      <div
                        key={doc.documentId}
                        className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border border-warm-200 bg-white text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <FileText className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                          <span className="font-semibold text-[#14171B] truncate">{doc.fileName}</span>
                          <span className="text-charcoal-500">({doc.contentType})</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openDocument(doc.documentId!, doc.fileName, doc.contentType, false)}
                            className="px-3 py-1.5 rounded-xl bg-warm-100 hover:bg-warm-200 text-[#14171B] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Documents
                          </button>
                          <button
                            type="button"
                            onClick={() => openDocument(doc.documentId!, doc.fileName, doc.contentType, true)}
                            className="px-3 py-1.5 rounded-xl border border-warm-200 hover:bg-warm-50 text-charcoal-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" /> Download
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Decision Actions */}
                {selectedDetail.status === 'PENDING' && (
                  <div className="space-y-3 pt-3 border-t border-warm-100">
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={handleApprove}
                        className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve Application
                      </button>
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => setShowRejectBox((prev) => !prev)}
                        className="px-6 py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" /> Reject Application
                      </button>
                    </div>

                    {showRejectBox && (
                      <form onSubmit={handleReject} className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-3">
                        <label className="block text-xs font-bold text-rose-900">
                          Mandatory Rejection Reason (sent to restaurant owner)
                        </label>
                        <textarea
                          required
                          minLength={5}
                          rows={2}
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Specify missing or blurry documentation, mismatch in FSSAI/business ID, etc."
                          className="w-full px-3 py-2 rounded-xl border border-rose-300 bg-white text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={isActing}
                            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Confirm Rejection
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowRejectBox(false)}
                            className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {selectedDetail.status === 'APPROVED' && (
                  <div className="space-y-3 pt-2 border-t border-warm-100">
                    {selectedDetail.accountStatus !== 'ACTIVE' && (
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-emerald-900">
                          <div className="font-bold">Approved &amp; Awaiting Activation</div>
                          {selectedDetail.activationTokenExpiresAt && (
                            <div>
                              Link expires: {new Date(selectedDetail.activationTokenExpiresAt).toLocaleString()}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={isActing}
                          onClick={handleResendActivation}
                          className="px-4 py-2 rounded-xl bg-[#14171B] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" /> Resend Activation Email
                        </button>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-rose-50/70 border border-rose-200">
                      <div className="text-xs text-rose-950">
                        <div className="font-bold">Cut Partnership / Remove Restaurant</div>
                        <div className="text-rose-800">
                          Removes the restaurant from QuickBite, disables account login, and emails a removal notice.
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isActing}
                        onClick={() => setShowRemoveBox((prev) => !prev)}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Restaurant
                      </button>
                    </div>

                    {showRemoveBox && (
                      <form onSubmit={handleRemoveApproved} className="p-4 rounded-2xl bg-rose-50 border border-rose-300 space-y-3">
                        <label className="block text-xs font-bold text-rose-950">
                          Reason for Removing Restaurant (emailed to {selectedDetail.email})
                        </label>
                        <textarea
                          required
                          minLength={5}
                          rows={2}
                          value={removeReason}
                          onChange={(e) => setRemoveReason(e.target.value)}
                          placeholder="e.g., Partnership terminated due to compliance breach or merchant request"
                          className="w-full px-3 py-2 rounded-xl border border-rose-300 bg-white text-xs"
                        />
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={isActing}
                            className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                          >
                            {isActing ? 'Removing & Sending Email...' : 'Confirm Removal & Send Email'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowRemoveBox(false)}
                            className="px-4 py-2 rounded-xl bg-white border border-rose-200 text-xs font-bold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {selectedDetail.status === 'REJECTED' && selectedDetail.rejectionReason && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900">
                    <strong>Rejection Reason:</strong> {selectedDetail.rejectionReason}
                  </div>
                )}

                {selectedDetail.status === 'REMOVED' && (
                  <div className="p-4 rounded-2xl bg-slate-100 border border-slate-300 text-xs text-slate-900 space-y-1">
                    <div className="font-bold uppercase tracking-wider">Partnership Terminated / Removed</div>
                    {selectedDetail.rejectionReason && (
                      <div>
                        <strong>Removal Reason:</strong> {selectedDetail.rejectionReason}
                      </div>
                    )}
                  </div>
                )}

                {/* Per-Application Audit History */}
                <div className="space-y-2 pt-2 border-t border-warm-100">
                  <h3 className="text-xs font-bold text-charcoal-700 uppercase tracking-wider">
                    Decision &amp; Event Log
                  </h3>
                  <div className="space-y-1.5">
                    {selectedDetail.auditLogs.map((entry) => (
                      <div
                        key={entry.logId}
                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-warm-50 text-[11px]"
                      >
                        <div>
                          <span className="font-bold text-[#14171B]">{entry.decision}</span>
                          <span className="text-charcoal-600"> by {entry.adminEmail}</span>
                          {entry.reason && <span className="text-charcoal-700"> — {entry.reason}</span>}
                        </div>
                        <span className="text-charcoal-500">{new Date(entry.createdAt).toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Document Viewer Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-warm-200 flex items-center justify-between">
              <div className="font-bold text-sm text-[#14171B]">{previewDoc.fileName}</div>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(previewDoc.url);
                  setPreviewDoc(null);
                }}
                className="p-1.5 rounded-full hover:bg-warm-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4 bg-warm-50 flex items-center justify-center">
              {previewDoc.contentType === 'application/pdf' ? (
                <iframe src={previewDoc.url} title={previewDoc.fileName} className="w-full h-[70vh] rounded-xl border" />
              ) : (
                <img src={previewDoc.url} alt={previewDoc.fileName} className="max-h-[70vh] rounded-xl shadow" />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Platform Audit Logs Modal */}
      {showAuditModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-warm-200 flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#14171B]">Restaurant Onboarding Audit Trail</h3>
              <button
                type="button"
                onClick={() => setShowAuditModal(false)}
                className="p-1.5 rounded-full hover:bg-warm-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto p-6 space-y-2">
              {auditLogs.map((log) => (
                <div key={log.logId} className="p-3 rounded-xl bg-warm-50 border border-warm-200 text-xs flex justify-between gap-4">
                  <div>
                    <span className="font-mono font-bold">{log.applicationCode}</span> ·{' '}
                    <span className="font-bold text-[#FF5A1F]">{log.decision}</span> · {log.adminEmail}
                    {log.reason && <div className="text-charcoal-600 mt-0.5">{log.reason}</div>}
                  </div>
                  <div className="text-charcoal-500 shrink-0">{new Date(log.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

