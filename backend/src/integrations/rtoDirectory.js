const RTO_OFFICES = [
  { code: 'DL01', state: 'Delhi', city: 'North Delhi (Mall Road)', address: 'Mall Road, Civil Lines, Delhi 110054', type: 'Zonal RTO' },
  { code: 'DL02', state: 'Delhi', city: 'New Delhi (Tilak Marg)', address: 'Tilak Marg, New Delhi 110001', type: 'Zonal RTO' },
  { code: 'DL03', state: 'Delhi', city: 'South Delhi (Sheikh Sarai)', address: 'Sheikh Sarai Phase II, New Delhi 110017', type: 'Zonal RTO' },
  { code: 'DL04', state: 'Delhi', city: 'West Delhi (Janakpuri)', address: 'Janakpuri District Centre, New Delhi 110058', type: 'Zonal RTO' },
  { code: 'DL10', state: 'Delhi', city: 'West Delhi (Raja Garden)', address: 'Raja Garden, New Delhi 110015', type: 'Zonal RTO' },
  { code: 'MH01', state: 'Maharashtra', city: 'Mumbai South (Tardeo)', address: 'Tardeo Road, Mumbai 400034', type: 'Regional Transport Office' },
  { code: 'MH02', state: 'Maharashtra', city: 'Mumbai West (Andheri)', address: 'Versova Road, Andheri West, Mumbai 400053', type: 'Regional Transport Office' },
  { code: 'MH03', state: 'Maharashtra', city: 'Mumbai East (Wadala)', address: 'Wadala Truck Terminal, Mumbai 400037', type: 'Regional Transport Office' },
  { code: 'MH04', state: 'Maharashtra', city: 'Thane', address: 'Jail Road, Thane West 400601', type: 'Regional Transport Office' },
  { code: 'MH12', state: 'Maharashtra', city: 'Pune', address: 'Sangamwadi, Pune 411001', type: 'Regional Transport Office' },
  { code: 'MH14', state: 'Maharashtra', city: 'Pimpri-Chinchwad', address: 'Sector 4, Pradhikaran, Pune 411044', type: 'Deputy RTO' },
  { code: 'MH31', state: 'Maharashtra', city: 'Nagpur Urban', address: 'Civil Lines, Nagpur 440001', type: 'Regional Transport Office' },
  { code: 'KA01', state: 'Karnataka', city: 'Bengaluru Central (Koramangala)', address: 'BDA Complex, Koramangala, Bengaluru 560034', type: 'RTO' },
  { code: 'KA02', state: 'Karnataka', city: 'Bengaluru West (Rajajinagar)', address: 'Rajajinagar 2nd Block, Bengaluru 560010', type: 'RTO' },
  { code: 'KA03', state: 'Karnataka', city: 'Bengaluru East (Indiranagar)', address: 'BDA Complex, Indiranagar, Bengaluru 560038', type: 'RTO' },
  { code: 'KA04', state: 'Karnataka', city: 'Bengaluru North (Yeshwanthpur)', address: 'Yeshwanthpur Complex, Bengaluru 560022', type: 'RTO' },
  { code: 'KA05', state: 'Karnataka', city: 'Bengaluru South (Jayanagar)', address: '4th Block, Jayanagar, Bengaluru 560011', type: 'RTO' },
  { code: 'KA51', state: 'Karnataka', city: 'Bengaluru Electronic City', address: 'Begur Hobli, Electronic City, Bengaluru 560100', type: 'RTO' },
  { code: 'OD01', state: 'Odisha', city: 'Balasore', address: 'RTO Office, Balasore 756001', type: 'RTO' },
  { code: 'OD02', state: 'Odisha', city: 'Bhubaneswar-I', address: 'Acharya Vihar, Bhubaneswar 751013', type: 'RTO' },
  { code: 'OD05', state: 'Odisha', city: 'Cuttack', address: 'Link Road, Cuttack 753012', type: 'RTO' },
  { code: 'UP16', state: 'Uttar Pradesh', city: 'Noida (Gautam Buddha Nagar)', address: 'Sector 32, Noida 201301', type: 'ARTO' },
  { code: 'UP32', state: 'Uttar Pradesh', city: 'Lucknow', address: 'Transport Nagar, Kanpur Road, Lucknow 226012', type: 'RTO' },
  { code: 'UP70', state: 'Uttar Pradesh', city: 'Prayagraj', address: 'Civil Lines, Prayagraj 211001', type: 'RTO' },
  { code: 'UP80', state: 'Uttar Pradesh', city: 'Agra', address: 'Taj Nagri Phase II, Agra 282001', type: 'RTO' },
  { code: 'HR26', state: 'Haryana', city: 'Gurugram', address: 'Mini Secretariat, Gurugram 122001', type: 'RTA / SDM' },
  { code: 'HR51', state: 'Haryana', city: 'Faridabad', address: 'Sector 12, Faridabad 121007', type: 'RTA / SDM' },
  { code: 'GJ01', state: 'Gujarat', city: 'Ahmedabad', address: 'Subhash Bridge, Ahmedabad 380027', type: 'RTO' },
  { code: 'GJ05', state: 'Gujarat', city: 'Surat', address: 'Nanpura, Surat 395001', type: 'RTO' },
  { code: 'GJ06', state: 'Gujarat', city: 'Vadodara', address: 'Darjipura, Vadodara 390022', type: 'RTO' },
  { code: 'TN01', state: 'Tamil Nadu', city: 'Chennai Central', address: 'Ayanavaram, Chennai 600023', type: 'RTO' },
  { code: 'TN09', state: 'Tamil Nadu', city: 'Chennai West (K.K. Nagar)', address: 'K.K. Nagar, Chennai 600078', type: 'RTO' },
  { code: 'TN37', state: 'Tamil Nadu', city: 'Coimbatore South', address: 'Peelamedu, Coimbatore 641004', type: 'RTO' },
  { code: 'TS09', state: 'Telangana', city: 'Hyderabad Central', address: 'Khairatabad, Hyderabad 500004', type: 'RTA' },
  { code: 'TS07', state: 'Telangana', city: 'Rangareddy (Kondapur)', address: 'Kondapur, Hyderabad 500084', type: 'RTA' },
  { code: 'WB02', state: 'West Bengal', city: 'Kolkata Beltala', address: 'Beltala Road, Kolkata 700020', type: 'RTO / PVD' },
  { code: 'RJ14', state: 'Rajasthan', city: 'Jaipur South', address: 'Jhalana Doongri, Jaipur 302004', type: 'RTO' },
  { code: 'PB01', state: 'Punjab', city: 'Chandigarh / State Taxi', address: 'Sector 17, Chandigarh 160017', type: 'STA' },
  { code: 'CH01', state: 'Chandigarh', city: 'Chandigarh', address: 'Sector 17-E, Chandigarh 160017', type: 'RLA' },
  { code: 'KL01', state: 'Kerala', city: 'Thiruvananthapuram', address: 'East Fort, Thiruvananthapuram 695023', type: 'RTO' },
  { code: 'KL07', state: 'Kerala', city: 'Ernakulam (Kochi)', address: 'Kakkanad, Kochi 682030', type: 'RTO' },
  { code: 'MP04', state: 'Madhya Pradesh', city: 'Bhopal', address: 'Kokta Transport Nagar, Bhopal 462022', type: 'RTO' },
  { code: 'MP09', state: 'Madhya Pradesh', city: 'Indore', address: 'Nayta Mundla, Indore 452020', type: 'RTO' },
  { code: 'BR01', state: 'Bihar', city: 'Patna', address: 'Bishweshwaraiya Bhawan, Bailey Road, Patna 800015', type: 'DTO' },
  { code: 'AS01', state: 'Assam', city: 'Guwahati (Kamrup)', address: 'Betkuchi, Guwahati 781034', type: 'DTO' },
];

function searchRtoOffices({ query = '', state = '' }) {
  const q = String(query || '').trim().toUpperCase().replace(/[\s-]/g, '');
  const s = String(state || '').trim().toLowerCase();

  return RTO_OFFICES.filter((office) => {
    const matchState = !s || office.state.toLowerCase() === s;
    if (!q) return matchState;
    const prefix = q.slice(0, 4);
    const matchCode = office.code === q || office.code === prefix || office.code.includes(q);
    const matchText = office.city.toUpperCase().includes(q) || office.state.toUpperCase().includes(q);
    return matchState && (matchCode || matchText);
  });
}

module.exports = { RTO_OFFICES, searchRtoOffices };

