import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiRoutes from "../routes/api/apiRoutes";
import AppLayout from "../components/Layouts/AppLayout";
import { unwrapLastPage, unwrapPagedRows, authGetHeaders } from "../utils/listResponse";
import { FastArrowLeft, Search, Trash } from "../utils/icons";

const channelLabel = (channel) => {
    if (channel === "transactional") return "Transactional";
    if (channel === "all") return "All emails";
    return "Marketing";
};

const UnsubscribedEmails = () => {
    const token = localStorage.getItem("auth_token");
    const navigate = useNavigate();

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [channel, setChannel] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const fetchRows = useCallback(async (page = 1, search = searchQuery, channelFilter = channel) => {
        setLoading(true);
        try {
            const query = new URLSearchParams({
                page: String(page),
                per_page: "20",
                _ts: String(Date.now()),
                ...(search ? { search } : {}),
                ...(channelFilter ? { channel: channelFilter } : {}),
            });

            const response = await fetch(`${apiRoutes.getUnsubscribedEmails}?${query}`, {
                method: "GET",
                cache: "no-store",
                headers: authGetHeaders(token),
            });
            const result = await response.json();
            setRows(unwrapPagedRows(result));
            setTotalPages(unwrapLastPage(result));
            setCurrentPage(page);
        } catch (error) {
            console.error("Failed to fetch unsubscribed emails", error);
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [token, searchQuery, channel]);

    useEffect(() => {
        fetchRows(1);
    }, [fetchRows]);

    const formatDate = (value) => {
        if (!value) return "—";
        const date = new Date(String(value).replace(" ", "T"));
        if (Number.isNaN(date.getTime())) return value;
        return date.toLocaleString();
    };

    const handleResubscribe = async (id) => {
        if (!window.confirm("Re-subscribe this email so they can receive mail again?")) {
            return;
        }

        try {
            const response = await fetch(apiRoutes.deleteUnsubscribedEmail, {
                method: "POST",
                headers: {
                    ...authGetHeaders(token),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id }),
            });
            const result = await response.json();
            if (!response.ok || !result.status) {
                alert(result.message || "Unable to re-subscribe this email.");
                return;
            }
            fetchRows(currentPage);
        } catch (error) {
            console.error(error);
            alert("Unable to re-subscribe this email.");
        }
    };

    return (
        <AppLayout>
            <div className="m-1 row mb-3">
                <div className="col-5">
                    <h4 className="main-title f-s-26">Unsubscribed Emails</h4>
                </div>
                <div className="col-7">
                    <div className="d-flex justify-content-end gap-10">
                        <button type="button" onClick={() => navigate("/leads")} className="btn btn-primary b-r-22">
                            <FastArrowLeft /> Back to Leads
                        </button>
                    </div>
                </div>
            </div>

            <div className="card">
                <div className="card-header">
                    <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <h5 className="mb-0">Customers who unsubscribed</h5>
                        <div className="d-flex gap-2 align-items-center">
                            <select
                                className="form-select form-select-sm"
                                style={{ width: "180px" }}
                                value={channel}
                                onChange={(e) => {
                                    setChannel(e.target.value);
                                    fetchRows(1, searchQuery, e.target.value);
                                }}
                            >
                                <option value="">All channels</option>
                                <option value="marketing">Marketing</option>
                                <option value="transactional">Transactional</option>
                                <option value="all">All emails</option>
                            </select>
                            <div className="app-form app-icon-form mb-0">
                                <div className="position-relative icon-input-form">
                                    <input
                                        aria-label="Search"
                                        className="form-control search-filter"
                                        placeholder="Search email..."
                                        type="search"
                                        value={searchQuery}
                                        onChange={(e) => {
                                            setSearchQuery(e.target.value);
                                            fetchRows(1, e.target.value, channel);
                                        }}
                                    />
                                    <Search className="svg-dark" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Email</th>
                                    <th>Channel</th>
                                    <th>Source</th>
                                    <th>Unsubscribed At</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="6" className="text-center">Loading...</td>
                                    </tr>
                                ) : rows.length > 0 ? (
                                    rows.map((row, index) => (
                                        <tr key={row.id}>
                                            <td>{(currentPage - 1) * 20 + index + 1}</td>
                                            <td>{row.email}</td>
                                            <td>
                                                <span className="badge bg-secondary">{channelLabel(row.channel)}</span>
                                            </td>
                                            <td className="text-capitalize">{row.source || "—"}</td>
                                            <td>{formatDate(row.unsubscribed_at)}</td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="btn btn-sm btn-outline-danger"
                                                    title="Re-subscribe"
                                                    onClick={() => handleResubscribe(row.id)}
                                                >
                                                    <Trash width={14} /> Re-subscribe
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="text-center">
                                            No unsubscribed emails yet. When a customer clicks Unsubscribe in an email, they will appear here.
                                        </td>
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
                                onClick={() => fetchRows(currentPage - 1)}
                            >
                                Prev
                            </button>
                            <span className="align-self-center">Page {currentPage} / {totalPages}</span>
                            <button
                                type="button"
                                className="btn btn-sm btn-outline-primary"
                                disabled={currentPage >= totalPages}
                                onClick={() => fetchRows(currentPage + 1)}
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
};

export default UnsubscribedEmails;
