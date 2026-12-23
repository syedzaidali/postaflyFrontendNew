import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import apiRoutes from "../routes/api/apiRoutes";

const channelLabel = (channel) => {
    if (channel === "transactional") return "transactional emails";
    if (channel === "all") return "all emails";
    return "marketing emails";
};

const Unsubscribe = () => {
    const location = useLocation();
    const token = new URLSearchParams(location.search).get("token") || "";

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [email, setEmail] = useState("");
    const [channel, setChannel] = useState("marketing");
    const [alreadyUnsubscribed, setAlreadyUnsubscribed] = useState(false);
    const [alsoAll, setAlsoAll] = useState(false);

    useEffect(() => {
        const load = async () => {
            if (!token) {
                setError("Missing unsubscribe token.");
                setLoading(false);
                return;
            }

            try {
                const response = await fetch(`${apiRoutes.unsubscribeInfo}?token=${encodeURIComponent(token)}`, {
                    method: "GET",
                    headers: {
                        Accept: "application/json",
                    },
                });
                const result = await response.json();

                if (!response.ok || !result.status) {
                    setError(result.message || "This unsubscribe link is invalid or has expired.");
                    return;
                }

                setEmail(result.data.email || "");
                setChannel(result.data.channel || "marketing");
                setAlreadyUnsubscribed(!!result.data.already_unsubscribed);
            } catch (err) {
                setError("Unable to load unsubscribe details. Please try again.");
            } finally {
                setLoading(false);
            }
        };

        load();
    }, [token]);

    const handleConfirm = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        setSuccess("");

        try {
            const response = await fetch(apiRoutes.unsubscribeConfirm, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({
                    token,
                    also_all: alsoAll,
                }),
            });
            const result = await response.json();

            if (!response.ok || !result.status) {
                setError(result.message || "Unable to unsubscribe. Please try again.");
                return;
            }

            setSuccess(result.message || "You have been unsubscribed successfully.");
            setAlreadyUnsubscribed(true);
            if (result.data?.channel) {
                setChannel(result.data.channel);
            }
        } catch (err) {
            setError("Unable to unsubscribe. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="app-wrapper d-block">
            <div className="main-container">
                <div className="container py-5" style={{ maxWidth: "560px" }}>
                    <div className="card shadow-sm border-0">
                        <div className="card-body p-4">
                            <h3 className="mb-2">Unsubscribe</h3>
                            <p className="text-muted mb-4">
                                Manage whether you continue to receive emails from PostaFly.
                            </p>

                            {loading && <div className="text-muted">Loading...</div>}

                            {!loading && error && (
                                <div className="alert alert-danger mb-0">{error}</div>
                            )}

                            {!loading && !error && (
                                <>
                                    {success && <div className="alert alert-success">{success}</div>}

                                    {alreadyUnsubscribed && !success ? (
                                        <div className="alert alert-success mb-0">
                                            <strong>{email}</strong> is already unsubscribed from {channelLabel(channel)}.
                                        </div>
                                    ) : !success ? (
                                        <form onSubmit={handleConfirm}>
                                            <div className="mb-3">
                                                <label className="form-label">Email</label>
                                                <input className="form-control" value={email} readOnly />
                                            </div>

                                            <div className="mb-3">
                                                <label className="form-label">You will stop receiving</label>
                                                <input
                                                    className="form-control text-capitalize"
                                                    value={channelLabel(channel)}
                                                    readOnly
                                                />
                                            </div>

                                            <div className="form-check mb-4">
                                                <input
                                                    className="form-check-input"
                                                    type="checkbox"
                                                    id="alsoAll"
                                                    checked={alsoAll}
                                                    onChange={(e) => setAlsoAll(e.target.checked)}
                                                />
                                                <label className="form-check-label" htmlFor="alsoAll">
                                                    Also unsubscribe from all emails (marketing and transactional)
                                                </label>
                                            </div>

                                            <button
                                                type="submit"
                                                className="btn btn-primary b-r-22"
                                                disabled={submitting}
                                            >
                                                {submitting ? "Unsubscribing..." : "Confirm Unsubscribe"}
                                            </button>
                                        </form>
                                    ) : null}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Unsubscribe;
