export interface ReligionOption {
  value: string;
  label: string;
  sects?: string[];
  hasGotra?: boolean;
}

export const RELIGIONS: ReligionOption[] = [
  {
    value: 'hindu',
    label: 'Hindu',
    hasGotra: true,
    sects: ['Vaishnava', 'Shaiva', 'Shakta', 'Smartha', 'Arya Samaj', 'Brahmo Samaj', 'Other'],
  },
  {
    value: 'muslim',
    label: 'Muslim',
    hasGotra: false,
    sects: ['Sunni', 'Shia', 'Ahmadiyya', 'Sufi', 'Other'],
  },
  {
    value: 'christian',
    label: 'Christian',
    hasGotra: false,
    sects: ['Catholic', 'Protestant', 'Orthodox', 'Pentecostal', 'Baptist', 'Methodist', 'Syrian Christian', 'Other'],
  },
  {
    value: 'sikh',
    label: 'Sikh',
    hasGotra: true,
    sects: ['Jat', 'Ramgarhia', 'Khatri', 'Arora', 'Ahluwalia', 'Mazhabi', 'Other'],
  },
  {
    value: 'jain',
    label: 'Jain',
    hasGotra: true,
    sects: ['Digambara', 'Svetambara', 'Other'],
  },
  {
    value: 'buddhist',
    label: 'Buddhist',
    hasGotra: false,
    sects: ['Theravada', 'Mahayana', 'Vajrayana', 'Navayana', 'Other'],
  },
  {
    value: 'parsi',
    label: 'Parsi / Zoroastrian',
    hasGotra: false,
    sects: ['Irani', 'Parsi', 'Other'],
  },
  {
    value: 'jewish',
    label: 'Jewish',
    hasGotra: false,
    sects: ['Bene Israel', 'Cochin', 'Baghdadi', 'Other'],
  },
  {
    value: 'other',
    label: 'Other Religion',
    hasGotra: false,
  },
  {
    value: 'no_religion',
    label: 'No Religion / Spiritual',
    hasGotra: false,
  },
];
