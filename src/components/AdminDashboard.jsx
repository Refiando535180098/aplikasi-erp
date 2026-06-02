import React, { useState, useEffect } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import * as XLSX from 'xlsx';
// --- MODIFIKASI: Import Supabase Client ---
import { supabase } from '../supabase';

const AdminDashboard = ({ setAuth }) => {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showQR, setShowQR] = useState(false);
  const [activeTab, setActiveTab] = useState('PENDING');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [filterJasa, setFilterJasa] = useState('');
  const [filterDomisili, setFilterDomisili] = useState('');
  
  const [selectedCandidate, setSelectedCandidate] = useState(null);
  const [lokasiInput, setLokasiInput] = useState('');
  const [nikInput, setNikInput] = useState('');

  useEffect(() => { fetchCandidates(); }, []);

  // --- MODIFIKASI: FETCH DARI SUPABASE ---
  const fetchCandidates = async () => {
    setLoading(true);
    try {
      // Mengambil seluruh data dari tabel 'candidates' diurutkan dari yang terbaru
      const { data, error } = await supabase
        .from('candidates')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCandidates(data || []);
    } catch (error) {
      alert("Gagal memuat data dari database: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    setSearchTerm(''); setFilterJasa(''); setFilterDomisili('');
    fetchCandidates();
  };

  // --- MODIFIKASI: UPDATE STATUS DI SUPABASE ---
  const updateStatus = async (id, newStatus) => {
    if(!window.confirm(`Ubah status menjadi ${newStatus}?`)) return;
    
    try {
      // Update status di database Supabase
      const { error } = await supabase
        .from('candidates')
        .update({ status: newStatus })
        .eq('id', id);

      if (error) throw error;

      // Update state UI agar langsung berubah tanpa perlu refresh
      setCandidates(candidates.map(c => c.id === id ? { ...c, status: newStatus } : c));
      setSelectedCandidate(null);
      alert(`Status berhasil diubah menjadi ${newStatus}`);
    } catch (error) {
       // Tangani error khusus jika NIK kosong saat mengubah status menjadi INTI (karena ada trigger SQL)
       if (error.message.includes("NIK Karyawan harus diisi")) {
           alert("GAGAL: Anda harus mengisi 'NIK Karyawan' terlebih dahulu di menu 'Update Data / Plotting' sebelum mengubah status menjadi Karyawan Aktif (INTI).");
       } else {
           alert('Gagal mengupdate status: ' + error.message);
       }
    }
  };

  // --- MODIFIKASI: SIMPAN INFO KANDIDAT DI SUPABASE ---
  const saveCandidateInfo = async (id) => {
    try {
      // Update NIK dan Lokasi Penempatan di database
      const { error } = await supabase
        .from('candidates')
        .update({ 
           lokasi_penempatan: lokasiInput, 
           nik_karyawan: nikInput 
        })
        .eq('id', id);

      if (error) throw error;

      alert('Data penempatan & NIK Karyawan berhasil disimpan ke Database!');
      
      // Update state UI
      setCandidates(candidates.map(c => c.id === id ? { ...c, lokasi_penempatan: lokasiInput, nik_karyawan: nikInput } : c));
      setSelectedCandidate(null);
    } catch (error) {
      alert('Gagal menyimpan data: ' + error.message);
    }
  };

  const exportToExcel = () => {
    // Helper untuk merapikan format Array/JSON agar enak dibaca di Excel
    const formatPendidikan = (jsonStr) => {
      const arr = safeParseJSON(jsonStr);
      if (arr.length === 0) return '-';
      return arr.map(item => `${item.tingkat} - ${item.institusi} (${item.tahun_lulus})`).join(' | ');
    };

    const formatPelatihan = (jsonStr) => {
      const arr = safeParseJSON(jsonStr);
      if (arr.length === 0 || !arr[0].jenis_sertifikasi) return '-';
      return arr.map(item => `${item.jenis_sertifikasi} di ${item.institusi} (${item.tahun})`).join(' | ');
    };

    const formatBahasa = (jsonStr) => {
      const arr = safeParseJSON(jsonStr);
      if (arr.length === 0) return '-';
      return arr.map(item => `${item.nama_bahasa} (${item.tingkat})`).join(' | ');
    };

    // Mapping ulang semua field ke kolom Excel
    const dataToExport = filteredData.map((c, index) => ({
      "No": index + 1,
      "Status Seleksi": c.status,
      "NIK Karyawan": c.nik_karyawan || 'Belum Ada',
      "Plotting Penempatan": c.lokasi_penempatan || 'Belum Diploting',
      "Bidang Jasa": c.bidang_jasa,
      
      // Data Diri Pribadi
      "Nama Lengkap": c.nama_lengkap,
      "NIK KTP": c.nik_ktp,
      "Kewarganegaraan": c.kewarganegaraan,
      "Tempat, Tanggal Lahir": `${c.tempat_lahir}, ${c.tanggal_lahir}`,
      "Jenis Kelamin": c.jenis_kelamin,
      "Agama": c.agama,
      "Gol. Darah": c.golongan_darah,
      "Status PTKP": c.status_pernikahan,
      
      // Kontak & Alamat
      "No WhatsApp": c.no_hp,
      "Alamat Domisili": c.alamat_domisili,
      "Alamat Lengkap KTP": c.alamat_lengkap,
      "Kontak Darurat": `${c.kontak_darurat_nama} (${c.kontak_darurat_hub}) - ${c.kontak_darurat_telp}`,
      
      // Fisik, Medis, & Seragam
      "Tinggi (cm)": c.tinggi_badan,
      "Berat (kg)": c.berat_badan,
      "Bertato": c.bertato,
      "Kacamata": c.berkacamata,
      "Patah Tulang": c.patah_tulang,
      "Riwayat Operasi": c.riwayat_operasi === 'Ya' ? c.detail_operasi : 'Tidak',
      "Sakit Serius (1 Thn)": c.sakit_serius === 'Ya' ? c.detail_sakit : 'Tidak',
      "Ukuran (Baju/Celana/Sepatu)": `${c.ukuran_baju} / ${c.ukuran_celana} / ${c.ukuran_sepatu}`,
      
      // Pendidikan & Skill (Format rapi dari JSON)
      "Riwayat Pendidikan": formatPendidikan(c.riwayat_pendidikan) || c.pendidikan_terakhir,
      "Kemampuan Bahasa": formatBahasa(c.kemampuan_bahasa),
      "Pelatihan & Sertifikasi": formatPelatihan(c.riwayat_pelatihan),
      
      // Keahlian Khusus Keamanan
      "Bisa Berenang": c.bisa_berenang,
      "Bisa Beladiri": c.bisa_beladiri === 'Ya' ? c.detail_beladiri : 'Tidak',
      "Takut Ketinggian": c.takut_tinggi === 'Ya' ? c.detail_takut_tinggi : 'Tidak',
      "Keahlian Lainnya": c.keterampilan_lain || '-',
      
      // Riwayat Karir
      "Pengalaman Kerja": c.riwayat_kerja || '-',
      "Gaji Terakhir": c.gaji_terakhir || '-',
      "Gaji Diharapkan": c.gaji_diharapkan || '-',
      "Alasan Keluar": c.alasan_keluar || '-',
      
      // Informasi Tambahan
      "Sumber Loker": c.info_lowongan,
      "Relasi Internal": c.kenalan_syntegra === 'Ya' ? c.detail_kenalan : 'Tidak Ada',
      
      // Link Berkas Utama (Bisa diklik dari Excel)
      "Link KTP": c.berkas_ktp_url || '-',
      "Link Ijazah": c.berkas_ijazah_url || '-',
      "Link SKCK": c.berkas_skck_url || '-'
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    
    // Auto-size lebar kolom untuk kenyamanan membaca di Excel
    const wscols = Object.keys(dataToExport[0] || {}).map(key => ({ wch: Math.max(15, key.length + 5) }));
    worksheet['!cols'] = wscols;

    const workbook = XLSX.utils.book_new();
    const sheetName = activeTab === 'PENDING' ? 'Pelamar Baru' : activeTab === 'INTI' ? 'Karyawan Aktif' : 'Bank Data';
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
    
    // Nama file disesuaikan dengan tab yang sedang aktif
    XLSX.writeFile(workbook, `Database_HR_SWS_${sheetName}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const downloadQRCode = () => {
    const canvas = document.getElementById("qrCodeCanvas");
    if (canvas) {
      const pngUrl = canvas.toDataURL("image/png").replace("image/png", "image/octet-stream");
      let downloadLink = document.createElement("a");
      downloadLink.href = pngUrl;
      downloadLink.download = "QR_Pendaftaran.png";
      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);
    }
  };

  let filteredData = candidates.filter(c => c.status === activeTab);
  if (searchTerm) filteredData = filteredData.filter(c => c.nama_lengkap.toLowerCase().includes(searchTerm.toLowerCase()) || c.nik_ktp.includes(searchTerm));
  if (filterJasa) filteredData = filteredData.filter(c => c.bidang_jasa === filterJasa);
  
  // SUDAH DIUPDATE MENGGUNAKAN alamat_domisili
  if (filterDomisili) filteredData = filteredData.filter(c => c.alamat_domisili && c.alamat_domisili.toLowerCase().includes(filterDomisili.toLowerCase()));
  const uniqueDomisili = [...new Set(candidates.map(c => c.alamat_domisili).filter(Boolean))];

  // Helper untuk parsing JSON Array (Pendidikan, Pelatihan, & Bahasa)
  const safeParseJSON = (jsonStr) => {
    // Menambahkan pengecekan tipe object (karena Supabase mengembalikan JSONB sebagai object/array asli, bukan string)
    if (!jsonStr) return [];
    if (typeof jsonStr === 'object') return jsonStr;
    try { return JSON.parse(jsonStr); } catch (e) { return []; }
  };

  return (
    <div className="p-4 md:p-8 bg-gray-100 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-800">Enterprise HR Dashboard</h1>
          <div className="flex gap-2">
            <button onClick={() => setShowQR(!showQR)} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded shadow transition">{showQR ? 'Tutup QR' : 'QR Pendaftaran'}</button>
            <button onClick={() => {localStorage.removeItem('isAuthenticated'); setAuth(false)}} className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded shadow transition">Logout</button>
          </div>
        </div>

        {/* QR Section */}
        {showQR && (
          <div className="bg-white p-6 rounded shadow mb-6 text-center flex flex-col items-center animate-fade-in-down">
            <h2 className="font-bold mb-4 text-gray-700">Scan QR Code Ini Untuk Mendaftar</h2>
            <div className="inline-block p-4 border rounded-xl shadow-sm bg-white mb-4">
              <QRCodeCanvas id="qrCodeCanvas" value={`${window.location.origin}/FormRekrutmen`} size={180} level={"H"} />
            </div>
            <button onClick={downloadQRCode} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-full font-bold text-sm shadow-md transition transform hover:scale-105">
              ⬇️ Download QR (PNG)
            </button>
          </div>
        )}
        
        {/* Tab Counters */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {['PENDING', 'INTI', 'BANK_DATA'].map(tab => (
            <div key={tab} onClick={() => setActiveTab(tab)} className={`cursor-pointer border-l-4 p-4 rounded shadow-sm transition-all transform hover:scale-105 ${activeTab === tab ? 'bg-white font-bold ring-2 ring-blue-400' : 'bg-gray-50 hover:bg-white'}`}>
              <h3 className="text-sm uppercase text-gray-600">{tab === 'PENDING' ? 'Pelamar Baru' : tab === 'INTI' ? 'Karyawan Aktif' : 'Bank Data'}</h3>
              <p className="text-2xl">{candidates.filter(c => c.status === tab).length}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-t-lg border-b grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <input type="text" value={searchTerm} placeholder="Cari Nama / NIK..." className="p-2 border rounded w-full text-sm" onChange={(e) => setSearchTerm(e.target.value)} />
          <select value={filterJasa} className="p-2 border rounded w-full text-sm" onChange={(e) => setFilterJasa(e.target.value)}>
            <option value="">Semua Divisi / Jasa</option>
            <option value="Security">Security (Satpam)</option>
            <option value="Cleaning Service">Cleaning Service</option>
            <option value="Parking Service">Parking Service</option>
            <option value="Labour Supply (Tenaga Kerja)">Labour Supply</option>
          </select>
          <select value={filterDomisili} className="p-2 border rounded w-full text-sm" onChange={(e) => setFilterDomisili(e.target.value)}>
            <option value="">Semua Area Domisili</option>
            <option value="Semua">Tampilkan Semua (Termasuk Kosong)</option>
            {uniqueDomisili.map((dom, i) => <option key={i} value={dom}>{dom}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button onClick={handleRefresh} className="bg-gray-200 hover:bg-gray-300 px-3 py-2 rounded text-sm font-bold shadow" title="Refresh Data">↻ Refresh</button>
            <button onClick={exportToExcel} className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded text-sm font-bold shadow">📥 Excel</button>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white shadow rounded-b-lg overflow-x-auto mb-10">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Profil Karyawan</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Divisi & Domisili</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Plotting Penempatan</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {loading ? (
                <tr><td colSpan="4" className="px-6 py-12 text-center text-blue-600 font-bold animate-pulse">Sedang Memuat Data Terbaru...</td></tr>
              ) : filteredData.length === 0 ? (
                <tr><td colSpan="4" className="px-6 py-8 text-center text-gray-500">Tidak ada data ditemukan.</td></tr>
              ) : (
                filteredData.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900">{c.nama_lengkap}</div>
                      <div className="text-xs text-gray-500">{c.jenis_kelamin} | {c.tanggal_lahir}</div>
                      <div className="text-xs text-blue-600 mt-1">HP: {c.no_hp}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-purple-100 text-purple-800 text-xs px-2 py-1 rounded font-bold block w-fit mb-1">{c.bidang_jasa}</span>
                      {/* SUDAH DIUPDATE MENGGUNAKAN alamat_domisili */}
                      <div className="text-sm text-gray-600 mt-1">📍 {c.alamat_domisili || 'Tidak disebutkan'}</div>
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-700">{c.lokasi_penempatan || '-'}</td>
                    <td className="px-6 py-4 text-center">
                    <button 
                      onClick={() => {
                        setSelectedCandidate(c); 
                        setLokasiInput(c.lokasi_penempatan || ''); 
                        setNikInput(c.nik_karyawan || ''); 
                      }} 
                      className="bg-gray-800 hover:bg-black text-white text-xs px-4 py-2 rounded shadow transition"
                    >
                      Buka Profil Lengkap
                    </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* MODAL PROFIL LENGKAP (DOSSIER) */}
        {selectedCandidate && (
          <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-6xl my-8 flex flex-col max-h-[90vh]">
              
              {/* Header Modal */}
              <div className="bg-blue-800 px-6 py-4 flex justify-between items-center text-white rounded-t-lg sticky top-0 z-10">
                <div>
                  <h2 className="font-bold text-xl uppercase tracking-wider">Dossier: {selectedCandidate.nama_lengkap}</h2>
                  {/* SUDAH DIUPDATE MENGGUNAKAN alamat_domisili */}
                  <p className="text-sm text-blue-200">Kandidat {selectedCandidate.bidang_jasa} - {selectedCandidate.alamat_domisili || 'Tanpa Domisili'}</p>
                </div>
                <button onClick={() => setSelectedCandidate(null)} className="font-bold text-3xl leading-none hover:text-red-300 transition">&times;</button>
              </div>
              
              {/* Body Modal (Scrollable) */}
              <div className="p-6 overflow-y-auto bg-gray-100">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  
                  {/* KOLOM KIRI */}
                  <div className="space-y-6">
                    {/* 1. Identitas Pribadi */}
                    <div className="bg-white p-4 rounded shadow-sm border-t-2 border-blue-500">
                      <h3 className="font-bold text-blue-800 mb-3 border-b pb-2 text-sm uppercase">Identitas Pribadi</h3>
                      <table className="w-full text-sm text-gray-700">
                        <tbody>
                          <tr className="border-b border-gray-100"><td className="py-1 text-gray-500 w-1/3">NIK KTP</td><td className="py-1 font-semibold">{selectedCandidate.nik_ktp}</td></tr>
                          <tr className="border-b border-gray-100"><td className="py-1 text-gray-500">Warga Negara</td><td className="py-1 font-semibold">{selectedCandidate.kewarganegaraan}</td></tr>
                          <tr className="border-b border-gray-100"><td className="py-1 text-gray-500">TTL</td><td className="py-1 font-semibold">{selectedCandidate.tempat_lahir}, {selectedCandidate.tanggal_lahir}</td></tr>
                          <tr className="border-b border-gray-100"><td className="py-1 text-gray-500">Agama / Darah</td><td className="py-1 font-semibold">{selectedCandidate.agama} / Gol. {selectedCandidate.golongan_darah}</td></tr>
                          <tr><td className="py-1 text-gray-500">Alamat Lengkap</td><td className="py-1 font-semibold">{selectedCandidate.alamat_lengkap}</td></tr>
                        </tbody>
                      </table>
                    </div>

                    {/* 2. Keluarga & Kontak Darurat (SUDAH DIUPDATE KE LOGIKA PTKP) */}
                    <div className="bg-white p-4 rounded shadow-sm border-t-2 border-blue-500">
                      <h3 className="font-bold text-blue-800 mb-3 border-b pb-2 text-sm uppercase">Keluarga & Darurat</h3>
                      <p className="text-sm text-gray-700 mb-2">
                        <span className="text-gray-500 w-1/3 inline-block">Status PTKP:</span> 
                        <span className="font-bold bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs">{selectedCandidate.status_pernikahan || '-'}</span>
                      </p>
                      
                      {selectedCandidate.status_pernikahan && selectedCandidate.status_pernikahan !== 'TK/0' && (
                        <div className="bg-gray-50 p-2 rounded text-xs mb-3 space-y-1">
                          {selectedCandidate.status_pernikahan.startsWith('K') && (
                             <p><span className="text-gray-500">Suami/Istri:</span> {selectedCandidate.nama_pasangan || '-'} {selectedCandidate.pasangan_pekerjaan ? `(${selectedCandidate.pasangan_pekerjaan})` : ''}</p>
                          )}
                          <p><span className="text-gray-500">Tanggungan/Anak:</span> {selectedCandidate.detail_anak || '-'}</p>
                        </div>
                      )}
                      
                      <div className="bg-red-50 p-3 rounded border border-red-100 mt-2">
                        <p className="font-bold text-red-800 text-xs uppercase mb-1">Kontak Darurat (Emergency)</p>
                        <p className="text-sm"><b>{selectedCandidate.kontak_darurat_nama}</b> ({selectedCandidate.kontak_darurat_hub}) - <span className="font-bold text-red-600">📞 {selectedCandidate.kontak_darurat_telp}</span></p>
                      </div>
                    </div>

                    {/* 3. Pendidikan & Bahasa */}
                    <div className="bg-white p-4 rounded shadow-sm border-t-2 border-blue-500">
                      <h3 className="font-bold text-blue-800 mb-3 border-b pb-2 text-sm uppercase">Pendidikan & Bahasa</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs text-left mb-3">
                          <thead className="bg-gray-100 text-gray-600">
                            <tr><th className="p-2">Tingkat</th><th className="p-2">Institusi</th><th className="p-2">Jurusan</th><th className="p-2">Tahun</th></tr>
                          </thead>
                          <tbody>
                            {safeParseJSON(selectedCandidate.riwayat_pendidikan).map((edu, idx) => (
                              <tr key={idx} className="border-b border-gray-100">
                                <td className="p-2 font-semibold">{edu.tingkat}</td>
                                <td className="p-2">{edu.institusi} <span className="text-gray-400">({edu.kota})</span></td>
                                <td className="p-2">{edu.jurusan || '-'}</td>
                                <td className="p-2">{edu.tahun_lulus}</td>
                              </tr>
                            ))}
                            {/* Fallback untuk data lama */}
                            {!selectedCandidate.riwayat_pendidikan && selectedCandidate.pendidikan_terakhir && (
                               <tr><td className="p-2 font-semibold">{selectedCandidate.pendidikan_terakhir}</td><td colSpan="3" className="p-2 italic text-gray-500">Data lama (Detail tidak tersedia)</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                      
                      {/* BAHASA DINAMIS (SUDAH DIUPDATE KE ARRAY) */}
                      <div className="mt-3 border-t pt-3">
                        <p className="text-xs font-bold text-gray-600 mb-2">Penguasaan Bahasa:</p>
                        <div className="flex flex-wrap gap-2">
                          {safeParseJSON(selectedCandidate.kemampuan_bahasa).length > 0 ? (
                            safeParseJSON(selectedCandidate.kemampuan_bahasa).map((lang, idx) => (
                               <span key={idx} className="bg-indigo-50 border border-indigo-100 text-indigo-800 text-xs px-2 py-1 rounded shadow-sm">
                                 <b>{lang.nama_bahasa}</b>: {lang.tingkat}
                               </span>
                            ))
                          ) : (
                             /* Fallback jika pelamar mendaftar menggunakan form versi lama */
                             <div className="flex gap-4 text-xs bg-gray-50 p-2 rounded w-full">
                               <p><span className="text-gray-500">Bhs. Indonesia:</span> <b>{selectedCandidate.bahasa_indonesia || '-'}</b></p>
                               <p><span className="text-gray-500">Bhs. Inggris:</span> <b>{selectedCandidate.bahasa_inggris || '-'}</b></p>
                             </div>
                          )}
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* KOLOM KANAN */}
                  <div className="space-y-6">
                    {/* 4. Fisik & Medis */}
                    <div className="bg-white p-4 rounded shadow-sm border-t-2 border-red-500">
                      <h3 className="font-bold text-red-800 mb-3 border-b pb-2 text-sm uppercase">Fisik & Riwayat Medis</h3>
                      <div className="grid grid-cols-2 gap-4 text-sm text-gray-700">
                        <div>
                          <p className="mb-1"><span className="text-gray-500">Tinggi / Berat:</span> <b>{selectedCandidate.tinggi_badan} cm / {selectedCandidate.berat_badan} kg</b></p>
                          <p className="mb-1"><span className="text-gray-500">Tato / Kacamata:</span> <b>{selectedCandidate.bertato} / {selectedCandidate.berkacamata}</b></p>
                          <p className="mb-1"><span className="text-gray-500">Takut Tinggi:</span> <b>{selectedCandidate.takut_tinggi}</b> {selectedCandidate.takut_tinggi === 'Ya' && `(${selectedCandidate.detail_takut_tinggi})`}</p>
                        </div>
                        <div>
                          <p className="mb-1"><span className="text-gray-500">Patah Tulang:</span> <b>{selectedCandidate.patah_tulang}</b></p>
                          <p className="mb-1"><span className="text-gray-500">Riwayat Operasi:</span> <b>{selectedCandidate.riwayat_operasi}</b> {selectedCandidate.riwayat_operasi === 'Ya' && <span className="block text-xs italic text-red-600">{selectedCandidate.detail_operasi}</span>}</p>
                          <p className="mb-1"><span className="text-gray-500">Sakit Serius 1 Thn:</span> <b>{selectedCandidate.sakit_serius}</b> {selectedCandidate.sakit_serius === 'Ya' && <span className="block text-xs italic text-red-600">{selectedCandidate.detail_sakit}</span>}</p>
                        </div>
                      </div>
                      <div className="mt-3 pt-2 border-t border-gray-100 text-xs text-gray-600">
                        <b>Ukuran Seragam:</b> Baju [{selectedCandidate.ukuran_baju}] | Celana [{selectedCandidate.ukuran_celana}] | Sepatu [{selectedCandidate.ukuran_sepatu}]
                      </div>
                    </div>

                    {/* 5. Pelatihan, Keahlian & Riwayat Kerja */}
                    <div className="bg-white p-4 rounded shadow-sm border-t-2 border-green-500">
                      <h3 className="font-bold text-green-800 mb-3 border-b pb-2 text-sm uppercase">Pelatihan, Keahlian & Karir</h3>
                      
                      {/* Skills Tambahan */}
                      <div className="flex gap-3 mb-3 text-xs bg-green-50 p-2 rounded">
                        <span className="bg-white border px-2 py-1 rounded shadow-sm">🏊 Berenang: <b>{selectedCandidate.bisa_berenang}</b></span>
                        <span className="bg-white border px-2 py-1 rounded shadow-sm">🥋 Beladiri: <b>{selectedCandidate.bisa_beladiri} {selectedCandidate.bisa_beladiri === 'Ya' ? `(${selectedCandidate.detail_beladiri})` : ''}</b></span>
                        {selectedCandidate.keterampilan_lain && <span className="bg-white border px-2 py-1 rounded shadow-sm">💡 Lainnya: <b>{selectedCandidate.keterampilan_lain}</b></span>}
                      </div>

                      {/* Tabel Sertifikasi Dinamis */}
                      <div className="overflow-x-auto mb-3">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-gray-100 text-gray-600">
                            <tr><th className="p-2">Sertifikasi</th><th className="p-2">Penyelenggara</th><th className="p-2">Tahun</th><th className="p-2">Tingkat</th></tr>
                          </thead>
                          <tbody>
                            {safeParseJSON(selectedCandidate.riwayat_pelatihan).filter(p => p.jenis_sertifikasi).map((pel, idx) => (
                              <tr key={idx} className="border-b border-gray-100">
                                <td className="p-2 font-semibold">{pel.jenis_sertifikasi}</td>
                                <td className="p-2">{pel.institusi}</td><td className="p-2">{pel.tahun}</td><td className="p-2">{pel.tingkat}</td>
                              </tr>
                            ))}
                            {safeParseJSON(selectedCandidate.riwayat_pelatihan).filter(p => p.jenis_sertifikasi).length === 0 && (
                              <tr><td colSpan="4" className="p-2 italic text-gray-400 text-center">Tidak ada data sertifikasi/pelatihan.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="text-sm text-gray-700 bg-gray-50 p-3 rounded">
                         <p className="font-bold text-gray-500 text-xs mb-1">Riwayat Pekerjaan:</p>
                         <p className="whitespace-pre-wrap mb-2">{selectedCandidate.riwayat_kerja || '-'}</p>
                         <div className="grid grid-cols-2 gap-2 text-xs border-t pt-2">
                            <p><span className="text-gray-500">Gaji Terakhir:</span> {selectedCandidate.gaji_terakhir || '-'}</p>
                            <p><span className="text-gray-500">Gaji Harapan:</span> {selectedCandidate.gaji_diharapkan || '-'}</p>
                            <p className="col-span-2"><span className="text-gray-500">Alasan Keluar:</span> {selectedCandidate.alasan_keluar || '-'}</p>
                         </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* AREA BAWAH FULL WIDTH */}
                <div className="mt-6">
                   {/* 6. Arsip Dokumen */}
                   <div className="bg-white p-4 rounded shadow-sm border-t-2 border-gray-400 mb-6">
                      <h3 className="font-bold text-gray-800 mb-3 border-b pb-2 text-sm uppercase">Arsip Dokumen Pelamar</h3>
                      <div className="grid grid-cols-3 md:grid-cols-5 lg:grid-cols-7 gap-2">
                        {selectedCandidate.berkas_pas_foto_url && <a href={selectedCandidate.berkas_pas_foto_url} target="_blank" rel="noreferrer" className="bg-blue-100 hover:bg-blue-200 text-blue-800 p-2 text-xs font-bold text-center rounded border border-blue-200 truncate">📷 Foto</a>}
                        {selectedCandidate.berkas_ktp_url && <a href={selectedCandidate.berkas_ktp_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">📄 KTP</a>}
                        {selectedCandidate.berkas_kk_url && <a href={selectedCandidate.berkas_kk_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">📄 KK</a>}
                        {selectedCandidate.berkas_ijazah_url && <a href={selectedCandidate.berkas_ijazah_url} target="_blank" rel="noreferrer" className="bg-green-100 hover:bg-green-200 text-green-800 p-2 text-xs font-bold text-center rounded border border-green-200 truncate">🎓 Ijazah</a>}
                        {selectedCandidate.berkas_skck_url && <a href={selectedCandidate.berkas_skck_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">📄 SKCK</a>}
                        {selectedCandidate.berkas_surat_sehat_url && <a href={selectedCandidate.berkas_surat_sehat_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">🏥 S. Sehat</a>}
                        {selectedCandidate.berkas_buku_rek_url && <a href={selectedCandidate.berkas_buku_rek_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">💳 Buku Rek</a>}
                        
                        {selectedCandidate.berkas_vaksin_url && <a href={selectedCandidate.berkas_vaksin_url} target="_blank" rel="noreferrer" className="bg-purple-100 hover:bg-purple-200 text-purple-800 p-2 text-xs font-bold text-center rounded border border-purple-200 truncate">💉 Vaksin</a>}
                        {selectedCandidate.berkas_referensi_kerja_url && <a href={selectedCandidate.berkas_referensi_kerja_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">💼 Ref. Kerja</a>}
                        {selectedCandidate.berkas_cv_url && <a href={selectedCandidate.berkas_cv_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">📄 CV</a>}
                        {selectedCandidate.berkas_sertifikat_url && <a href={selectedCandidate.berkas_sertifikat_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">🏅 Sertifikat</a>}
                        {selectedCandidate.berkas_npwp_url && <a href={selectedCandidate.berkas_npwp_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">📄 NPWP</a>}
                        {selectedCandidate.berkas_bpjs_tk_url && <a href={selectedCandidate.berkas_bpjs_tk_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">📄 BPJS TK</a>}
                        {selectedCandidate.berkas_bpjs_kes_url && <a href={selectedCandidate.berkas_bpjs_kes_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">📄 BPJS Kes</a>}
                        {selectedCandidate.berkas_sim_url && <a href={selectedCandidate.berkas_sim_url} target="_blank" rel="noreferrer" className="bg-gray-200 hover:bg-gray-300 p-2 text-xs font-bold text-center rounded truncate">🚗 SIM</a>}
                      </div>
                      
                      <div className="mt-3 text-xs text-gray-500 italic flex gap-4">
                         <span>Info Loker: <b>{selectedCandidate.info_lowongan}</b></span>
                         <span>Relasi Internal: <b>{selectedCandidate.kenalan_syntegra === 'Ya' ? selectedCandidate.detail_kenalan : 'Tidak Ada'}</b></span>
                      </div>
                   </div>

                   {/* 7. Action Area (Input Plotting & NIK) */}
                   <div className="bg-yellow-50 p-4 rounded border border-yellow-300 shadow-sm">
                     <h3 className="font-bold text-yellow-800 mb-3 uppercase text-sm">Update Data / Plotting (Admin Only)</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <div>
                         <label className="block text-xs font-bold text-gray-600 mb-1">NIK Karyawan (Jika Diterima)</label>
                         <input type="text" value={nikInput} onChange={(e) => setNikInput(e.target.value)} placeholder="Contoh: 2026001" className="border p-2 rounded w-full text-sm bg-white" />
                       </div>
                       <div>
                         <label className="block text-xs font-bold text-gray-600 mb-1">Area / Plotting Penempatan</label>
                         <input type="text" value={lokasiInput} onChange={(e) => setLokasiInput(e.target.value)} placeholder="Contoh: PTPN 1 Regional 1" className="border p-2 rounded w-full text-sm bg-white" />
                       </div>
                     </div>
                     <button onClick={() => saveCandidateInfo(selectedCandidate.id)} className="mt-4 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded text-sm font-bold shadow w-full transition">💾 Simpan NIK & Penempatan</button>
                   </div>
                </div>
              </div>
              
              {/* Footer Modal (Status Update) */}
              <div className="bg-gray-200 px-6 py-4 rounded-b-lg flex flex-wrap justify-end gap-2 border-t border-gray-300">
                {selectedCandidate.status !== 'INTI' && <button onClick={() => updateStatus(selectedCandidate.id, 'INTI')} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded font-bold shadow text-sm transition">✅ Jadikan Karyawan Aktif</button>}
                {selectedCandidate.status !== 'BANK_DATA' && <button onClick={() => updateStatus(selectedCandidate.id, 'BANK_DATA')} className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded font-bold shadow text-sm transition">🗄️ Pindahkan ke Bank Data</button>}
                {selectedCandidate.status !== 'PENDING' && <button onClick={() => updateStatus(selectedCandidate.id, 'PENDING')} className="bg-yellow-500 hover:bg-yellow-600 text-white px-4 py-2 rounded font-bold shadow text-sm transition">↩️ Kembalikan ke Seleksi</button>}
              </div>

            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default AdminDashboard;