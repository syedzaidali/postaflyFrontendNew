import React, { useState, useEffect, useRef } from "react";
import apiRoutes from '../routes/api/apiRoutes';
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { useNavigate } from "react-router-dom";
import { goToAdminHome } from "../constants/DomainRoutes";
import { getTenantHomePath } from "../utils/roleBasedAccess";
import { apiRequest, getErrorMessage } from "../api/http";
import { loadSession, logoutSession, redirectAfterLogin } from "../api/session";

const OtpVerification = () => {
    const [otp, setOtp] = useState(["", "", "", "", "", ""]);
    const [error, setError] = useState("");
    const [logoUrl]    = useState("/images/logo-postafly.png");
    const inputsRef = useRef([]);
    const navigate = useNavigate();
    const mfaToken = localStorage.getItem("mfa_token");
    const signupEmail = localStorage.getItem("temp_user_email");
    const isTwoFactor = !!mfaToken;

    const [displayMessageError, setDisplayMessageError] = useState(false);
    const [displayMessageSuccess, setDisplayMessageSuccess] = useState(false);
    const [messageText, setMessageText] = useState("");

    const [btnLoader, setBtnLoader] = useState(false);
    
    const handleChange = (e, index) => {
        const value = e.target.value;
        if (!/^\d?$/.test(value)) return;

        const updatedOtp = [...otp];
        updatedOtp[index] = value;
        setOtp(updatedOtp);

        if (value && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }
    };

    const handleKeyDown = (e, index) => {
        if (e.key === "Backspace" && !otp[index] && index > 0) {
            const updatedOtp = [...otp];
            updatedOtp[index - 1] = "";
            setOtp(updatedOtp);
            inputsRef.current[index - 1]?.focus();
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setBtnLoader(true);

        const enteredOtp = otp.join("");
        if (enteredOtp.length !== 6) {
            setError("Please enter the complete 6-digit OTP.");
            setBtnLoader(false);
            return;
        }

        NProgress.start();
        setError("");

        try {
            if (isTwoFactor) {
                await apiRequest(apiRoutes.login2fa, {
                    method: "POST",
                    body: { mfaToken, code: enteredOtp },
                });
                localStorage.removeItem("mfa_token");
                localStorage.removeItem("temp_user_email");
                const me = await loadSession();
                if (!me) {
                    setError("The code was accepted, but the session could not be loaded.");
                    return;
                }
                if (me.role === 'DISTRIBUTOR_ADMIN') {
                    await logoutSession();
                    setError("Distributor accounts are not available in this app yet.");
                    return;
                }
                redirectAfterLogin(navigate, goToAdminHome, getTenantHomePath);
                return;
            }

            if (!signupEmail) {
                setError("Missing email address. Please register or sign in again.");
                return;
            }

            await apiRequest(apiRoutes.verifyOtp, {
                method: "POST",
                body: { email: signupEmail, code: enteredOtp },
            });
            localStorage.removeItem("temp_user_email");
            navigate("/login");
        } catch (err) {
            setError(getErrorMessage(err, "OTP verification failed."));
        } finally {
            NProgress.done();
            setBtnLoader(false);
        }
    };

    const handleResend = async (e) => {
        e.preventDefault();
        if (isTwoFactor) return;

        if (!signupEmail) {
            setDisplayMessageError(true);
            setMessageText("Missing email address. Please register or sign in again.");
            return;
        }

        setBtnLoader(true);
        NProgress.start();

        try {
            await apiRequest(apiRoutes.resendOtp, {
                method: "POST",
                body: { email: signupEmail },
            });

            setDisplayMessageSuccess(true);
            setMessageText("If this address can receive a code, a new email has been sent.");

            setTimeout(() => {
                setDisplayMessageSuccess(false);
                setMessageText('');
            }, 8000);
        } catch (err) {
            setDisplayMessageError(true);
            setMessageText(getErrorMessage(err, "Otp Failed to send. Please try again."));

            setTimeout(() => {
                setDisplayMessageError(false);
                setMessageText('');
            }, 8000);
        } finally {
            NProgress.done();
            setBtnLoader(false);
        }
    };

    useEffect(() => {
        document.body.classList.add("sign-in-bg");
    });
    
    return (
        <div className="container-fluid">
            <div className="row">
                <div className="col-12 p-0 ">
                    <div className="login-form-container">
                        <div className="mb-4">
                            <a className="logo d-inline-block" href="/login">
                                <img alt="#" src={logoUrl} width="250" />
                            </a>
                        </div>
                        <div className="form_container">
                            <form className="app-form rounded-control" onSubmit={handleSubmit}>
                                <div className="row">
                                    <div className="col-12">
                                        <div className="mb-5 text-center">
                                            <h2 className="text-primary-dark">{isTwoFactor ? "Two-step verification" : "Verify OTP"}</h2>
                                            <p>{isTwoFactor ? "Enter the 6-digit authenticator code" : "Enter the 6-digit code sent to the registered email"}</p>
                                        </div>
                                    </div>

                                    {displayMessageSuccess && (
                                        <div className="col-12">
                                            <div className="alert alert-light-success" role="alert">
                                                {messageText}
                                            </div>
                                        </div>
                                    )}

                                    {displayMessageError && (
                                        <div className="col-12">
                                            <div className="alert alert-light-danger" role="alert">
                                                {messageText}
                                            </div>
                                        </div>
                                    )}

                                    {error && (
                                        <div className="col-12">
                                            <div className="alert alert-light-danger" role="alert">
                                                {error}
                                            </div>
                                        </div>
                                    )}
                                    
                                    <div className="col-12">
                                        <div className="verification-box">
                                            {otp.map((digit, index) => (
                                                <div key={`otp-${index}`}>
                                                    <input
                                                        key={index}
                                                        type="text"
                                                        inputMode="numeric"
                                                        maxLength="1"
                                                        value={digit}
                                                        onChange={(e) => handleChange(e, index)}
                                                        onKeyDown={(e) => handleKeyDown(e, index)}
                                                        ref={(el) => (inputsRef.current[index] = el)}
                                                        className="form-control h-60 w-60 text-center"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    {!isTwoFactor && (
                                    <div className="col-12">
                                        <p>
                                            Did not recieve a code 
                                            <a 
                                                className="link-primary text-decoration-underline"
                                                href="#"
                                                onClick={(e) => {
                                                    e.preventDefault(); 
                                                    handleResend(e);
                                                }}
                                            >
                                            Resend!</a>
                                        </p>
                                    </div>
                                    )}
                                    <div className="col-12">
                                        <div className="mb-3">
                                            <button className="btn btn-light-primary w-100" type="submit">
                                                {btnLoader ? (
                                                    <div className="left d-flex align-items-center justify-content-center">
                                                        <span aria-hidden="true" className="spinner-border spinner-border-sm me-2 ms-2" role="status"></span>
                                                        Processing
                                                    </div>
                                                ) : (
                                                    <>
                                                        Verify
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default OtpVerification;
