import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export const LANGUAGES = [
  { code: 'en', label: 'English', nativeLabel: 'English', speechCode: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechCode: 'hi-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechCode: 'ta-IN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', speechCode: 'te-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', speechCode: 'mr-IN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', speechCode: 'bn-IN' },
];

const translations = {
  en: {
    home: 'Home', marketplace: 'Marketplace', bulkPools: 'Bulk Pools', buyerRequests: 'Buyer Requests',
    messages: 'Messages', dashboard: 'Dashboard', orders: 'Orders', profile: 'Profile', logout: 'Logout',
    login: 'Login', getStarted: 'Get Started', language: 'Language', accessibility: 'Accessibility',
    darkMode: 'Switch to Dark Mode', lightMode: 'Switch to Light Mode',
    freshFromFarm: 'Fresh from Farm to Your Table', buyFresh: 'Buy Fresh Produce', directly: 'Directly from Farmers',
    heroDescription: 'Find fresh produce, compare farmer listings and arrange orders directly with the people who grow it.',
    searchPlaceholder: 'Search tomatoes, chili, wheat...', search: 'Search', shopCategory: 'Shop by Category',
    categoryDescription: 'Browse fresh produce across all major agricultural categories', featured: 'Featured Products',
    featuredDescription: 'Fresh produce listed directly by local farmers', viewAll: 'View All',
  },
  hi: { home: 'होम', marketplace: 'बाज़ार', bulkPools: 'थोक समूह', buyerRequests: 'खरीदार अनुरोध', messages: 'संदेश', dashboard: 'डैशबोर्ड', orders: 'ऑर्डर', profile: 'प्रोफ़ाइल', logout: 'लॉग आउट', login: 'लॉग इन', getStarted: 'शुरू करें', language: 'भाषा', accessibility: 'सुगम्यता', darkMode: 'डार्क मोड', lightMode: 'लाइट मोड', freshFromFarm: 'खेत से आपकी मेज़ तक ताज़ा', buyFresh: 'ताज़ी उपज खरीदें', directly: 'किसानों से सीधे', heroDescription: 'ताज़ी उपज खोजें, किसान लिस्टिंग की तुलना करें और सीधे ऑर्डर करें।', searchPlaceholder: 'टमाटर, मिर्च, गेहूँ खोजें...', search: 'खोजें', shopCategory: 'श्रेणी के अनुसार खरीदें', categoryDescription: 'सभी प्रमुख कृषि श्रेणियों में ताज़ी उपज देखें', featured: 'चुनिंदा उत्पाद', featuredDescription: 'स्थानीय किसानों द्वारा सीधे सूचीबद्ध ताज़ी उपज', viewAll: 'सभी देखें' },
  ta: { home: 'முகப்பு', marketplace: 'சந்தை', bulkPools: 'மொத்தக் குழுக்கள்', buyerRequests: 'வாங்குபவர் கோரிக்கைகள்', messages: 'செய்திகள்', dashboard: 'டாஷ்போர்டு', orders: 'ஆர்டர்கள்', profile: 'சுயவிவரம்', logout: 'வெளியேறு', login: 'உள்நுழை', getStarted: 'தொடங்குங்கள்', language: 'மொழி', accessibility: 'அணுகல்தன்மை', darkMode: 'இருள் பயன்முறை', lightMode: 'ஒளி பயன்முறை', freshFromFarm: 'பண்ணையிலிருந்து உங்கள் மேசைக்கு', buyFresh: 'புதிய விளைபொருட்களை வாங்குங்கள்', directly: 'விவசாயிகளிடமிருந்து நேரடியாக', heroDescription: 'புதிய விளைபொருட்களைக் கண்டறிந்து, விவசாயிகளின் பட்டியல்களை ஒப்பிட்டு, நேரடியாக ஆர்டர் செய்யுங்கள்.', searchPlaceholder: 'தக்காளி, மிளகாய், கோதுமை தேடுங்கள்...', search: 'தேடு', shopCategory: 'வகை வாரியாக வாங்குங்கள்', categoryDescription: 'முக்கிய விவசாய வகைகளில் புதிய விளைபொருட்களைப் பாருங்கள்', featured: 'சிறப்பு தயாரிப்புகள்', featuredDescription: 'உள்ளூர் விவசாயிகளால் நேரடியாகப் பட்டியலிடப்பட்டவை', viewAll: 'அனைத்தையும் காண்க' },
  te: { home: 'హోమ్', marketplace: 'మార్కెట్', bulkPools: 'బల్క్ పూల్స్', buyerRequests: 'కొనుగోలుదారు అభ్యర్థనలు', messages: 'సందేశాలు', dashboard: 'డ్యాష్‌బోర్డ్', orders: 'ఆర్డర్లు', profile: 'ప్రొఫైల్', logout: 'లాగ్ అవుట్', login: 'లాగిన్', getStarted: 'ప్రారంభించండి', language: 'భాష', accessibility: 'అందుబాటు', darkMode: 'డార్క్ మోడ్', lightMode: 'లైట్ మోడ్', freshFromFarm: 'పొలం నుంచి మీ టేబుల్‌కు తాజా', buyFresh: 'తాజా ఉత్పత్తులు కొనండి', directly: 'రైతుల నుంచి నేరుగా', heroDescription: 'తాజా ఉత్పత్తులను కనుగొని, రైతుల జాబితాలను పోల్చి, నేరుగా ఆర్డర్ చేయండి.', searchPlaceholder: 'టమాటా, మిరప, గోధుమలు వెతకండి...', search: 'వెతకండి', shopCategory: 'వర్గం వారీగా కొనండి', categoryDescription: 'ప్రధాన వ్యవసాయ వర్గాల్లో తాజా ఉత్పత్తులను చూడండి', featured: 'ప్రత్యేక ఉత్పత్తులు', featuredDescription: 'స్థానిక రైతులు నేరుగా జాబితా చేసినవి', viewAll: 'అన్నీ చూడండి' },
  kn: { home: 'ಮುಖಪುಟ', marketplace: 'ಮಾರುಕಟ್ಟೆ', bulkPools: 'ಬಲ್ಕ್ ಗುಂಪುಗಳು', buyerRequests: 'ಖರೀದಿದಾರರ ವಿನಂತಿಗಳು', messages: 'ಸಂದೇಶಗಳು', dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್', orders: 'ಆರ್ಡರ್‌ಗಳು', profile: 'ಪ್ರೊಫೈಲ್', logout: 'ಲಾಗ್ ಔಟ್', login: 'ಲಾಗಿನ್', getStarted: 'ಪ್ರಾರಂಭಿಸಿ', language: 'ಭಾಷೆ', accessibility: 'ಪ್ರವೇಶಸಾಧ್ಯತೆ', darkMode: 'ಡಾರ್ಕ್ ಮೋಡ್', lightMode: 'ಲೈಟ್ ಮೋಡ್', freshFromFarm: 'ಹೊಲದಿಂದ ನಿಮ್ಮ ಮೇಜಿಗೆ ತಾಜಾ', buyFresh: 'ತಾಜಾ ಉತ್ಪನ್ನಗಳನ್ನು ಖರೀದಿಸಿ', directly: 'ರೈತರಿಂದ ನೇರವಾಗಿ', heroDescription: 'ತಾಜಾ ಉತ್ಪನ್ನಗಳನ್ನು ಹುಡುಕಿ, ರೈತರ ಪಟ್ಟಿಗಳನ್ನು ಹೋಲಿಸಿ ಮತ್ತು ನೇರವಾಗಿ ಆರ್ಡರ್ ಮಾಡಿ.', searchPlaceholder: 'ಟೊಮ್ಯಾಟೊ, ಮೆಣಸು, ಗೋಧಿ ಹುಡುಕಿ...', search: 'ಹುಡುಕಿ', shopCategory: 'ವರ್ಗದಂತೆ ಖರೀದಿಸಿ', categoryDescription: 'ಎಲ್ಲಾ ಪ್ರಮುಖ ಕೃಷಿ ವರ್ಗಗಳ ತಾಜಾ ಉತ್ಪನ್ನಗಳನ್ನು ನೋಡಿ', featured: 'ವಿಶೇಷ ಉತ್ಪನ್ನಗಳು', featuredDescription: 'ಸ್ಥಳೀಯ ರೈತರು ನೇರವಾಗಿ ಪಟ್ಟಿ ಮಾಡಿದ ಉತ್ಪನ್ನಗಳು', viewAll: 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ' },
  mr: { home: 'मुख्यपृष्ठ', marketplace: 'बाजार', bulkPools: 'घाऊक गट', buyerRequests: 'खरेदीदार विनंत्या', messages: 'संदेश', dashboard: 'डॅशबोर्ड', orders: 'ऑर्डर', profile: 'प्रोफाइल', logout: 'लॉग आउट', login: 'लॉग इन', getStarted: 'सुरुवात करा', language: 'भाषा', accessibility: 'प्रवेशयोग्यता', darkMode: 'डार्क मोड', lightMode: 'लाइट मोड', freshFromFarm: 'शेतातून तुमच्या टेबलपर्यंत ताजे', buyFresh: 'ताजी उत्पादने खरेदी करा', directly: 'शेतकऱ्यांकडून थेट', heroDescription: 'ताजी उत्पादने शोधा, शेतकऱ्यांच्या यादींची तुलना करा आणि थेट ऑर्डर करा.', searchPlaceholder: 'टोमॅटो, मिरची, गहू शोधा...', search: 'शोधा', shopCategory: 'श्रेणीनुसार खरेदी करा', categoryDescription: 'सर्व प्रमुख कृषी श्रेणींमधील ताजी उत्पादने पहा', featured: 'निवडक उत्पादने', featuredDescription: 'स्थानिक शेतकऱ्यांनी थेट सूचीबद्ध केलेली उत्पादने', viewAll: 'सर्व पहा' },
  bn: { home: 'হোম', marketplace: 'বাজার', bulkPools: 'বাল্ক পুল', buyerRequests: 'ক্রেতার অনুরোধ', messages: 'বার্তা', dashboard: 'ড্যাশবোর্ড', orders: 'অর্ডার', profile: 'প্রোফাইল', logout: 'লগ আউট', login: 'লগ ইন', getStarted: 'শুরু করুন', language: 'ভাষা', accessibility: 'অ্যাক্সেসিবিলিটি', darkMode: 'ডার্ক মোড', lightMode: 'লাইট মোড', freshFromFarm: 'খামার থেকে আপনার টেবিলে তাজা', buyFresh: 'তাজা পণ্য কিনুন', directly: 'কৃষকদের কাছ থেকে সরাসরি', heroDescription: 'তাজা পণ্য খুঁজুন, কৃষকদের তালিকা তুলনা করুন এবং সরাসরি অর্ডার করুন।', searchPlaceholder: 'টমেটো, লঙ্কা, গম খুঁজুন...', search: 'খুঁজুন', shopCategory: 'বিভাগ অনুযায়ী কিনুন', categoryDescription: 'প্রধান কৃষি বিভাগগুলির তাজা পণ্য দেখুন', featured: 'নির্বাচিত পণ্য', featuredDescription: 'স্থানীয় কৃষকদের সরাসরি তালিকাভুক্ত পণ্য', viewAll: 'সব দেখুন' },
};

const LanguageContext = createContext(null);

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => localStorage.getItem('farmc2b_language') || 'en');
  useEffect(() => { localStorage.setItem('farmc2b_language', language); document.documentElement.lang = language; }, [language]);
  const value = useMemo(() => ({ language, setLanguage, languages: LANGUAGES, currentLanguage: LANGUAGES.find((item) => item.code === language) || LANGUAGES[0], t: (key) => translations[language]?.[key] || translations.en[key] || key }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
};
