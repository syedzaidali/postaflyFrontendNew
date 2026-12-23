import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiRoutes from "../routes/api/apiRoutes";
import AppLayout from "../components/Layouts/AppLayout";
import { unwrapLastPage, unwrapPagedRows, authGetHeaders } from "../utils/listResponse";
import { FastArrowLeft, Mail } from "../utils/icons";

const LeadEmailChecker = () => {
    const token = localStorage.getItem("auth_token");
    const navigate = useNavigate();

    const [imports, setImports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [selectedImport, setSelectedImport] = useState(null);

    const fetchImports = useCallback(async (page = 1) => {
        setLoading(true);
        try {
            const query = new URLSearchParams({
                page: String(page),
                per_page: "15",
                _ts: String(Date.now()),
            });
            const response = await fetch(`${apiRoutes.getLeadImports}?${query}`, {
                method: "GET",
                cache: "no-store",
                headers: authGetHeaders(token),
            });
            const result = await response.json();
            setImports(unwrapPagedRows(result));
            setTotalPages(unwrapLastPage(result));
            setCurrentPage(page);
        } catch (error) {
            console.error("Failed to fetch lead imports", error);
            setImports([]);
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        fetchImports(1);
    }, [fetchImports]);

    const openImportDetail = async (importId) => {
        setDetailLoading(true);
        try {
            const response = await fetch(`${apiRoutes.getLeadImport}/${importId}?_ts=${Date.now()}`, {
                method: "GET",
                cache: "no-store",
                headers: authGetHeaders(token),
            });
            const result = await response.json();
            if (response.ok && result.status && result.data) {
                setSelectedImport(result.data);
            } else {
                alert(result.message || "Unable to load import details.");
            }
        } catch (error) {
            console.error("Failed to load import detail", error);
            alert("Unable to load import details.");
        } finally {
            setDetailLoading(false);
        }
    };

    const formatDate = (value) => {
        if (!value) return "—";
        const date = new Date(value.replace(" ", "T"));
        if (Number.isNaN(date.getTime())) return value;
        return date.toLocaleString();
    };

    const statusBadge = (status) => {
        const map = {
            completed: "bg-success",
            processing: "bg-primary",
            pending: "bg-secondary",
            failed: "bg-danger",
        };
        return map[status] || "bg-secondary";
    };

    return (
        <AppLayout>
            <div className="m-1 row mb-3">
                <div className="col-5">
                    <h4 className="main-title f-s-26">Email Checker</h4>
                </div>
                <div className="col-7">
                    <div className="d-flex justify-content-end gap-10">
                        <button type="button" onClick={() => navigate("/leads")} className="btn btn-primary b-r-22">
                            <FastArrowLeft /> Back to Leads
                        </button>
                    </div>
                </div>
            </div>

            <div className="row">
                <div className={selectedImport ? "col-lg-5" : "col-12"}>
                    <div className="card">
                        <div className="card-header">
                            <h5 className="mb-0 d-flex align-items-center gap-2">
                                <Mail width={18} /> Import History
                            </h5>
                        </div>
                        <div className="card-body">
                            <div className="table-responsive">
                                <table className="table align-middle mb-0">
                                    <thead>
                                        <tr>
                                            <th>Import Time</th>
                                            <th>Group</th>
                                            <th>Total</th>
                                            <th>Valid</th>
                                            <th>Invalid</th>
                                            <th>Status</th>
                                            <th>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {loading ? (
                                            <tr>
                                                <td colSpan="7" className="text-center">Loading...</td>
                                            </tr>
                                        ) : imports.length > 0 ? (
                                            imports.map((item) => (
                                                <tr key={item.id} className={selectedImport?.id === item.id ? "table-active" : ""}>
                                                    <td>{formatDate(item.created_at)}</td>
                                                    <td>{item.group_title || "—"}</td>
                                                    <td>{item.total_rows ?? 0}</td>
                                                    <td className="text-success f-w-600">{item.valid_count ?? 0}</td>
                                                    <td className="text-danger f-w-600">{item.invalid_count ?? 0}</td>
                                                    <td>
                                                        <span className={`badge ${statusBadge(item.status)} text-capitalize`}>
                                                            {item.status || "—"}
                                                        </span>
                                                    </td>
                                                    <td>
                                                        <button
                                                            type="button"
                                                            className="btn btn-sm btn-primary b-r-22"
                                                            onClick={() => openImportDetail(item.id)}
                                                            disabled={detailLoading}
                                                        >
                                                            View
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="7" className="text-center">No imports found yet.</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {totalPages > 1 && (
                                <div className="d-flex justify-content-end gap-2 mt-3">
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-primary"
                                        disabled={currentPage <= 1}
                                        onClick={() => fetchImports(currentPage - 1)}
                                    >
                                        Prev
                                    </button>
                                    <span className="align-self-center">Page {currentPage} / {totalPages}</span>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-outline-primary"
                                        disabled={currentPage >= totalPages}
                                        onClick={() => fetchImports(currentPage + 1)}
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {selectedImport && (
                    <div className="col-lg-7">
                        <div className="card">
                            <div className="card-header d-flex justify-content-between align-items-center">
                                <div>
                                    <h5 className="mb-1">Import Details</h5>
                                    <div className="text-muted f-s-12">
                                        {formatDate(selectedImport.created_at)} · Group: {selectedImport.group_title || "—"}
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-secondary b-r-22"
                                    onClick={() => setSelectedImport(null)}
                                >
                                    Close
                                </button>
                            </div>
                            <div className="card-body">
                                <div className={`alert ${selectedImport.invalid_count > 0 ? "alert-warning" : "alert-success"}`}>
                                    Import completed for {selectedImport.total_rows} lead{selectedImport.total_rows === 1 ? "" : "s"}:{" "}
                                    <strong>{selectedImport.valid_count} valid</strong> and{" "}
                                    <strong>{selectedImport.invalid_count} invalid</strong>.
                                </div>

                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <div className="card h-100 shadow-none border">
                                            <div className="card-header py-2">
                                                <h6 className="mb-0 text-success">
                                                    Valid Emails ({selectedImport.valid_count})
                                                </h6>
                                            </div>
                                            <div className="card-body p-0">
                                                <div className="table-responsive" style={{ maxHeight: "360px", overflowY: "auto" }}>
                                                    <table className="table table-sm align-middle mb-0">
                                                        <thead>
                                                            <tr>
                                                                <th style={{ width: "60px" }}>#</th>
                                                                <th>Email</th>
                                                                <th style={{ width: "90px" }}>Status</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {(selectedImport.valid_emails || []).length > 0 ? (
                                                                selectedImport.valid_emails.map((email, index) => (
                                                                    <tr key={`valid-${email}-${index}`}>
                                                                        <td>{index + 1}</td>
                                                                        <td>{email}</td>
                                                                        <td><span className="badge bg-success">Valid</span></td>
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td colSpan="3" className="text-center text-muted py-3">No valid emails</td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="col-md-6">
                                        <div className="card h-100 shadow-none border">
                                            <div className="card-header py-2">
                                                <h6 className="mb-0 text-danger">
                                                    Invalid Emails ({selectedImport.invalid_count})
                                                </h6>
                                            </div>
                                            <div className="card-body p-0">
                                                <div className="table-responsive" style={{ maxHeight: "360px", overflowY: "auto" }}>
                                                    <table className="table table-sm align-middle mb-0">
                                                        <thead>
                                                            <tr>
                                                                <th style={{ width: "60px" }}>#</th>
                                                                <th>Email</th>
                                                                <th style={{ width: "90px" }}>Status</th>
                                                            </tr>
                                                        </thead>
                                                        <tbody>
                                                            {(selectedImport.invalid_emails || []).length > 0 ? (
                                                                selectedImport.invalid_emails.map((email, index) => (
                                                                    <tr key={`invalid-${email}-${index}`}>
                                                                        <td>{index + 1}</td>
                                                                        <td>{email}</td>
                                                                        <td><span className="badge bg-danger">Invalid</span></td>
                                                                    </tr>
                                                                ))
                                                            ) : (
                                                                <tr>
                                                                    <td colSpan="3" className="text-center text-muted py-3">No invalid emails</td>
                                                                </tr>
                                                            )}
                                                        </tbody>
                                                    </table>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
};

export default LeadEmailChecker;
