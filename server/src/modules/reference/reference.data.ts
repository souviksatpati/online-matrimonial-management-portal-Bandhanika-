export const REFERENCE_DATA = {
  religions: [
    { value: 'hindu', label: 'Hindu' },
    { value: 'muslim', label: 'Muslim' },
    { value: 'christian', label: 'Christian' },
    { value: 'sikh', label: 'Sikh' },
    { value: 'jain', label: 'Jain' },
    { value: 'buddhist', label: 'Buddhist' },
    { value: 'parsi', label: 'Parsi' },
    { value: 'jewish', label: 'Jewish' },
    { value: 'no_religion', label: 'No Religion / Spiritual' },
    { value: 'other', label: 'Other' },
  ],
  motherTongues: [
    'Bengali', 'Hindi', 'English', 'Marathi', 'Tamil', 'Telugu', 'Gujarati',
    'Kannada', 'Malayalam', 'Punjabi', 'Odia', 'Assamese', 'Urdu', 'Maithili',
    'Konkani', 'Sindhi', 'Kashmiri', 'Nepali', 'Manipuri', 'Bhojpuri', 'Rajasthani', 'Tulu', 'Other',
  ],
  educationLevels: [
    'Doctorate / Ph.D.', 'Masters / Post Graduate', 'Bachelors / Graduate',
    'Diploma / Polytechnic', 'High School / 12th', 'Other Qualification',
  ],
  occupationSectors: [
    'Software / Information Technology', 'Engineering / Core Technical', 'Healthcare / Medical',
    'Finance / Banking / Accounting', 'Government / Civil Services', 'Education / Teaching / Research',
    'Business / Entrepreneurship', 'Law / Legal Services', 'Media / Design / Arts',
    'Defence / Armed Forces', 'Hospitality / Aviation', 'Agriculture / Allied', 'Other',
  ],
  employmentTypes: [
    { value: 'private', label: 'Private Sector' },
    { value: 'government', label: 'Government / PSU' },
    { value: 'business', label: 'Business / Self-Employed' },
    { value: 'freelance', label: 'Freelance / Consultant' },
    { value: 'student', label: 'Student / Pursuing Higher Studies' },
    { value: 'not_working', label: 'Currently Not Working' },
  ],
  incomeRanges: [
    'Prefer not to disclose', 'No current income', 'Under ₹3 Lakhs', '₹3 - 5 Lakhs',
    '₹5 - 10 Lakhs', '₹10 - 15 Lakhs', '₹15 - 25 Lakhs', '₹25 - 50 Lakhs',
    '₹50 Lakhs - 1 Crore', 'Above ₹1 Crore',
  ],
  residenceTypes: [
    { value: 'own', label: 'Self / Family Owned House' },
    { value: 'rented', label: 'Rented Accommodation' },
    { value: 'company_provided', label: 'Company / Official Quarters' },
    { value: 'other', label: 'Other Living Arrangement' },
  ],
};

export const COUNTRIES = [
  'India', 'United States', 'United Kingdom', 'Canada', 'Australia',
  'United Arab Emirates', 'Singapore', 'Germany', 'Other Country',
];

export const INDIAN_LOCATIONS: Record<string, Record<string, string[]>> = {
  'West Bengal': {
    Kolkata: ['Kolkata Central', 'Salt Lake', 'New Town', 'Ballygunge', 'Alipore', 'Behala', 'Garia', 'Dum Dum', 'Jadavpur', 'Tollygunge'],
    'North 24 Parganas': ['Barasat', 'Barrackpore', 'Bidhannagar', 'Habra', 'Madhyamgram', 'Basirhat', 'Bhatpara', 'Naihati'],
    'South 24 Parganas': ['Baruipur', 'Diamond Harbour', 'Alipore Sadar', 'Canning', 'Budge Budge', 'Sonarpur'],
    Howrah: ['Howrah Central', 'Shibpur', 'Bally', 'Uluberia', 'Domjur', 'Amta'],
    Hooghly: ['Chinsurah', 'Chandannagar', 'Serampore', 'Uttarpara', 'Tarakeswar', 'Arambagh', 'Bandel'],
    'Paschim Medinipur': ['Midnapore Town', 'Kharagpur', 'Ghatal', 'Jhargram', 'Garhbeta'],
    'Purba Medinipur': ['Tamluk', 'Haldia', 'Contai', 'Digha', 'Panskura'],
    Nadia: ['Krishnanagar', 'Kalyani', 'Ranaghat', 'Nabadwip', 'Santipur', 'Tehatta'],
    Murshidabad: ['Berhampore', 'Lalgola', 'Jangipur', 'Kandi', 'Domkal'],
    'Purba Bardhaman': ['Burdwan Sadar', 'Kalna', 'Katwa', 'Memari'],
    'Paschim Bardhaman': ['Asansol', 'Durgapur', 'Raniganj', 'Kulti'],
    Birbhum: ['Suri', 'Bolpur / Shantiniketan', 'Rampurhat', 'Sainthia'],
    Bankura: ['Bankura Sadar', 'Bishnupur', 'Khatra'],
    Purulia: ['Purulia Sadar', 'Raghunathpur', 'Jhalda', 'Manbazar'],
    Malda: ['English Bazar', 'Old Malda', 'Chanchal'],
    Darjeeling: ['Darjeeling Town', 'Siliguri', 'Kurseong', 'Mirik'],
    Kalimpong: ['Kalimpong Town'],
    Jalpaiguri: ['Jalpaiguri Town', 'Malbazar', 'Dhupguri'],
    Alipurduar: ['Alipurduar Town', 'Falakata'],
    'Cooch Behar': ['Cooch Behar Town', 'Dinhata', 'Mathabhanga'],
    'Uttar Dinajpur': ['Raiganj', 'Islampur', 'Kaliyaganj'],
    'Dakshin Dinajpur': ['Balurghat', 'Gangarampur'],
  },
  Maharashtra: {
    Mumbai: ['Mumbai City', 'Andheri', 'Bandra', 'Powai', 'Borivali', 'Thane', 'Navi Mumbai'],
    Pune: ['Pune Central', 'Kothrud', 'Hinjewadi', 'Viman Nagar', 'Baner'],
    Nagpur: ['Nagpur City', 'Dharampeth', 'Sitabuldi'],
  },
  Delhi: {
    'New Delhi': ['Connaught Place', 'South Delhi', 'Dwarka', 'Rohini', 'Vasant Kunj', 'Noida Border'],
  },
  Karnataka: {
    'Bengaluru Urban': ['Bengaluru Central', 'Indiranagar', 'Koramangala', 'Whitefield', 'Jayanagar', 'Electronic City'],
    Mysuru: ['Mysuru City', 'Vijayanagar'],
  },
  'Tamil Nadu': {
    Chennai: ['Chennai Central', 'Adyar', 'Anna Nagar', 'Velachery', 'T. Nagar'],
    Coimbatore: ['Coimbatore City', 'RS Puram'],
  },
  Telangana: {
    Hyderabad: ['Hyderabad Central', 'Banjara Hills', 'Gachibowli', 'HITEC City', 'Secunderabad'],
  },
  Gujarat: {
    Ahmedabad: ['Ahmedabad City', 'Navrangpura', 'Satellite', 'SG Highway'],
    Surat: ['Surat City', 'Adajan', 'Vesu'],
  },
  'Uttar Pradesh': {
    Lucknow: ['Gomti Nagar', 'Hazratganj', 'Aliganj'],
    'Gautam Buddha Nagar': ['Noida', 'Greater Noida'],
  },
  Assam: {
    'Kamrup Metropolitan': ['Guwahati', 'Dispur'],
    Dibrugarh: ['Dibrugarh Town'],
  },
  Odisha: {
    Khordha: ['Bhubaneswar', 'Khordha Town'],
    Cuttack: ['Cuttack City'],
  },
};
