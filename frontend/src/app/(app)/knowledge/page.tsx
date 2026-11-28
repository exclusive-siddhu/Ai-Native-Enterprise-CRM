"use client";

import React, { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { DocumentItem, KnowledgeQueryResponse } from "@/types/crm";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { SourceBadge } from "@/components/layout/SourceBadge";
import { formatDate } from "@/lib/utils";
import {
  BookOpen,
  Upload,
  Search,
  FileText,
  Sparkles,
  ShieldCheck,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  X,
} from "lucide-react";

export default function KnowledgePage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  // Q&A State
  const [query, setQuery] = useState("");
  const [querying, setQuerying] = useState(false);
  const [qaResult, setQaResult] = useState<KnowledgeQueryResponse | null>(null);

  // Delete confirmation & notification state
  const [confirmDeleteDoc, setConfirmDeleteDoc] = useState<DocumentItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const data = await api.get<DocumentItem[]>("/api/v1/knowledge/documents");
      setDocuments(data);
    } catch (err) {
      console.error("Failed to load documents", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("File exceeds maximum allowed size of 10MB.");
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append("file", file);
      await api.upload("/api/v1/knowledge/upload", formData);
      setFile(null);
      // Reset input element
      const fileInput = document.getElementById("doc-file-input") as HTMLInputElement;
      if (fileInput) fileInput.value = "";
      fetchDocuments();
    } catch (err: any) {
      alert("Upload failed: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    try {
      setQuerying(true);
      setQaResult(null);
      const res = await api.post<KnowledgeQueryResponse>("/api/v1/knowledge/query", {
        query: query.trim(),
      });
      setQaResult(res);
    } catch (err: any) {
      alert("Query failed: " + err.message);
    } finally {
      setQuerying(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteDoc) return;
    const target = confirmDeleteDoc;
    try {
      setDeleting(true);
      await api.delete(`/api/v1/knowledge/documents/${target.id}`);
      setDocuments((prev) => prev.filter((d) => d.id !== target.id));
      setConfirmDeleteDoc(null);
      setToast({ type: "success", message: `Removed "${target.filename}" from Knowledge Base.` });
    } catch (err: any) {
      setToast({
        type: "error",
        message: "Failed to delete document: " + (err?.message || "Unknown error"),
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#16181c]">
            Enterprise Knowledge Base & Grounded RAG
          </h1>
          <p className="text-sm text-[#4a4f58]">
            768-dimensional pgvector cosine indexing, XML context bounding, and citation verification
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SourceBadge source="llm" />
          <Button variant="outline" size="sm" onClick={fetchDocuments} title="Refresh">
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* RAG Grounded Q&A Assistant Bar */}
      <Card className="crm-glass rounded-3xl">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-blue-600" />
            <CardTitle className="text-base text-[#16181c]">
              Ask Customer Knowledge Base (Grounded Q&A)
            </CardTitle>
          </div>
          <CardDescription className="text-xs text-[#4a4f58]">
            Strictly cites indexed documents with prompt-injection perimeter defense
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleQuery} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#717885]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. What is the standard uptime guarantee and severity-1 SLA in enterprise contracts?"
                className="w-full pl-10 pr-4 py-2 text-sm rounded-xl crm-input shadow-xs"
              />
            </div>
            <Button type="submit" variant="primary" isLoading={querying} className="px-5">
              Ask RAG
            </Button>
          </form>

          {/* Q&A Result Presentation */}
          {qaResult && (
            <div className="mt-4 p-4 rounded-2xl crm-tile shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge variant={qaResult.grounded ? "success" : "secondary"}>
                    {qaResult.grounded ? "Grounded in Context" : "Ungrounded / Not Found"}
                  </Badge>
                  <span className="text-xs text-[#717885] font-mono">
                    Retrieved {qaResult.sources.length} chunk citations
                  </span>
                </div>
                <SourceBadge source={qaResult.source_type} />
              </div>

              {/* Answer Box */}
              <div className="p-3 rounded-xl crm-tile text-xs text-[#16181c] leading-relaxed font-sans">
                {qaResult.answer}
              </div>

              {/* Citations List */}
              {qaResult.sources.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--crm-line)]">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#16181c]">
                    Source Citations:
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {qaResult.sources.map((src, i) => (
                      <div
                        key={i}
                        className="p-2.5 rounded-xl crm-tile text-[11px] space-y-1"
                      >
                        <div className="flex items-center justify-between font-semibold text-[#16181c]">
                          <span className="truncate flex items-center gap-1">
                            <FileText className="w-3 h-3 text-blue-600" /> {src.filename}
                          </span>
                          <span className="text-[10px] text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded font-mono">
                            Sim: {(src.similarity_score * 100).toFixed(1)}%
                          </span>
                        </div>
                        <p className="text-[#4a4f58] italic line-clamp-2">&quot;{src.snippet}&quot;</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grid: Upload & Document Repository */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upload Card */}
        <div>
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#16181c]" />
                <CardTitle className="text-base text-[#16181c]">Upload Document</CardTitle>
              </div>
              <CardDescription className="text-xs text-[#4a4f58]">
                Supports PDF or TXT up to 10MB. Chunks automatically and generates 768-dim embeddings.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="border-2 border-dashed border-[var(--crm-line)] rounded-2xl p-6 text-center hover:border-black/30 transition-colors">
                  <input
                    id="doc-file-input"
                    type="file"
                    accept=".pdf,.txt"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                  <label htmlFor="doc-file-input" className="cursor-pointer space-y-2 block">
                    <FileText className="w-8 h-8 mx-auto text-[#717885]" />
                    <p className="text-xs font-semibold text-[#16181c] hover:underline">
                      Click to choose file
                    </p>
                    <p className="text-[11px] text-[#717885]">PDF, TXT up to 10MB</p>
                  </label>
                  {file && (
                    <div className="mt-3 p-2 crm-tile text-[#16181c] text-xs truncate">
                      Selected: <strong>{file.name}</strong> ({(file.size / 1024).toFixed(1)} KB)
                    </div>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  className="w-full gap-2"
                  disabled={!file}
                  isLoading={uploading}
                >
                  <Upload className="w-4 h-4" />
                  Index Document
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Documents Table */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#16181c]" />
                  <CardTitle className="text-base text-[#16181c]">Indexed Documents</CardTitle>
                </div>
                <span className="text-xs text-[#717885]">{documents.length} Files</span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-12 text-center">
                  <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#1c1f24] border-t-transparent" />
                </div>
              ) : documents.length === 0 ? (
                <div className="p-12 text-center text-[#717885] text-xs italic">
                  No documents indexed yet. Upload a PDF or contract above to populate knowledge base.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Filename</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Uploaded</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {documents.map((doc) => (
                      <TableRow key={doc.id}>
                        <TableCell>
                          <div className="font-semibold text-[#16181c] flex items-center gap-2">
                            <FileText className="w-4 h-4 text-blue-600" />
                            {doc.filename}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs uppercase text-[#4a4f58]">
                          {doc.content_type.split("/")[1] || doc.content_type}
                        </TableCell>
                        <TableCell className="text-xs font-mono text-[#4a4f58]">
                          {(doc.file_size_bytes / 1024).toFixed(1)} KB
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              doc.status === "indexed"
                                ? "success"
                                : doc.status === "processing"
                                ? "warning"
                                : "danger"
                            }
                          >
                            {doc.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs text-[#717885]">
                          {formatDate(doc.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDoc(doc)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 transition-colors"
                            title={`Remove ${doc.filename}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      {/* Confirm Delete Document Popup Card */}
      <Dialog
        open={Boolean(confirmDeleteDoc)}
        onClose={() => {
          if (!deleting) setConfirmDeleteDoc(null);
        }}
        title="Remove Document"
        description="This will remove the document and its indexed vector chunks."
        maxWidth="sm"
      >
        {confirmDeleteDoc && (
          <div className="space-y-4">
            <div className="rounded-2xl crm-tile p-3.5 border border-red-200/70 bg-red-50/40">
              <div className="flex items-start gap-2.5">
                <div className="p-2 rounded-xl bg-red-100 text-red-700 shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#16181c] truncate">
                    {confirmDeleteDoc.filename}
                  </p>
                  <p className="text-[11px] text-[#4a4f58] mt-0.5">
                    Size: <strong className="text-[#16181c]">{(confirmDeleteDoc.file_size_bytes / 1024).toFixed(1)} KB</strong> · Status: {confirmDeleteDoc.status}
                  </p>
                </div>
              </div>
            </div>

            <p className="text-xs text-[#4a4f58] leading-relaxed">
              Are you sure you want to permanently delete this document from the Knowledge Base?
            </p>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--crm-line)]">
              <Button
                type="button"
                variant="outline"
                disabled={deleting}
                onClick={() => setConfirmDeleteDoc(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                isLoading={deleting}
                onClick={handleConfirmDelete}
              >
                <Trash2 className="w-3.5 h-3.5" />
                {deleting ? "Removing..." : "Confirm Delete"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* Themed Floating Notification Card */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl crm-glass-strong border border-white/75 px-4 py-3 shadow-2xl flex items-center gap-3"
        >
          <div
            className={`p-1.5 rounded-full shrink-0 ${
              toast.type === "success"
                ? "bg-emerald-100 text-emerald-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertTriangle className="w-4 h-4" />
            )}
          </div>
          <p className="text-xs font-medium text-[#16181c] flex-1">{toast.message}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="rounded-full p-1 text-[#717885] hover:bg-black/5 hover:text-[#16181c]"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}