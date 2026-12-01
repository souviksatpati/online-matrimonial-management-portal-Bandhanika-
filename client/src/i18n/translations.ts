export type SupportedLanguage = 'en' | 'hi' | 'bn';

export interface TranslationDictionary {
  common: {
    brandName: string;
    tagline: string;
    signIn: string;
    register: string;
    dashboard: string;
    logout: string;
    loading: string;
    retry: string;
    search: string;
    matches: string;
    interests: string;
    connections: string;
    plans: string;
    help: string;
    safety: string;
  };
  landing: {
    heroTitle: string;
    heroSubtitle: string;
    exploreBtn: string;
    contactVerified: string;
    dpdpPrinciples: string;
    reportBlockBuiltIn: string;
  };
  footer: {
    copyright: string;
    legalNote: string;
    allRightsReserved: string;
  };
}

export const translations: Record<SupportedLanguage, TranslationDictionary> = {
  en: {
    common: {
      brandName: 'Bandhanika',
      tagline: 'Where Every Heart Finds Its Connection',
      signIn: 'Sign In',
      register: 'Register Free',
      dashboard: 'Dashboard',
      logout: 'Sign Out',
      loading: 'Loading, please wait...',
      retry: 'Retry',
      search: 'Search',
      matches: 'Matches',
      interests: 'Interests',
      connections: 'Connections',
      plans: 'Plans',
      help: 'Help & Support',
      safety: 'Safety Center',
    },
    landing: {
      heroTitle: 'Find Your Life Partner with Direct Dignity',
      heroSubtitle:
        'No third-party brokers, no hidden agents, no public phone number leaks. Connect directly with serious, verified matrimonial applicants across India under complete privacy and mutual consent.',
      exploreBtn: 'Explore & Register Free',
      contactVerified: 'Contact-verified profiles',
      dpdpPrinciples: 'Built with DPDP Act privacy principles',
      reportBlockBuiltIn: 'Report and block tools built in',
    },
    footer: {
      copyright: '© 2026 Bandhanika. All rights reserved.',
      legalNote: 'A privacy-first matrimonial portal built in accordance with Indian DPDP Act principles.',
      allRightsReserved: 'All rights reserved.',
    },
  },
  hi: {
    common: {
      brandName: 'बंधनिका',
      tagline: 'जहाँ हर दिल को मिलता है सच्चा बंधन',
      signIn: 'लॉग इन करें',
      register: 'मुफ़्त पंजीकरण',
      dashboard: 'डैशबोर्ड',
      logout: 'लॉग आउट',
      loading: 'लोड हो रहा है...',
      retry: 'पुनः प्रयास करें',
      search: 'खोजें',
      matches: 'मैच',
      interests: 'रुचियाँ',
      connections: 'संपर्क',
      plans: 'योजनाएं',
      help: 'सहायता केंद्र',
      safety: 'सुरक्षा केंद्र',
    },
    landing: {
      heroTitle: 'गरिमा और विश्वास के साथ अपना जीवनसाथी चुनें',
      heroSubtitle:
        'कोई दलाल नहीं, कोई छिपे एजेंट नहीं, कोई सार्वजनिक फ़ोन नंबर लीक नहीं। पूर्ण गोपनीयता और आपसी सहमति के साथ सीधे संपर्क करें।',
      exploreBtn: 'मुफ़्त पंजीकरण करें',
      contactVerified: 'सत्यापित संपर्क प्रोफ़ाइल',
      dpdpPrinciples: 'डीपीडीपी अधिनियम के गोपनीयता सिद्धांतों पर निर्मित',
      reportBlockBuiltIn: 'रिपोर्ट और ब्लॉक सुविधाएँ उपलब्ध',
    },
    footer: {
      copyright: '© 2026 बंधनिका. सर्वाधिकार सुरक्षित।',
      legalNote: 'भारतीय डीपीडीपी अधिनियम के सिद्धांतों के अनुसार निर्मित एक गोपनीयता-केंद्रित वैवाहिक पोर्टल।',
      allRightsReserved: 'सर्वाधिकार सुरक्षित।',
    },
  },
  bn: {
    common: {
      brandName: 'বন্ধনিকা',
      tagline: 'যেখানে প্রতিটি হৃদয় খুঁজে পায় তার সুরভিত বন্ধন',
      signIn: 'সাইন ইন',
      register: 'বিনামূল্যে নিবন্ধন',
      dashboard: 'ড্যাশবোর্ড',
      logout: 'লগ আউট',
      loading: 'অনুগ্রহ করে অপেক্ষা করুন...',
      retry: 'আবার চেষ্টা করুন',
      search: 'অনুসন্ধান',
      matches: 'ম্যাচ',
      interests: 'আগ্রহ',
      connections: 'সংযোগ',
      plans: 'প্ল্যানসমূহ',
      help: 'সাহায্য কেন্দ্র',
      safety: 'নিরাপত্তা কেন্দ্র',
    },
    landing: {
      heroTitle: 'মর্যাদা ও বিশ্বাসের সাথে খুঁজুন আপনার জীবনসঙ্গী',
      heroSubtitle:
        'কোনো দালাল নেই, কোনো লুকানো এজেন্ট নেই, কোনো ফোন নম্বর ফাঁস হবে না। সম্পূর্ণ গোপনীয়তা ও পারস্পরিক সম্মতিতে সরাসরি যোগাযোগ করুন।',
      exploreBtn: 'বিনামূল্যে নিবন্ধন করুন',
      contactVerified: 'যাচাইকৃত যোগাযোগ প্রোফাইল',
      dpdpPrinciples: 'ডিপিজিপি আইনের নীতিমালায় তৈরি সুরক্ষিত প্ল্যাটফর্ম',
      reportBlockBuiltIn: 'রিপোর্ট এবং ব্লক করার সুবিধা অন্তর্ভুক্ত',
    },
    footer: {
      copyright: '© ২০২৬ বন্ধনিকা। সর্বস্বত্ব সংরক্ষিত।',
      legalNote: 'ভারতীয় ডিপিডিপি আইন মেনে তৈরি গোপনীয়তা-কেন্দ্রিক বৈবাহিক পোর্টাল।',
      allRightsReserved: 'সর্বস্বত্ব সংরক্ষিত।',
    },
  },
};
