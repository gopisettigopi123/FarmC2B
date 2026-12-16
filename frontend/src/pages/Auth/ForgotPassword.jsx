import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../../services';
import toast from 'react-hot-toast';
import './Auth.css';

const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ email: '', otp: '', newPassword: '', confirmPassword: '' });
  const [busy, setBusy] = useState(false);
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const requestCode = async (event) => {
    event.preventDefault(); setBusy(true);
    try { await authService.requestPasswordReset({ email: form.email }); setStep(2); toast.success('If the email exists, the OTP has been sent'); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not send reset code'); }
    finally { setBusy(false); }
  };
  const reset = async (event) => {
    event.preventDefault();
    if (form.newPassword !== form.confirmPassword) return toast.error('Passwords do not match');
    setBusy(true);
    try { await authService.resetPassword({ email: form.email, otp: form.otp, newPassword: form.newPassword }); toast.success('Password reset successfully'); navigate('/login'); }
    catch (error) { toast.error(error.response?.data?.message || 'Could not reset password'); }
    finally { setBusy(false); }
  };
  return <div className="auth-page"><div className="auth-card card"><div className="auth-header"><div className="auth-logo">🌾</div><h1>Reset your password</h1><p>{step === 1 ? 'We will send a one-time code to your email.' : 'Enter the 6-digit code from your email.'}</p></div>{step === 1 ? <form onSubmit={requestCode} className="auth-form"><label>Email<input className="form-control" type="email" name="email" required value={form.email} onChange={update} /></label><button className="btn btn-primary btn-full" disabled={busy}>{busy ? 'Sending…' : 'Send OTP'}</button></form> : <form onSubmit={reset} className="auth-form"><label>Email<input className="form-control" type="email" name="email" required value={form.email} onChange={update} /></label><label>OTP<input className="form-control" inputMode="numeric" maxLength="6" name="otp" required value={form.otp} onChange={update} /></label><label>New password<input className="form-control" type="password" name="newPassword" minLength="8" required value={form.newPassword} onChange={update} /></label><label>Confirm password<input className="form-control" type="password" name="confirmPassword" minLength="8" required value={form.confirmPassword} onChange={update} /></label><button className="btn btn-primary btn-full" disabled={busy}>{busy ? 'Resetting…' : 'Reset password'}</button><button type="button" className="btn btn-secondary btn-full" onClick={() => setStep(1)}>Send code again</button></form>}<div className="auth-footer"><Link to="/login">Back to login</Link></div></div></div>;
};
export default ForgotPassword;
