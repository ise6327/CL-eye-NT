// Made-up clients for the demo. Dates are spread around today so every feature has something to show.
export function sampleData() {
  const first = 'Aisyah Farid Mei Ling Kumar Nurul Hafiz Siti Wei Jie Priya Azman Kavitha Rahim Li Na Suresh Zainab Daniel Amira Jason Fatimah Arjun Salmah Ken Hui Min Ismail Deepa Rosnah Marcus Halim Anita'.split(' ');
  const last = 'Rahman Tan Abdullah Lim Nair Yusof Wong Ibrahim Raj Othman Lee Hassan Pillai Chong Karim'.split(' ');
  const plans = ['Medical', 'Life', 'Investment', 'Motor'], cities = ['Shah Alam', 'Petaling Jaya', 'Johor Bahru', 'Ipoh', 'George Town'];
  const codes = ['10', '14', '01', '08', '07', '10', '14', '12', '13', '03'];
  const now = new Date(), p2 = (n) => String(n).padStart(2, '0');
  const rows = [];
  for (let i = 0; i < 64; i++) {
    const near = [0, 2, 5, -4, 9, -11, 16][i];
    const d = near === undefined ? new Date(2001, (i * 7) % 12, 1 + (i * 11) % 28) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + near);
    const yy = [58, 63, 67, 71, 74, 78, 81, 84, 86, 88, 90, 92, 94, 96, 99, 1, 3][(i * 5) % 17];
    let id = `${p2(yy)}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${codes[i % 10]}-${5000 + i * 37}`;
    if (i === 40) id = '881332-10-5512';
    if (i === 51) id = '';
    rows.push([`${first[i % first.length]} ${last[(i * 4) % 15]}`, id, `01${i % 9}-555 ${String(1000 + i * 83).slice(0, 4)}`, `client${i + 1}@example.com`, plans[(i * 3 + (i >> 2)) % 4], cities[(i * 2 + (i >> 3)) % 5], `0000 ${1000 + i * 61}`, `${1 + (i * 13) % 28}/${1 + (i * 5) % 12}/${now.getFullYear() - (i * 7) % 11}`]);
  }
  // Two clients with a second policy, so merging has something to show.
  for (const [i, plan] of [[0, 'Motor'], [3, 'Life']]) { const r = [...rows[i]]; r[4] = plan; rows.push(r); }
  return {
    source: 'Sample clients', rows, map: { name: 0, id: 1, phone: 2 },
    columns: ['Name', 'IC number', 'Phone', 'Email', 'Policy type', 'City', 'Bank account', 'Start date'].map((name, i) => ({ name, mode: i === 1 || i === 6 ? 'mask' : 'show' })),
  };
}
