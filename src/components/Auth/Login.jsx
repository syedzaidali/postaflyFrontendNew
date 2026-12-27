import React, { useState, useEffect } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import apiRoutes from '../../routes/api/apiRoutes';
import { goToAdminHome } from "../../constants/DomainRoutes";
import { getTenantHomePath } from "../../utils/roleBasedAccess";
import { apiRequest, getErrorMessage } from "../../api/http";
import { loadSession, logoutSession, persistSession, redirectAfterLogin } from "../../api/session";
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import { useNavigate } from "react-router-dom";

const Login = () => {
    const [email, setEmail]       = useState("");
    const [password, setPassword] = useState("");
    const navigate                = useNavigate();
    const [recaptchaEnabled, setRecaptchaEnabled] = useState(false);
    const [recaptchaSiteKey, setRecaptchaSiteKey] = useState("");
    const [recaptchaToken, setRecaptchaToken] = useState("");

    const [displayMessageError, setDisplayMessageError] = useState(false);
    const [displayMessageSuccess, setDisplayMessageSuccess] = useState(false);
    const [messageText, setMessageText] = useState("");

    const [btnLoader, setBtnLoader] = useState(false);

    useEffect(() => {
        if (displayMessageError) {
            const timer = setTimeout(() => {
                setDisplayMessageError(true);
            }, 500); 

            return () => clearTimeout(timer);
        } else {
            setMessageText(false); 
        }

        if (displayMessageSuccess) {
            const timer = setTimeout(() => {
                setDisplayMessageSuccess(true);
            }, 500); 

            return () => clearTimeout(timer);
        } else {
            setMessageText(false); 
        }
    }, [displayMessageError, displayMessageSuccess]);

    useEffect(() => {
        let cancelled = false;

        loadSession()
            .then(async (me) => {
                if (cancelled || !me) return;
                persistSession(me);
                if (me.role === 'DISTRIBUTOR_ADMIN') {
                    await logoutSession();
                    if (!cancelled) showError("Distributor accounts are not available in this app yet.");
                    return;
                }
                redirectAfterLogin(navigate, goToAdminHome, getTenantHomePath);
            })
            .catch(() => {});

        apiRequest(apiRoutes.publicPlatformSettings)
            .then((settings) => {
                if (cancelled || !settings) return;
                setRecaptchaEnabled(!!settings.recaptchaEnabled && !!settings.recaptchaSiteKey);
                setRecaptchaSiteKey(settings.recaptchaSiteKey || "");
            })
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [navigate]);

    const showError = (message) => {
        setDisplayMessageError(true);
        setMessageText(message);
        setTimeout(() => {
            setDisplayMessageError(false);
            setMessageText('');
        }, 8000);
    };
    
    const handleLogin = async (e) => {
        e.preventDefault();
        setBtnLoader(true);
        NProgress.start();

        if (recaptchaEnabled && !recaptchaToken) {
            showError("Please complete the reCAPTCHA.");
            setBtnLoader(false);
            NProgress.done();
            return;
        }

        const body = {
            email,
            password,
            ...(recaptchaEnabled ? { recaptchaToken } : {}),
        };

        try {
            const data = await apiRequest(apiRoutes.login, {
                method: "POST",
                body,
            });

            if (data?.mfaRequired) {
                localStorage.setItem('temp_user_email', email);
                localStorage.setItem('mfa_token', data.mfaToken);
                navigate('/verify-otp');
                return;
            }

            const me = await loadSession();
            if (!me) {
                showError("Signed in, but the session could not be loaded. Please try again.");
                return;
            }

            if (me.role === 'DISTRIBUTOR_ADMIN') {
                await logoutSession();
                showError("Distributor accounts are not available in this app yet.");
                return;
            }

            redirectAfterLogin(navigate, goToAdminHome, getTenantHomePath);
        } catch (err) {
            if (err.error === 'email_not_verified') {
                localStorage.setItem('temp_user_email', email);
                navigate('/verify-otp');
                return;
            }
            showError(getErrorMessage(err, "Login failed. Please try again."));
        } finally {
            NProgress.done();
            setBtnLoader(false);
        }
    };

    useEffect(() => {
        document.body.classList.add("sign-in-bg");
    });
    
    return (
        <div className="container">
            <div className="row sign-in-content-bg">
                <div className="col-lg-6 image-contentbox d-none d-lg-block">
                    <div className="form-container">
                        <div className="signup-content mt-4">
                            <span>
                                <img src="/images/logo-postafly.png" alt="Logo" className="img-fluid" />
                            </span>
                        </div>
                        
                        <div className="signup-bg-img">
                            <img src="/images/login-01.png" alt="Background" className="img-fluid" />
                        </div>
                    </div>
                </div>

                <div className="col-lg-6 form-contentbox">
                    <div className="form-container">
                        <form className="app-form rounded-control" method="POST" onSubmit={handleLogin}>
                            <div className="row">
                                <div className="col-12">
                                    <div className="mb-5 text-center text-lg-start">
                                        <h2 className="text-primary-dark f-w-600">Welcome To Postafly! </h2>
                                        <p>Sign in with your data that you enterd during your registration</p>
                                    </div>
                                </div>

                                {displayMessageSuccess && (
                                    <div className="col-12">
                                        <div className="alert alert-light-success" role="alert">
                                            {messageText || "Settings completed successfully!"}
                                        </div>
                                    </div>
                                )}

                                {displayMessageError && (
                                    <div className="col-12">
                                        <div className="alert alert-light-danger" role="alert">
                                            {messageText || "Something went wrong. Please try again."}
                                        </div>
                                    </div>
                                )}

                                <div className="col-12">
                                    <div className="mb-3 text-left">
                                        <label htmlFor="email" className="mb-1">Email</label>
                                        <input 
                                            type="email" className="form-control" 
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            id="email" placeholder="Enter Your Email" 
                                        />
                                    </div>
                                </div>
             

                                <div className="col-12">
                                    <div className="mb-3 text-left">
                                        <label htmlFor="password" className="mb-1">Password</label>
                                        <a className="link-primary-dark float-end mb-1" href="/reset-password">Forgot Password?</a>
                                        <input type="password" className="form-control" id="password" 
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)} 
                                        required
                                        placeholder="Enter Your Password" />
                                    </div>
                                </div>

                                {recaptchaEnabled && (
                                    <div className="col-12">
                                        <div className="mb-3 d-flex justify-content-center">
                                            <ReCAPTCHA
                                                sitekey={recaptchaSiteKey}
                                                onChange={(value) => setRecaptchaToken(value || "")}
                                            />
                                        </div>
                                    </div>
                                )}

                                <div className="col-12">
                                    <div className="mb-3">
                                        <button type="submit" className="btn btn-light-primary w-100" disabled={btnLoader}>
                                            {btnLoader ? (
                                                <div className="left d-flex align-items-center justify-content-center">
                                                    <span aria-hidden="true" className="spinner-border spinner-border-sm me-2 ms-2" role="status"></span>
                                                    Processing
                                                </div>
                                            ) : (
                                                <>
                                                    Sign In
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>

                                <div className="col-12">
                                    <div className="text-center">
                                        Don't Have Your Account yet?{" "}
                                        <a className="link-primary-dark text-decoration-underline" href="/register">
                                        Sign up
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
