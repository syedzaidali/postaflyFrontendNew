import React, { useState, useEffect } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import apiRoutes from '../../routes/api/apiRoutes';
import { goToAdminHome } from "../../constants/DomainRoutes";
import { apiRequest, getErrorMessage } from "../../api/http";
import { getTenantHomePath } from "../../utils/roleBasedAccess";
import { loadSession, logoutSession, persistSession, redirectAfterLogin } from "../../api/session";
import NProgress from 'nprogress';
import 'nprogress/nprogress.css';
import {
    Facebook,
    Google,
    CheckCircle,
    Xmark,
    Eye,
    EyeClosed,
  } from '../../utils/icons';
import { useNavigate } from "react-router-dom";

const RegisterForm = () => {
    const [name, setName]                       = useState("");
    const [email, setEmail]                     = useState("");
    const [accountType, setAccountType]         = useState("");
    const [password, setPassword]               = useState("");
    const [passwordConfirm, setPasswordConfirm] = useState("");
    const [recaptchaEnabled, setRecaptchaEnabled] = useState(false);
    const [recaptchaSiteKey, setRecaptchaSiteKey] = useState("");
    const [recaptchaToken, setRecaptchaToken] = useState("");
    const [minPasswordLength, setMinPasswordLength] = useState(12);

    const [error, setError]       = useState("");
    const [success, setSuccess]   = useState("");
    const [isLoader, setIsLoader] = useState(false);

    const navigate = useNavigate();

    const [isPasswordFocused, setIsPasswordFocused]           = useState(false);
    const [passwordVisible, setPasswordVisible]               = useState(false);
    const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
    
    const checkPasswordRules = (password) => {
        return {
            length: password.length >= minPasswordLength,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
        };
    };

    const getPasswordStrength = (password) => {
        const rules = checkPasswordRules(password);

        const passed = Object.values(rules).filter(Boolean).length;

        if (passed <= 2) return "Weak";
        if (passed <= 4) return "Medium";

        return "Strong";
    };

    const PasswordRulesBox = ({ password }) => {
        const rules = checkPasswordRules(password);
        const strength = getPasswordStrength(password);

        const renderRule = (label, valid) => (
            <div style={{ color: valid ? "green" : "red" }}>
            {valid ? <CheckCircle width="14" /> : <Xmark width="14" />} {label}
            </div>
        );

        return (
            <div className="p-4 border rounded mt-2 bg-light-subtle">
            {renderRule(`Minimum ${minPasswordLength} characters`, rules.length)}
            {renderRule("At least one uppercase letter", rules.uppercase)}
            {renderRule("At least one lowercase letter", rules.lowercase)}
            {renderRule("At least one number", rules.number)}
            {renderRule("At least one special character", rules.special)}

            <div className="mt-2 fw-bold">
                Strength:{" "}
                <span
                style={{
                    color:
                    strength === "Weak"
                        ? "red"
                        : strength === "Medium"
                        ? "orange"
                        : "green",
                }}
                >
                {strength}
                </span>
            </div>
            </div>
        );
    };

    const isFormValid = () => {
        const rules = checkPasswordRules(password);
        const passwordValid = Object.values(rules).every(Boolean);
        const passwordsMatch = password === passwordConfirm;

        return (
            name.trim() !== "" &&
            email.trim() !== "" &&
            accountType !== "" &&
            password !== "" &&
            passwordConfirm !== "" &&
            passwordValid &&
            passwordsMatch
        );
    };

    useEffect(() => {
        let cancelled = false;
        loadSession()
            .then(async (me) => {
                if (cancelled || !me) return;
                persistSession(me);
                if (me.role === 'DISTRIBUTOR_ADMIN') {
                    await logoutSession();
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
                if (settings.minPasswordLength) {
                    setMinPasswordLength(Math.max(12, Number(settings.minPasswordLength) || 12));
                }
            })
            .catch(() => {});

        return () => {
            cancelled = true;
        };
    }, [navigate]);

    const handleRegister = async (e) => {
        e.preventDefault();
        setIsLoader(true);
        setError(null);
        NProgress.start();

        if (recaptchaEnabled && !recaptchaToken) {
            setError("Please complete the reCAPTCHA.");
            setIsLoader(false);
            NProgress.done();
            return;
        }

        const body = {
            fullName: name,
            email,
            password,
            accountType,
            ...(recaptchaEnabled ? { recaptchaToken } : {}),
        };

        try {
            const data = await apiRequest(apiRoutes.register, {
                method: "POST",
                body,
            });

            localStorage.setItem('temp_user_email', data?.email || email);
            setSuccess("Check your email for a confirmation code.");
            navigate('/verify-otp');
        } catch (error) {
            setError(getErrorMessage(error, "Registration failed. Please try again."));
        } finally {
            setIsLoader(false);
            NProgress.done();
            if (recaptchaEnabled && window.grecaptcha) {
                window.grecaptcha.reset();
            }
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
                        <form className="app-form rounded-control" method="POST" onSubmit={handleRegister}>
                            <div className="row">
                                <div className="col-12">
                                    <div className="mb-5 text-center text-lg-start">
                                        <h2 className="text-primary-dark f-w-600">Create a New Account</h2>
                                        <p>Register using your details below.</p>
                                    </div>
                                </div>

                                {success && (
                                    <div className="col-12">
                                        <div className="alert alert-light-success" role="alert">
                                            {success}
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
                                    <div className="mb-3 text-left">
                                        <label className="mb-1">Full Name</label>
                                        <input 
                                            type="text" 
                                            className="form-control"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            required
                                            placeholder="Enter Your Name"
                                        />
                                    </div>
                                </div>

                                <div className="col-12">
                                    <div className="mb-3 text-left">
                                        <label className="mb-1">Work Email Address</label>
                                        <input 
                                            type="email" 
                                            className="form-control"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            required
                                            placeholder="Enter Your Email"
                                        />
                                    </div>
                                </div>

                                <div className="col-12">
                                    <div className="mb-3 text-left">
                                        <label className="mb-1">Account Type</label>
                                        <div className="check-container">
                                            <label className="check-box">
                                                <input 
                                                    type="radio" 
                                                    name="account_type"
                                                    value="transaction_email"
                                                    checked={accountType === "transaction_email"}
                                                    onChange={(e) => setAccountType(e.target.value)}
                                                    required
                                                />{" "}
                                                <span className="radiomark light-primary mr-2"></span>
                                                <span className="text-secondary">Transaction Email</span>
                                            </label>
                                            <label className="check-box">
                                                <input 
                                                    type="radio" 
                                                    name="account_type"
                                                    value="email_marketing"
                                                    checked={accountType === "email_marketing"}
                                                    onChange={(e) => setAccountType(e.target.value)}
                                                    required
                                                />{" "}
                                                <span className="radiomark light-primary mr-2"></span>
                                                <span className="text-secondary"> Email Marketing</span>
                                            </label>
                                            <label className="check-box">
                                                <input 
                                                    type="radio" 
                                                    name="account_type"
                                                    value="both"
                                                    checked={accountType === "both"}
                                                    onChange={(e) => setAccountType(e.target.value)}
                                                    required
                                                />{" "}
                                                <span className="radiomark light-primary mr-2"></span>
                                                <span className="text-secondary"> Both</span>
                                            </label>
                                        </div>
                                    </div>
                                </div>


                                <div className="col-12">
                                    <div className="mb-3 text-left">
                                        <i className="iconoir-eye"></i>
                                        <label className="mb-1">Password</label>
                                        <div className="input-icon-btn">
                                            <input 
                                                type={passwordVisible ? "text" : "password"}
                                                className="form-control"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                onFocus={() => setIsPasswordFocused(true)}
                                                onBlur={() => setIsPasswordFocused(false)}
                                                required
                                                placeholder="Enter Password"
                                            />
                                            <a 
                                                href="#" 
                                                onClick={(e) => {e.preventDefault(); setPasswordVisible(!passwordVisible)}} 
                                                className={`icon-btn ${passwordVisible ? "text-primary" : "text-light"}`}
                                            >
                                                {passwordVisible ? <Eye width={22} /> : <EyeClosed width={22} />}
                                            </a>
                                        </div>
                                        {isPasswordFocused && password && <PasswordRulesBox password={password} />}
                                    </div>
                                </div>

                                <div className="col-12">
                                    <div className="mb-3 text-left">
                                        <label className="mb-1">Confirm Password</label>
                                        <div className="input-icon-btn">
                                            <input 
                                                type={confirmPasswordVisible ? "text" : "password"}
                                                className="form-control"
                                                value={passwordConfirm}
                                                onChange={(e) => setPasswordConfirm(e.target.value)}
                                                required
                                                placeholder="Confirm Password"
                                            />
                                            <a 
                                                href="#"  
                                                onClick={(e) => {e.preventDefault(); setConfirmPasswordVisible(!confirmPasswordVisible)}} 
                                                className={`icon-btn ${confirmPasswordVisible ? "text-primary" : "text-light"}`}
                                            >
                                                {confirmPasswordVisible ? <Eye width={22} /> : <EyeClosed width={22} />}
                                            </a>
                                        </div>

                                        {passwordConfirm && (
                                            <div
                                                className="mt-1"
                                                style={{ color: password === passwordConfirm ? "green" : "red" }}
                                            >
                                                {password === passwordConfirm ? (
                                                    <span style={{ color: "green" }}>
                                                        <CheckCircle width="14" className="me-1" />
                                                        Passwords match
                                                    </span>
                                                    ) : (
                                                    <span style={{ color: "red" }}>
                                                        <Xmark width="14" className="me-1" />
                                                        Passwords do not match
                                                    </span>
                                                    )}
                                                </div>
                                        )}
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
                                        <button 
                                            type="submit" 
                                            disabled={!isFormValid()} 
                                            className="btn btn-light-primary w-100"
                                        >
                                            <div className="left d-flex align-items-center justify-content-center">
                                            Register
                                                {isLoader && (
                                                    <span aria-hidden="true" className="spinner-border spinner-border-sm me-2 ms-2" role="status"></span>
                                                )}
                                            </div>
                                        </button>
                                    </div>
                                </div>

                                <div className="col-12">
                                    <div className="text-center">
                                        Already have an account?
                                        <a className="link-primary-dark text-decoration-underline" href="/login">
                                        Login
                                        </a>
                                    </div>
                                </div>

                                <div className="app-divider-v justify-content-center">
                                    <p>Or sign in with</p>
                                </div>

                                <div className="col-12">
                                    <div className="text-center">
                                        <button className="btn btn-light-facebook icon-btn b-r-22 m-1">
                                            <Facebook size={16} />
                                        </button>
                                        <button className="btn btn-light-gmail icon-btn b-r-22 m-1">
                                            <Google size={16} />
                                        </button>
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

export default RegisterForm;
