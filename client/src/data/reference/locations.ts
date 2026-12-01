export interface LocationHierarchy {
  [country: string]: {
    [state: string]: {
      [district: string]: string[]; // cities / towns
    };
  };
}

export const COUNTRIES = [
  'India',
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'United Arab Emirates',
  'Singapore',
  'Germany',
  'Other Country',
];

export const RESIDENCE_TYPES = [
  { value: 'own', label: 'Self / Family Owned House' },
  { value: 'rented', label: 'Rented Accommodation' },
  { value: 'company_provided', label: 'Company / Official Quarters' },
  { value: 'other', label: 'Other Living Arrangement' },
];

export const INDIAN_LOCATIONS: LocationHierarchy = {
  India: {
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
      'Uttar Dinajpur': ['Raiganj', 'Islampur', 'Dalkhola'],
      'Dakshin Dinajpur': ['Balurghat', 'Gangarampur', 'Buniadpur'],
      Jalpaiguri: ['Jalpaiguri Sadar', 'Malbazar', 'Dhupguri'],
      Alipurduar: ['Alipurduar Sadar', 'Falakata', 'Jaigaon'],
      'Cooch Behar': ['Cooch Behar Sadar', 'Dinhata', 'Mathabhanga', 'Tufanganj'],
      Darjeeling: ['Darjeeling Town', 'Siliguri', 'Kurseong', 'Mirik'],
      Kalimpong: ['Kalimpong Town', 'Pedong', 'Gorubathan'],
    },
    Maharashtra: {
      'Mumbai City': ['Colaba', 'Nariman Point', 'Dadar', 'Worli'],
      'Mumbai Suburban': ['Andheri', 'Bandra', 'Borivali', 'Goregaon', 'Juhu', 'Powai'],
      Pune: ['Pune City', 'Hinjewadi', 'Kothrud', 'Viman Nagar', 'Pimpri-Chinchwad'],
      Thane: ['Thane West', 'Kalyan', 'Dombivli', 'Navi Mumbai'],
      Nagpur: ['Nagpur City', 'Dharampeth', 'Civil Lines', 'Sadar'],
      Nashik: ['Nashik City', 'Panchavati', 'Deolali'],
    },
    Karnataka: {
      'Bengaluru Urban': ['Koramangala', 'Indiranagar', 'Whitefield', 'HSR Layout', 'Jayanagar', 'Electronic City'],
      'Bengaluru Rural': ['Doddaballapur', 'Devanahalli', 'Nelamangala'],
      Mysuru: ['Mysuru City', 'Vijayanagar', 'Gokulam', 'Jayalakshmipuram'],
      Dakshina_Kannada: ['Mangaluru', 'Bantwal', 'Puttur'],
    },
    Delhi: {
      'New Delhi': ['Connaught Place', 'Chanakyapuri', 'Barakhamba'],
      'South Delhi': ['Hauz Khas', 'Saket', 'Greater Kailash', 'Vasant Kunj'],
      'West Delhi': ['Janakpuri', 'Punjabi Bagh', 'Rajouri Garden', 'Dwarka'],
      'North Delhi': ['Model Town', 'Civil Lines', 'Rohini'],
      'East Delhi': ['Mayur Vihar', 'Preet Vihar', 'Laxmi Nagar'],
    },
    'Tamil Nadu': {
      Chennai: ['T. Nagar', 'Adyar', 'Anna Nagar', 'Mylapore', 'Velachery', 'OMR'],
      Coimbatore: ['RS Puram', 'Gandhipuram', 'Saibaba Colony', 'Peelamedu'],
      Madurai: ['Madurai City', 'Anna Nagar', 'KK Nagar'],
    },
    Telangana: {
      Hyderabad: ['Banjara Hills', 'Jubilee Hills', 'Gachibowli', 'Madhapur', 'Secunderabad', 'Kukatpally'],
      Rangareddy: ['Cyberabad', 'Manikonda', 'Shamshabad'],
    },
    Gujarat: {
      Ahmedabad: ['Bodakdev', 'Satellite', 'Vastrapur', 'Navrangpura', 'Maninagar'],
      Surat: ['Adajan', 'Vesu', 'Athwa', 'Varachha'],
      Vadodara: ['Alkapuri', 'Sayajigunj', 'Fatehgunj'],
    },
    'Uttar Pradesh': {
      Lucknow: ['Hazratganj', 'Gomti Nagar', 'Aliganj', 'Indira Nagar'],
      Gautam_Buddha_Nagar: ['Noida Sector 62', 'Noida Sector 18', 'Greater Noida'],
      Varanasi: ['Varanasi Cantt', 'Bhelupur', 'Lanka', 'Sigra'],
    },
    Bihar: {
      Patna: ['Kankarbagh', 'Boring Road', 'Bailey Road', 'Patliputra'],
      Gaya: ['Gaya Town', 'Bodh Gaya'],
    },
    'Odisha': {
      Khordha: ['Bhubaneswar Smart City', 'Nayapalli', 'Saheed Nagar', 'Patia'],
      Cuttack: ['Cuttack Sadar', 'Choudwar', 'Badambadi'],
    },
    'Assam': {
      Kamrup_Metropolitan: ['Guwahati', 'Dispur', 'Ulubari', 'Paltan Bazaar'],
    },
  },
};
