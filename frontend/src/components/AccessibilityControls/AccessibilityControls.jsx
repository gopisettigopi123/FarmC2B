import { useEffect, useState } from 'react';
import { FiSettings, FiChevronDown, FiEye, FiMaximize, FiVolume2, FiWifi } from 'react-icons/fi';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useLanguage } from '../../context/LanguageContext';
import './AccessibilityControls.css';

const AccessibilityControls = () => {
  const { settings, toggle, speak } = useAccessibility();
  const { language, setLanguage, languages, currentLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => { const on = () => setOnline(true); const off = () => setOnline(false); window.addEventListener('online', on); window.addEventListener('offline', off); return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); }; }, []);
  return (
    <div className="accessibility-widget">
      <button className="accessibility-trigger" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="accessibility-panel" aria-label={t('accessibility')} title={t('accessibility')}>
        <FiSettings size={18} /><span>{currentLanguage.nativeLabel}</span><FiChevronDown size={14} />
      </button>
      {open && <div id="accessibility-panel" className="accessibility-panel" role="dialog" aria-label={t('accessibility')}>
        <label className="accessibility-label" htmlFor="farm-language"><span>{t('language')}</span><select id="farm-language" value={language} onChange={(event) => setLanguage(event.target.value)}>{languages.map((item) => <option key={item.code} value={item.code}>{item.nativeLabel} · {item.label}</option>)}</select></label>
        <button className={`accessibility-option ${settings.largeText ? 'selected' : ''}`} onClick={() => toggle('largeText')}><FiMaximize /> Larger text <span>{settings.largeText ? 'On' : 'Off'}</span></button>
        <button className={`accessibility-option ${settings.highContrast ? 'selected' : ''}`} onClick={() => toggle('highContrast')}><FiEye /> High contrast <span>{settings.highContrast ? 'On' : 'Off'}</span></button>
        <button className={`accessibility-option ${settings.reducedMotion ? 'selected' : ''}`} onClick={() => toggle('reducedMotion')}><FiSettings /> Reduce motion <span>{settings.reducedMotion ? 'On' : 'Off'}</span></button>
        <button className={`accessibility-option ${settings.lowBandwidth ? 'selected' : ''}`} onClick={() => toggle('lowBandwidth')}><FiWifi /> Data saver <span>{settings.lowBandwidth ? 'On' : 'Off'}</span></button>
        <button className="accessibility-option" onClick={() => speak(document.querySelector('main')?.innerText, currentLanguage.speechCode)}><FiVolume2 /> Read this page</button>
        <div className={`network-status ${online ? 'online' : 'offline'}`} role="status">{online ? '● Online' : '○ Offline — saved pages still available'}</div>
      </div>}
    </div>
  );
};
export default AccessibilityControls;
