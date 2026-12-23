import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AppLayout from "../components/Layouts/AppLayout";
import EmailMarketingBuilder from "../components/Editors/EmailMarketingBuilder";
import apiRoutes from "../routes/api/apiRoutes";
import { compileEmailHtml } from "../emailBuilder/compiler/compileEmailHtml";

/**
 * PostaFly first-party marketing template builder page.
 * Classic Summernote templates remain on /templates/marketing.
 */
const MarketingTemplateBuilder = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const token = localStorage.getItem("auth_token");
    const builderRef = useRef(null);

    const [title, setTitle] = useState("");
    const [subject, setSubject] = useState("");
    const [previewText, setPreviewText] = useState("");
    const [designJson, setDesignJson] = useState(null);
    const [legacyHtml, setLegacyHtml] = useState("");
    const [templateId, setTemplateId] = useState(id || "");
    const [loading, setLoading] = useState(Boolean(id));
    const [saving, setSaving] = useState(false);
    const [previewHtml, setPreviewHtml] = useState("");
    const [showPreview, setShowPreview] = useState(false);
    const [message, setMessage] = useState({ type: "", text: "" });
    const [builderReady, setBuilderReady] = useState(false);

    const authHeaders = useCallback(
        (json = true) => {
            const headers = { Authorization: `Bearer ${token}` };
            if (json) headers["Content-Type"] = "application/json";
            return headers;
        },
        [token]
    );

    const flash = (type, text) => {
        setMessage({ type, text });
        setTimeout(() => setMessage({ type: "", text: "" }), 4000);
    };

    useEffect(() => {
        if (!id) return;

        let cancelled = false;
        (async () => {
            setLoading(true);
            try {
                const res = await fetch(apiRoutes.getMarketingTemplate(id), {
                    headers: authHeaders(),
                });
                const result = await res.json();
                if (!res.ok || !result.status) {
                    throw new Error(result.message || "Failed to load template");
                }
                if (cancelled) return;
                const data = result.data;
                setTemplateId(data.id);
                setTitle(data.title || "");
                setSubject(data.subject || "");
                setPreviewText(data.preview_text || "");
                setDesignJson(data.design_json || null);
                setLegacyHtml(data.message || "");
            } catch (e) {
                flash("error", e.message || "Failed to load template");
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [id, authHeaders]);

    const ensureTemplateRecord = async () => {
        if (templateId) return templateId;

        const res = await fetch(apiRoutes.createMarketingTemplate, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
                title: title.trim() || "Untitled marketing template",
                subject: subject.trim() || "Untitled subject",
                preview_text: previewText || null,
                message: "<p></p>",
                design_json: null,
                editor: "postafly",
            }),
        });
        const result = await res.json();
        if (!res.ok || !result.status) {
            throw new Error(result.message || "Failed to create template");
        }
        const newId = result.data.id;
        setTemplateId(newId);
        navigate(`/templates/marketing/builder/${newId}`, { replace: true });
        return newId;
    };

    const handleSave = async () => {
        if (!title.trim() || !subject.trim()) {
            flash("error", "Title and subject are required.");
            return;
        }
        if (!builderRef.current?.isReady?.()) {
            flash("error", "Builder is not ready yet.");
            return;
        }

        setSaving(true);
        try {
            const exported = await builderRef.current.exportHtml();
            if (builderRef.current.isLegacy?.() && (!exported.html || !exported.design || exported.design._legacy)) {
                flash("error", "Legacy Unlayer design: start a fresh PostaFly design before saving, or keep existing HTML for campaigns.");
                setSaving(false);
                return;
            }

            const currentId = await ensureTemplateRecord();
            const html = exported.html || compileEmailHtml(exported.design);

            const res = await fetch(apiRoutes.saveMarketingTemplateDesign(currentId), {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({
                    design_json: exported.design,
                    message: html,
                    preview_text: previewText || null,
                }),
            });
            const result = await res.json();
            if (!res.ok || !result.status) {
                throw new Error(result.message || "Failed to save design");
            }

            await fetch(apiRoutes.updateMarketingTemplate(currentId), {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({
                    title: title.trim(),
                    subject: subject.trim(),
                    preview_text: previewText || null,
                    editor: "postafly",
                }),
            });

            setDesignJson(exported.design);
            flash("success", "Template design saved. Campaigns will use the exported HTML.");
        } catch (e) {
            flash("error", e.message || "Save failed");
        } finally {
            setSaving(false);
        }
    };

    const handlePreview = async () => {
        if (!builderRef.current?.isReady?.()) {
            flash("error", "Builder is not ready yet.");
            return;
        }
        try {
            const exported = await builderRef.current.exportHtml();
            const html = exported.html || compileEmailHtml(exported.design);
            const res = await fetch(apiRoutes.previewMarketingTemplate, {
                method: "POST",
                headers: authHeaders(),
                body: JSON.stringify({ message: html }),
            });
            const result = await res.json();
            if (!res.ok || !result.status) {
                throw new Error(result.message || "Preview failed");
            }
            setPreviewHtml(result.data.html || html);
            setShowPreview(true);
        } catch (e) {
            flash("error", e.message || "Preview failed");
        }
    };

    return (
        <AppLayout>
            <div className="container-fluid">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                    <div>
                        <h4 className="mb-1">PostaFly Email Builder</h4>
                        <p className="text-muted mb-0 small">
                            First-party drag-and-drop designer for marketing templates. Transactional email is unchanged.
                        </p>
                    </div>
                    <div className="d-flex flex-wrap gap-2">
                        <Link to="/templates/marketing" className="btn btn-outline-secondary">
                            Back to templates
                        </Link>
                        <button type="button" className="btn btn-outline-primary" onClick={handlePreview} disabled={loading || saving}>
                            Preview HTML
                        </button>
                        <button type="button" className="btn btn-primary" onClick={handleSave} disabled={loading || saving}>
                            {saving ? "Saving…" : "Save design"}
                        </button>
                    </div>
                </div>

                {message.text && (
                    <div className={`alert alert-${message.type === "error" ? "danger" : "success"}`} role="alert">
                        {message.text}
                    </div>
                )}

                <div className="card mb-3">
                    <div className="card-body">
                        <div className="row g-3">
                            <div className="col-md-4">
                                <label className="form-label">Title</label>
                                <input className="form-control" value={title} onChange={(e) => setTitle(e.target.value)} disabled={loading} />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label">Subject</label>
                                <input className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)} disabled={loading} />
                            </div>
                            <div className="col-md-4">
                                <label className="form-label">Preview text (optional)</label>
                                <input className="form-control" value={previewText} onChange={(e) => setPreviewText(e.target.value)} disabled={loading} maxLength={255} />
                            </div>
                        </div>
                    </div>
                </div>

                {loading ? (
                    <div className="text-center py-5 text-muted">Loading template…</div>
                ) : (
                    <EmailMarketingBuilder
                        ref={builderRef}
                        designJson={designJson}
                        legacyHtml={legacyHtml}
                        onReady={() => setBuilderReady(true)}
                        minHeight="72vh"
                    />
                )}

                {builderReady && (
                    <p className="small text-muted mt-2 mb-0">
                        Builder ready. Save stores design JSON for re-editing and exports table-based HTML into <code>message</code> for campaigns.
                    </p>
                )}
            </div>

            {showPreview && (
                <div className="modal fade show d-block" tabIndex="-1" style={{ background: "rgba(0,0,0,.45)" }} onClick={() => setShowPreview(false)}>
                    <div className="modal-dialog modal-xl modal-dialog-scrollable" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Compiled email HTML preview</h5>
                                <button type="button" className="btn-close" onClick={() => setShowPreview(false)} />
                            </div>
                            <div className="modal-body">
                                <iframe title="Email preview" srcDoc={previewHtml} style={{ width: "100%", minHeight: "70vh", border: 0 }} />
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
};

export default MarketingTemplateBuilder;
