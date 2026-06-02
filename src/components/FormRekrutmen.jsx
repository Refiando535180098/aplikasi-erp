import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
// --- MODIFIKASI: Import Supabase Client ---
import { supabase } from '../supabase'; 

const FormRekrutmen = () => {
  const navigate = useNavigate();
  
  // State dasar (domisili_lamaran diganti menjadi alamat_domisili)
  const [formData, setFormData] = useState({
    bidang_jasa: 'Security (Satpam)', alamat_domisili: '',
    nama_lengkap: '', nik_ktp: '', kewarganegaraan: 'WNI', jenis_kelamin: 'Laki-laki', 
    tempat_lahir: '', tanggal_lahir: '', agama: 'Islam', status_pernikahan: 'TK/0', 
    golongan_darah: '-', no_hp: '', alamat_lengkap: '',
    nama_pasangan: '', pasangan_ttl: '', pasangan_pekerjaan: '', detail_anak: '',
    kontak_darurat_nama: '', kontak_darurat_hub: '', kontak_darurat_telp: '',
    tinggi_badan: '', berat_badan: '', ukuran_baju: 'M', ukuran_celana: '', ukuran_sepatu: '',
    bertato: 'Tidak', berkacamata: 'Tidak', riwayat_operasi: 'Tidak', detail_operasi: '',
    patah_tulang: 'Tidak', sakit_serius: 'Tidak', detail_sakit: '',
    bahasa_indonesia: 'Baik', bahasa_inggris: 'Cukup',
    riwayat_kerja: '', gaji_terakhir: '', alasan_keluar: '', gaji_diharapkan: '', 
    bisa_berenang: 'Tidak', bisa_beladiri: 'Tidak', detail_beladiri: '',
    takut_tinggi: 'Tidak', detail_takut_tinggi: '', keterampilan_lain: '',
    info_lowongan: 'Iklan', kenalan_syntegra: 'Tidak', detail_kenalan: ''
  });

  const [pendidikanList, setPendidikanList] = useState([
    { tingkat: 'SMA/SMK', institusi: '', jurusan: '', tahun_lulus: '', kota: '' }
  ]);

  const [pelatihanList, setPelatihanList] = useState([
    { jenis_sertifikasi: 'Gada Pratama', institusi: '', tahun: '', tingkat: '' }
  ]);

  const [files, setFiles] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handleFileChange = (e) => setFiles({ ...files, [e.target.name]: e.target.files[0] });

  const handlePendidikanChange = (index, field, value) => {
    const newList = [...pendidikanList];
    newList[index][field] = value;
    setPendidikanList(newList);
  };
  const addPendidikan = () => setPendidikanList([...pendidikanList, { tingkat: 'S1', institusi: '', jurusan: '', tahun_lulus: '', kota: '' }]);
  const removePendidikan = (index) => setPendidikanList(pendidikanList.filter((_, i) => i !== index));

  const handlePelatihanChange = (index, field, value) => {
    const newList = [...pelatihanList];
    newList[index][field] = value;
    setPelatihanList(newList);
  };
  const addPelatihan = () => setPelatihanList([...pelatihanList, { jenis_sertifikasi: '', institusi: '', tahun: '', tingkat: '' }]);
  const removePelatihan = (index) => setPelatihanList(pelatihanList.filter((_, i) => i !== index));

  // --- MODIFIKASI: UPLOAD FILE KE SUPABASE STORAGE ---
  const uploadFile = async (file, pathName) => {
    if (!file) return null;
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${pathName}_${formData.nik_ktp}_${Date.now()}.${fileExt}`;
    
    // Upload ke bucket bernama 'dokumen' di Supabase
    const { data, error } = await supabase.storage
      .from('dokumen')
      .upload(fileName, file);

    if (error) {
      console.error(`Gagal upload ${pathName}:`, error.message);
      throw error;
    }
    
    // Ambil URL Publik dari file yang baru saja diupload
    const { data: publicUrlData } = supabase.storage
      .from('dokumen')
      .getPublicUrl(fileName);

    return publicUrlData.publicUrl;
  };

  // --- MODIFIKASI: SUBMIT FORM KE SUPABASE DATABASE ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      // Tunggu semua proses upload selesai dan dapatkan URL-nya
      const ktpUrl = await uploadFile(files.file_ktp, 'KTP');
      const kkUrl = await uploadFile(files.file_kk, 'KK');
      const rekUrl = await uploadFile(files.file_rek, 'REK');
      const skckUrl = await uploadFile(files.file_skck, 'SKCK');
      const suratSehatUrl = await uploadFile(files.file_surat_sehat, 'SEHAT');
      const npwpUrl = await uploadFile(files.file_npwp, 'NPWP');
      const bjsTkUrl = await uploadFile(files.file_bpjs_tk, 'BPJS_TK');
      const bjsKesUrl = await uploadFile(files.file_bpjs_kes, 'BPJS_KES');
      const simUrl = await uploadFile(files.file_sim, 'SIM');
      const ijazahUrl = await uploadFile(files.file_ijazah, 'IJAZAH');
      const fotoUrl = await uploadFile(files.file_pas_foto, 'FOTO');
      const cvUrl = await uploadFile(files.file_cv, 'CV');
      const sertifikatUrl = await uploadFile(files.file_sertifikat, 'SERTIFIKAT');
      const refKerjaUrl = await uploadFile(files.file_referensi_kerja, 'REF_KERJA');
      const vaksinUrl = await uploadFile(files.file_vaksin, 'VAKSIN');
      
      const payload = {
        ...formData,
        tinggi_badan: parseInt(formData.tinggi_badan),
        berat_badan: parseInt(formData.berat_badan),
        berkas_ktp_url: ktpUrl, 
        berkas_kk_url: kkUrl, 
        berkas_buku_rek_url: rekUrl, 
        berkas_skck_url: skckUrl, 
        berkas_surat_sehat_url: suratSehatUrl,
        berkas_npwp_url: npwpUrl, 
        berkas_bpjs_tk_url: bjsTkUrl, 
        berkas_bpjs_kes_url: bjsKesUrl, 
        berkas_sim_url: simUrl,
        berkas_ijazah_url: ijazahUrl,
        berkas_pas_foto_url: fotoUrl,
        berkas_cv_url: cvUrl,
        berkas_sertifikat_url: sertifikatUrl,
        berkas_referensi_kerja_url: refKerjaUrl,
        berkas_vaksin_url: vaksinUrl,
        // Array JSON langsung diparsing oleh Supabase JSONB
        riwayat_pendidikan: JSON.stringify(pendidikanList),
        riwayat_pelatihan: JSON.stringify(pelatihanList),
        status: 'PENDING'
      };

      // Insert data payload ke tabel 'candidates' di Supabase
      const { error } = await supabase
        .from('candidates')
        .insert([payload]);

      if (error) throw error;
      
      alert("Lamaran berhasil dikirim dan tersimpan di sistem!");
      window.location.reload();
    } catch (error) {
      alert("Terjadi kesalahan saat mengirim lamaran: " + error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="max-w-4xl mx-auto bg-white p-6 md:p-8 rounded-lg shadow-lg border-t-4 border-blue-600">
        <div className="flex justify-between items-center mb-6 border-b pb-4">
          <div>
            <h1 className="text-2xl font-bold text-blue-800">Portal Karir Terpadu</h1>
            <p className="text-sm text-gray-500">Formulir Aplikasi Pendaftaran Calon Karyawan</p>
          </div>
          <button onClick={() => navigate('/cek-status')} className="text-sm bg-gray-200 hover:bg-gray-300 text-gray-800 font-semibold py-2 px-4 rounded shadow">
            Cek Status
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6 text-sm">
          
          {/* SECTION 1: POSISI */}
          <div className="bg-blue-50 p-4 rounded-md border border-blue-100">
            <h2 className="font-bold mb-3 text-blue-800">1. Posisi & Domisili</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-gray-600 font-semibold">Bidang Jasa yang Dilamar</label>
                <select name="bidang_jasa" onChange={handleInputChange} className="p-2 border rounded w-full mt-1 bg-white">
                  <option value="Security (Satpam)">Security (Satpam)</option>
                  <option value="Cleaning Service">Cleaning Service</option>
                  <option value="Parking Service">Parking Service</option>
                  <option value="Labour Supply (Tenaga Kerja)">Labour Supply (Tenaga Kerja Umum)</option>
                </select>
              </div>
              <div>
                <label className="text-gray-600 font-semibold">Alamat Lengkap Domisili</label>
                <textarea name="alamat_domisili" placeholder="Contoh: Jl. Merdeka No. 123, Jakarta" onChange={handleInputChange} required className="p-2 border rounded w-full"></textarea>
              </div>
            </div>
          </div>

          {/* SECTION 2: DATA DIRI & KELUARGA */}
          <div className="bg-gray-50 p-4 rounded-md border">
            <h2 className="font-bold mb-3 text-gray-800">2. Data Diri & Keluarga</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input type="text" name="nama_lengkap" placeholder="Nama Lengkap Sesuai KTP" onChange={handleInputChange} required className="p-2 border rounded w-full" />
              <div className="flex gap-2">
                <input type="number" name="nik_ktp" placeholder="NIK KTP (16 Digit)" onChange={handleInputChange} required className="p-2 border rounded w-2/3" />
                <input type="text" name="kewarganegaraan" placeholder="Kewarganegaraan" value={formData.kewarganegaraan} onChange={handleInputChange} required className="p-2 border rounded w-1/3" />
              </div>
              
              <div className="flex gap-2">
                <input type="text" name="tempat_lahir" placeholder="Tempat Lahir" onChange={handleInputChange} required className="p-2 border rounded w-1/2" />
                <input type="date" name="tanggal_lahir" onChange={handleInputChange} required className="p-2 border rounded w-1/2 text-gray-500" />
              </div>
              
              <div className="flex gap-2">
                <select name="jenis_kelamin" onChange={handleInputChange} className="p-2 border rounded w-1/2 bg-white">
                  <option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option>
                </select>
                <select name="golongan_darah" onChange={handleInputChange} className="p-2 border rounded w-1/2 bg-white">
                  <option value="-">Gol. Darah: -</option><option value="A">A</option><option value="B">B</option><option value="AB">AB</option><option value="O">O</option>
                </select>
              </div>

              <div className="flex gap-2">
                <select name="agama" onChange={handleInputChange} className="p-2 border rounded w-1/2 bg-white">
                  <option value="Islam">Islam</option><option value="Kristen">Kristen</option><option value="Katolik">Katolik</option><option value="Hindu">Hindu</option><option value="Buddha">Buddha</option><option value="Konghucu">Konghucu</option>
                </select>
                
                {/* DROPDOWN PTKP BARU */}
                <select name="status_pernikahan" onChange={handleInputChange} className="p-2 border rounded w-1/2 bg-white font-semibold text-blue-800">
                  <optgroup label="Tidak Kawin (TK)">
                    <option value="TK/0">TK/0 (Belum/Janda/Duda, 0 Tanggungan)</option>
                    <option value="TK/1">TK/1 (Belum/Janda/Duda, 1 Tanggungan)</option>
                    <option value="TK/2">TK/2 (Belum/Janda/Duda, 2 Tanggungan)</option>
                    <option value="TK/3">TK/3 (Belum/Janda/Duda, 3 Tanggungan)</option>
                  </optgroup>
                  <optgroup label="Kawin (K)">
                    <option value="K/0">K/0 (Kawin, 0 Tanggungan)</option>
                    <option value="K/1">K/1 (Kawin, 1 Tanggungan)</option>
                    <option value="K/2">K/2 (Kawin, 2 Tanggungan)</option>
                    <option value="K/3">K/3 (Kawin, 3 Tanggungan)</option>
                  </optgroup>
                </select>
              </div>
              
              <input type="number" name="no_hp" placeholder="No WhatsApp Aktif" onChange={handleInputChange} required className="p-2 border rounded w-full" />
              <input type="number" name="no_telp" placeholder="No Telepon" onChange={handleInputChange} className="p-2 border rounded w-full md:col" />
              <textarea name="alamat_lengkap" placeholder="Alamat Lengkap Saat Ini" onChange={handleInputChange} required className="p-2 border rounded w-full md:col-span-2" rows="2"></textarea>

              {/* TANGGUNGAN KELUARGA DINAMIS BERDASARKAN PTKP */}
              {formData.status_pernikahan !== 'TK/0' && (
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-3 bg-blue-50 p-3 rounded border border-blue-100">
                  <div className="md:col-span-3 mb-1 border-b border-blue-200 pb-1">
                    <span className="text-xs font-bold text-blue-800 uppercase">Detail Data Tanggungan (Sesuai Status PTKP)</span>
                  </div>
                  
                  {/* Form Pasangan HANYA muncul jika statusnya Kawin (K/) */}
                  {formData.status_pernikahan.startsWith('K/') && (
                    <>
                      <input type="text" name="nama_pasangan" placeholder="Nama Suami / Istri" onChange={handleInputChange} className="p-2 border rounded w-full" />
                      <input type="text" name="pasangan_ttl" placeholder="TTL Pasangan" onChange={handleInputChange} className="p-2 border rounded w-full" />
                      <input type="text" name="pasangan_pekerjaan" placeholder="Pekerjaan Pasangan" onChange={handleInputChange} className="p-2 border rounded w-full" />
                    </>
                  )}
                  
                  {/* Form Anak/Tanggungan Lain HANYA muncul jika ujungnya bukan /0 atau status Kawin */}
                  {(!formData.status_pernikahan.endsWith('/0') || formData.status_pernikahan.startsWith('K/')) && (
                    <textarea name="detail_anak" placeholder="Data Anak / Tanggungan Lain (Nama - Hubungan - TTL). Pisahkan dengan enter bila > 1" onChange={handleInputChange} className="p-2 border rounded w-full md:col-span-3" rows="2"></textarea>
                  )}
                </div>
              )}
            </div>
          </div>

            {/* BAGIAN PENDIDIKAN DINAMIS */}
            <div className="bg-gray-50 p-4 rounded-md border">
              <div className="flex justify-between items-center mb-3">
                <h2 className="font-bold text-gray-800">3. Riwayat Pendidikan Formal</h2>
                <button type="button" onClick={addPendidikan} className="text-xs bg-blue-100 text-blue-700 px-3 py-1 rounded hover:bg-blue-200 font-bold">+ Tambah Pendidikan</button>
              </div>
              
              {pendidikanList.map((item, index) => (
                <div key={index} className="grid grid-cols-1 md:grid-cols-5 gap-2 mb-3 bg-white p-3 rounded border relative">
                  {pendidikanList.length > 1 && (
                    <button type="button" onClick={() => removePendidikan(index)} className="absolute top-2 right-2 text-red-500 font-bold text-xs">X Hapus</button>
                  )}
                  <div>
                    <label className="text-xs text-gray-500">Tingkat</label>
                    <select value={item.tingkat} onChange={(e) => handlePendidikanChange(index, 'tingkat', e.target.value)} className="p-2 border rounded w-full bg-white">
                      <option value="SMA/SMK">SMA/SMK</option><option value="D3">D3</option><option value="S1">S1</option>
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs text-gray-500">Nama Sekolah/Kampus</label>
                    <input type="text" value={item.institusi} onChange={(e) => handlePendidikanChange(index, 'institusi', e.target.value)} required className="p-2 border rounded w-full" />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Jurusan</label>
                    <input type="text" value={item.jurusan} onChange={(e) => handlePendidikanChange(index, 'jurusan', e.target.value)} className="p-2 border rounded w-full" />
                  </div>
                  <div className="flex gap-2">
                    <div className="w-1/2">
                      <label className="text-xs text-gray-500">Tahun</label>
                      <input type="number" value={item.tahun_lulus} onChange={(e) => handlePendidikanChange(index, 'tahun_lulus', e.target.value)} required className="p-2 border rounded w-full" />
                    </div>
                    <div className="w-1/2">
                      <label className="text-xs text-gray-500">Kota</label>
                      <input type="text" value={item.kota} onChange={(e) => handlePendidikanChange(index, 'kota', e.target.value)} required className="p-2 border rounded w-full" />
                    </div>
                  </div>
                </div>
              ))}

              {/* Kemampuan Bahasa (Sama seperti sebelumnya) */}
              <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t">
                <div>
                    <label className="text-gray-600 text-xs font-semibold">Bhs. Indonesia</label>
                    <select name="bahasa_indonesia" onChange={handleInputChange} className="p-2 border rounded w-full mt-1 bg-white">
                      <option value="Baik">Baik</option><option value="Cukup">Cukup</option><option value="Kurang">Kurang</option>
                    </select>
                </div>
                <div>
                    <label className="text-gray-600 text-xs font-semibold">Bhs. Inggris</label>
                    <select name="bahasa_inggris" onChange={handleInputChange} className="p-2 border rounded w-full mt-1 bg-white">
                      <option value="Baik">Baik</option><option value="Cukup">Cukup</option><option value="Kurang">Kurang</option>
                    </select>
                </div>
              </div>
            </div>

          {/* SECTION 4: FISIK & MEDIS */}
          <div className="bg-gray-50 p-4 rounded-md border">
            <h2 className="font-bold mb-3 text-gray-800">4. Kuesioner Fisik & Medis</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
              <div><label className="text-gray-500 text-xs">Tinggi (cm)</label><input type="number" name="tinggi_badan" onChange={handleInputChange} required className="p-2 border rounded w-full mt-1" /></div>
              <div><label className="text-gray-500 text-xs">Berat (kg)</label><input type="number" name="berat_badan" onChange={handleInputChange} required className="p-2 border rounded w-full mt-1" /></div>
              <div>
                <label className="text-gray-500 text-xs">Baju</label>
                <select name="ukuran_baju" onChange={handleInputChange} className="p-2 border rounded w-full mt-1 bg-white">
                  <option value="S">S</option><option value="M">M</option><option value="L">L</option><option value="XL">XL</option><option value="XXL">XXL</option>
                </select>
              </div>
              <div><label className="text-gray-500 text-xs">Celana (28-44)</label><input type="number" name="ukuran_celana" onChange={handleInputChange} required className="p-2 border rounded w-full mt-1" /></div>
              <div><label className="text-gray-500 text-xs">Sepatu</label><input type="number" name="ukuran_sepatu" onChange={handleInputChange} required className="p-2 border rounded w-full mt-1" /></div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white p-3 rounded border">
               <div className="flex justify-between items-center border-b pb-2">
                 <span className="text-gray-700">Punya Tato?</span>
                 <select name="bertato" onChange={handleInputChange} className="p-1 border rounded bg-white w-24"><option value="Tidak">Tidak</option><option value="Ya">Ya</option></select>
               </div>
               <div className="flex justify-between items-center border-b pb-2">
                 <span className="text-gray-700">Pakai Kacamata?</span>
                 <select name="berkacamata" onChange={handleInputChange} className="p-1 border rounded bg-white w-24"><option value="Tidak">Tidak</option><option value="Ya">Ya</option></select>
               </div>
               <div className="flex justify-between items-center border-b pb-2">
                 <span className="text-gray-700">Pernah Patah Tulang?</span>
                 <select name="patah_tulang" onChange={handleInputChange} className="p-1 border rounded bg-white w-24"><option value="Tidak">Tidak</option><option value="Ya">Ya</option></select>
               </div>
               
               <div className="flex flex-col border-b pb-2">
                 <div className="flex justify-between items-center">
                   <span className="text-gray-700">Pernah Dioperasi?</span>
                   <select name="riwayat_operasi" onChange={handleInputChange} className="p-1 border rounded bg-white w-24"><option value="Tidak">Tidak</option><option value="Ya">Ya</option></select>
                 </div>
                 {formData.riwayat_operasi === 'Ya' && <input type="text" name="detail_operasi" placeholder="Operasi apa, kapan, dimana?" onChange={handleInputChange} className="mt-2 p-1 border rounded w-full text-xs" />}
               </div>

               <div className="flex flex-col border-b pb-2 md:col-span-2">
                 <div className="flex justify-between items-center">
                   <span className="text-gray-700">Sakit serius 1 thn terakhir?</span>
                   <select name="sakit_serius" onChange={handleInputChange} className="p-1 border rounded bg-white w-24"><option value="Tidak">Tidak</option><option value="Ya">Ya</option></select>
                 </div>
                 {formData.sakit_serius === 'Ya' && <input type="text" name="detail_sakit" placeholder="Sakit apa?" onChange={handleInputChange} className="mt-2 p-1 border rounded w-full text-xs" />}
               </div>
            </div>
          </div>

          {/* BAGIAN SERTIFIKASI & PELATIHAN DINAMIS */}
          <div className="bg-gray-50 p-4 rounded-md border">
            <div className="flex justify-between items-center mb-3">
               <h2 className="font-bold text-gray-800">4. Kursus / Pelatihan / Sertifikasi</h2>
               <button type="button" onClick={addPelatihan} className="text-xs bg-green-100 text-green-700 px-3 py-1 rounded hover:bg-green-200 font-bold">+ Tambah Sertifikasi</button>
            </div>

            {pelatihanList.map((item, index) => (
              <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-2 mb-3 bg-white p-3 rounded border relative">
                {pelatihanList.length > 1 && (
                  <button type="button" onClick={() => removePelatihan(index)} className="absolute top-2 right-2 text-red-500 font-bold text-xs">X Hapus</button>
                )}
                <div>
                  <label className="text-xs text-gray-500">Jenis Sertifikasi/Kursus</label>
                  <input type="text" placeholder="Contoh: Gada Pratama" value={item.jenis_sertifikasi} onChange={(e) => handlePelatihanChange(index, 'jenis_sertifikasi', e.target.value)} className="p-2 border rounded w-full" />
                </div>
                <div>
                  <label className="text-xs text-gray-500">Penyelenggara / Kota</label>
                  <input type="text" value={item.institusi} onChange={(e) => handlePelatihanChange(index, 'institusi', e.target.value)} className="p-2 border rounded w-full" />
                </div>
                <div>
                  <label className="text-xs text-gray-500">Tahun</label>
                  <input type="number" value={item.tahun} onChange={(e) => handlePelatihanChange(index, 'tahun', e.target.value)} className="p-2 border rounded w-full" />
                </div>
                <div>
                  <label className="text-xs text-gray-500">Tingkatan</label>
                  <input type="text" placeholder="Dasar/Lanjut/Madya" value={item.tingkat} onChange={(e) => handlePelatihanChange(index, 'tingkat', e.target.value)} className="p-2 border rounded w-full" />
                </div>
              </div>
            ))}
          </div>

          {/* SECTION 6: KONTAK DARURAT */}
          <div className="bg-red-50 p-4 rounded-md border border-red-100">
            <h2 className="font-bold mb-3 text-red-800">6. Kontak Darurat</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <input type="text" name="kontak_darurat_nama" placeholder="Nama Kontak Darurat" onChange={handleInputChange} required className="p-2 border rounded w-full bg-white" />
              <input type="text" name="kontak_darurat_hub" placeholder="Hubungan (Misal: Ayah/Istri)" onChange={handleInputChange} required className="p-2 border rounded w-full bg-white" />
              <input type="number" name="kontak_darurat_telp" placeholder="No Telp Darurat" onChange={handleInputChange} required className="p-2 border rounded w-full bg-white" />
            </div>
          </div>

          {/* SECTION 7: TAMBAHAN */}
          <div className="bg-gray-50 p-4 rounded-md border">
            <h2 className="font-bold mb-3 text-gray-800">7. Pertanyaan Tambahan</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                 <label className="text-gray-600 font-semibold block mb-1">Darimana mengetahui loker ini?</label>
                 <select name="info_lowongan" onChange={handleInputChange} className="p-2 border rounded w-full bg-white">
                    <option value="Iklan">Iklan / Media Sosial</option><option value="Teman">Teman</option><option value="Keluarga">Keluarga</option><option value="Teman Kerja">Teman Kerja</option>
                 </select>
               </div>
               <div>
                 <label className="text-gray-600 font-semibold block mb-1">Ada keluarga/teman di Perusahaan?</label>
                 <div className="flex gap-2 mt-1">
                   <select name="kenalan_syntegra" onChange={handleInputChange} className="p-2 border rounded w-1/3 bg-white">
                      <option value="Tidak">Tidak</option><option value="Ya">Ya</option>
                   </select>
                   {formData.kenalan_syntegra === 'Ya' && (
                     <input type="text" name="detail_kenalan" placeholder="Sebutkan Nama & Posisi" onChange={handleInputChange} className="p-2 border rounded w-2/3" />
                   )}
                 </div>
               </div>
            </div>
          </div>

          {/* SECTION 8: UPLOAD DOKUMEN */}
          <div className="bg-gray-50 p-4 rounded-md border">
            <h2 className="font-bold mb-3 text-gray-800">8. Unggah Dokumen Kelengkapan</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Berkas Wajib Utama */}
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Pas Foto Berwarna <span className="text-red-500">*</span></label><input type="file" name="file_pas_foto" onChange={handleFileChange} required className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">KTP Asli <span className="text-red-500">*</span></label><input type="file" name="file_ktp" onChange={handleFileChange} required className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Kartu Keluarga <span className="text-red-500">*</span></label><input type="file" name="file_kk" onChange={handleFileChange} required className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Ijazah Terakhir <span className="text-red-500">*</span></label><input type="file" name="file_ijazah" onChange={handleFileChange} required className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Buku Rekening <span className="text-red-500">*</span></label><input type="file" name="file_rek" onChange={handleFileChange} required className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">SKCK Aktif <span className="text-red-500">*</span></label><input type="file" name="file_skck" onChange={handleFileChange} required className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Surat Sehat <span className="text-red-500">*</span></label><input type="file" name="file_surat_sehat" onChange={handleFileChange} required className="w-full text-xs" /></div>
              
              {/* Berkas Tambahan Sesuai Dokumen Fisik */}
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Sertifikat Vaksin Covid <span className="text-red-500">*</span></label><input type="file" name="file_vaksin" onChange={handleFileChange} required className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Surat Referensi Kerja</label><input type="file" name="file_referensi_kerja" onChange={handleFileChange} className="w-full text-xs" /></div>

              {/* Berkas Opsional */}
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Surat Lamaran / CV</label><input type="file" name="file_cv" onChange={handleFileChange} className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">Sertifikat Gada/Keahlian</label><input type="file" name="file_sertifikat" onChange={handleFileChange} className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">NPWP</label><input type="file" name="file_npwp" onChange={handleFileChange} className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">BPJS Ketenagakerjaan</label><input type="file" name="file_bpjs_tk" onChange={handleFileChange} className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">BPJS Kesehatan</label><input type="file" name="file_bpjs_kes" onChange={handleFileChange} className="w-full text-xs" /></div>
              <div className="border p-2 bg-white rounded"><label className="block text-xs font-bold mb-1">SIM (A/C)</label><input type="file" name="file_sim" onChange={handleFileChange} className="w-full text-xs" /></div>
            </div>
            <p className="text-xs text-red-500 mt-3">* Wajib diunggah</p>
          </div>

          <div className="pt-4">
             <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-6">
                <p className="text-xs text-gray-700 font-semibold italic">
                  "Dengan mengirimkan form ini, saya menyatakan sanggup untuk ditempatkan dimana saja sesuai permintaan Perusahaan. Pernyataan ini saya buat dengan sebenar-benarnya dan bersedia menerima konsekuensi apapun apabila dikemudian hari terbukti ada pernyataan saya yang tidak sesuai dengan kenyataan."
                </p>
             </div>
             <button type="submit" disabled={isSubmitting} className={`w-full font-bold py-3 text-lg rounded shadow-lg transition-colors ${isSubmitting ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700 text-white'}`}>
               {isSubmitting ? 'Memproses Lamaran & Berkas...' : 'Setuju & Submit Pendaftaran'}
             </button>
          </div>

        </form>
      </div>
    </div>
  );
};

export default FormRekrutmen;