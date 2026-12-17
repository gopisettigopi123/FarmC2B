import { createContext, useContext, useEffect, useState } from 'react';

const AccessibilityContext = createContext(null);
const defaults = { largeText: false, highContrast: false, reducedMotion: false, lowBandwidth: false };

export const AccessibilityProvider = ({ children }) => {
  const [settings, setSettings] = useState(() => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem('farmc2b_accessibility') || '{}') }; } catch { return defaults; }
  });
  useEffect(() => {
    localStorage.setItem('farmc2b_accessibility', JSON.stringify(settings));
    Object.entries(settings).forEach(([key, enabled]) => document.documentElement.toggleAttribute(`data-${key}`, enabled));
  }, [settings]);
  const toggle = (key) => setSettings((current) => ({ ...current, [key]: !current[key] }));
  const speak = (text, lang = 'en-IN') => {
    if (!('speechSynthesis' in window) || !text) return false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    window.speechSynthesis.speak(utterance);
    return true;
  };
  return <AccessibilityContext.Provider value={{ settings, toggle, speak }}>{children}</AccessibilityContext.Provider>;
};

export const useAccessibility = () => {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error('useAccessibility must be used within AccessibilityProvider');
  return context;
};
