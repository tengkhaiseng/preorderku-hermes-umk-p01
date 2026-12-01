/* order.js — halaman pesanan pelanggan (vanilla JS, tiada build) */
(function () {
  "use strict";

  var KONFIG = window.PREORDERKU_CONFIG || {};
  var menu = [];
  var tetapan = {};
  var troli = [];
  var slotDipilih = "";

  var el = {
    muat: document.getElementById("stateMuat"),
    ralat: document.getElementById("stateRalat"),
    borang: document.getElementById("borangPesanan"),
    senaraiMenu: document.getElementById("senaraiMenu"),
    troli: document.getElementById("troli"),
    troliKosong: document.getElementById("troliKosong"),
    troliRingkas: document.getElementById("troliRingkas"),
    troliJumlah: document.getElementById("troliJumlah"),
    troliBilangan: document.getElementById("troliBilangan"),
    tarikh: document.getElementById("tarikh"),
    infoTarikh: document.getElementById("infoTarikh"),
    slotWrap: document.getElementById("slotWrap"),
    nama: document.getElementById("nama"),
    telefon: document.getElementById("telefon"),
    catatan: document.getElementById("catatan"),
    kiraCatatan: document.getElementById("kiraCatatan"),
    pdpa: document.getElementById("pdpa"),
    website: document.getElementById("website"),
    ralatBorang: document.getElementById("ralatBorang"),
    btnHantar: document.getElementById("btnHantar"),
    paparJumlah: document.getElementById("paparJumlah"),
    paparDeposit: document.getElementById("paparDeposit"),
    paparBaki: document.getElementById("paparBaki"),
    infoBank: document.getElementById("infoBank"),
    pengesahan: document.getElementById("pengesahan")
  };

  function wang(nilai) {
    var n = Number(nilai) || 0;
    try {
      return new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR" }).format(n);
    } catch (e) {
      return "RM " + n.toFixed(2);
    }
  }

  function pusing2(nilai) {
    return Math.round((Number(nilai) || 0) * 100) / 100;
  }

  function tarikhISO(d) {
    var tahun = d.getFullYear();
    var bulan = String(d.getMonth() + 1).padStart(2, "0");
    var hari = String(d.getDate()).padStart(2, "0");
    return tahun + "-" + bulan + "-" + hari;
  }

  function tunjukRalat(mesej) {
    el.ralat.textContent = mesej;
    el.ralat.hidden = false;
  }

  function tunjukRalatBorang(mesej) {
    el.ralatBorang.textContent = mesej;
    el.ralatBorang.hidden = false;
    el.ralatBorang.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  function sembunyiRalatBorang() {
    el.ralatBorang.hidden = true;
    el.ralatBorang.textContent = "";
  }

  /* ── Muat menu ─────────────────────────────────────────── */
  function muatMenu() {
    if (!KONFIG.API_MENU) {
      el.muat.hidden = true;
      tunjukRalat("config.js belum diisi. Salin config.example.js sebagai config.js dan isi URL API.");
      return;
    }

    fetch(KONFIG.API_MENU, { method: "GET" })
      .then(function (res) {
        if (!res.ok) { throw new Error("Menu tidak dapat dimuatkan (HTTP " + res.status + ")."); }
        return res.json();
      })
      .then(function (data) {
        if (!data || data.success !== true) {
          throw new Error("Menu tidak dapat dimuatkan. Sila cuba sebentar lagi.");
        }
        menu = Array.isArray(data.items) ? data.items : [];
        tetapan = data.settings || {};
        el.muat.hidden = true;
        el.borang.hidden = false;
        lukisMenu();
        sediaTarikh();
        lukisSlot();
        paparBank();
        kiraJumlah();
      })
      .catch(function (err) {
        el.muat.hidden = true;
        tunjukRalat(err && err.message ? err.message : "Ralat rangkaian. Sila semak sambungan anda.");
      });
  }

  /* ── Kad menu ──────────────────────────────────────────── */
  function lukisMenu() {
    el.senaraiMenu.textContent = "";

    if (menu.length === 0) {
      var kosong = document.createElement("p");
      kosong.className = "state state-muat";
      kosong.textContent = "Tiada menu aktif buat masa ini.";
      el.senaraiMenu.appendChild(kosong);
      return;
    }

    menu.forEach(function (item) {
      var kad = document.createElement("article");
      kad.className = "kad";

      var nama = document.createElement("div");
      nama.className = "kad-nama";
      nama.textContent = item.nama;
      kad.appendChild(nama);

      var meta = document.createElement("div");
      meta.className = "kad-meta";
      meta.textContent = (item.kategori || "") + " · " + (item.unit || "");
      kad.appendChild(meta);

      var harga = document.createElement("div");
      harga.className = "kad-harga";
      harga.textContent = wang(item.harga);
      kad.appendChild(harga);

      var baris = document.createElement("div");
      baris.className = "kad-baris";

      var pilihanPerisa = Array.isArray(item.pilihan_perisa) ? item.pilihan_perisa : [];

      if (pilihanPerisa.length > 0) {
        var pilih = document.createElement("select");
        pilih.setAttribute("aria-label", "Pilihan perisa untuk " + item.nama);
        pilihanPerisa.forEach(function (perisa) {
          var opsi = document.createElement("option");
          opsi.value = perisa;
          opsi.textContent = perisa;
          pilih.appendChild(opsi);
        });
        baris.appendChild(pilih);
      }

      var kawalan = document.createElement("div");
      kawalan.className = "modaliti";

      var tolak = document.createElement("button");
      tolak.type = "button";
      tolak.textContent = "−";
      tolak.setAttribute("aria-label", "Kurangkan " + item.nama);

      var kira = document.createElement("output");
      kira.textContent = "0";
      kira.setAttribute("aria-live", "polite");

      var tambah = document.createElement("button");
      tambah.type = "button";
      tambah.textContent = "+";
      tambah.setAttribute("aria-label", "Tambah " + item.nama);

      var btnTambah = document.createElement("button");
      btnTambah.type = "button";
      btnTambah.className = "btn-tambah";
      btnTambah.textContent = "Tambah item";

      var maklum = document.createElement("span");
      maklum.className = "kad-meta";
      maklum.setAttribute("role", "status");
      maklum.setAttribute("aria-live", "polite");

      // Butang "Tambah item" hanya aktif apabila kuantiti >= 1.
      function kemasKiniButangTambah() {
        var n = parseInt(kira.textContent, 10) || 0;
        var mati = n < 1;
        btnTambah.disabled = mati;
        btnTambah.setAttribute("aria-disabled", mati ? "true" : "false");
        btnTambah.style.opacity = mati ? "0.55" : "";
        btnTambah.style.cursor = mati ? "not-allowed" : "";
        btnTambah.style.background = mati ? "#ece0d1" : "";
        btnTambah.style.color = mati ? "#a08e7c" : "";
      }

      tolak.addEventListener("click", function () {
        var n = parseInt(kira.textContent, 10) || 0;
        if (n > 0) { kira.textContent = String(n - 1); }
        kemasKiniButangTambah();
      });

      tambah.addEventListener("click", function () {
        var n = parseInt(kira.textContent, 10) || 0;
        if (n < 50) { kira.textContent = String(n + 1); }
        kemasKiniButangTambah();
      });

      btnTambah.addEventListener("click", function () {
        var kuantiti = parseInt(kira.textContent, 10) || 0;
        if (kuantiti < 1) { return; }

        var perisa = pilihanPerisa.length > 0 ? (baris.querySelector("select").value || "") : "";
        tambahTroli(item, perisa, kuantiti);

        kira.textContent = "0";
        kemasKiniButangTambah();
        maklum.textContent = "Ditambah ke troli ✓";

        if (maklum._timer) { window.clearTimeout(maklum._timer); }
        maklum._timer = window.setTimeout(function () { maklum.textContent = ""; }, 1800);
      });

      kawalan.appendChild(tolak);
      kawalan.appendChild(kira);
      kawalan.appendChild(tambah);
      baris.appendChild(kawalan);
      baris.appendChild(btnTambah);

      kemasKiniButangTambah();

      kad.appendChild(baris);
      kad.appendChild(maklum);
      el.senaraiMenu.appendChild(kad);
    });
  }

  /* ── Troli ─────────────────────────────────────────────── */
  function tambahTroli(item, perisa, kuantiti) {
    sembunyiRalatBorang();

    if (!kuantiti || kuantiti < 1) { return; }

    var sedia = null;
    for (var i = 0; i < troli.length; i += 1) {
      if (troli[i].menu_id === item.id && troli[i].perisa === perisa) {
        sedia = troli[i];
        break;
      }
    }

    if (sedia) {
      sedia.kuantiti = Math.min(50, sedia.kuantiti + kuantiti);
    } else {
      troli.push({
        menu_id: item.id,
        nama: item.nama,
        perisa: perisa,
        kuantiti: kuantiti,
        harga: Number(item.harga) || 0
      });
    }

    lukisTroli();
    kiraJumlah();
  }

  function buangTroli(indeks) {
    troli.splice(indeks, 1);
    lukisTroli();
    kiraJumlah();
  }

  function lukisTroli() {
    el.troli.textContent = "";

    if (troli.length === 0) {
      el.troliKosong.hidden = false;
      return;
    }

    el.troliKosong.hidden = true;

    troli.forEach(function (baris, indeks) {
      var kad = document.createElement("div");
      kad.className = "kad";

      var judul = document.createElement("div");
      judul.className = "kad-nama";
      judul.textContent = baris.perisa ? baris.nama + " (" + baris.perisa + ")" : baris.nama;
      kad.appendChild(judul);

      var meta = document.createElement("div");
      meta.className = "kad-meta";
      meta.textContent = baris.kuantiti + " × " + wang(baris.harga) + " = " + wang(baris.harga * baris.kuantiti);
      kad.appendChild(meta);

      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-kecil";
      btn.textContent = "Buang";
      btn.addEventListener("click", function () { buangTroli(indeks); });
      kad.appendChild(btn);

      el.troli.appendChild(kad);
    });
  }

  /* ── Tarikh ────────────────────────────────────────────── */
  function sediaTarikh() {
    var minHari = Number(tetapan.min_hari_tempahan);
    if (!isFinite(minHari)) { minHari = 0; }

    var sekarang = new Date();
    var had = new Date(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate() + minHari);
    var hadISO = tarikhISO(had);

    el.tarikh.min = hadISO;
    if (!el.tarikh.value) { el.tarikh.value = hadISO; }

    el.infoTarikh.textContent = "Paling awal: " + hadISO + " (" + minHari + " hari dari hari ini).";
  }

  /* ── Slot ──────────────────────────────────────────────── */
  function lukisSlot() {
    el.slotWrap.textContent = "";
    slotDipilih = "";

    var senarai = String(tetapan.slot_pickup || "")
      .split(",")
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0; });

    if (senarai.length === 0) {
      var tiada = document.createElement("p");
      tiada.className = "hint";
      tiada.textContent = "Tiada slot pickup ditetapkan oleh peniaga.";
      el.slotWrap.appendChild(tiada);
      return;
    }

    senarai.forEach(function (slot, indeks) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "slot";
      btn.textContent = slot;
      btn.setAttribute("aria-pressed", indeks === 0 ? "true" : "false");
      btn.addEventListener("click", function () {
        slotDipilih = slot;
        var semua = el.slotWrap.querySelectorAll(".slot");
        for (var i = 0; i < semua.length; i += 1) {
          semua[i].setAttribute("aria-pressed", semua[i] === btn ? "true" : "false");
        }
      });
      el.slotWrap.appendChild(btn);
      if (indeks === 0) { slotDipilih = slot; }
    });
  }

  /* ── Bank ──────────────────────────────────────────────── */
  function paparBank() {
    var bank = String(tetapan.bank_maklumat || "").trim();
    if (bank) {
      el.infoBank.textContent = "Bayaran ke: " + bank;
      el.infoBank.hidden = false;
    } else {
      el.infoBank.hidden = true;
    }
  }

  /* ── Kiraan ────────────────────────────────────────────── */
  function jumlahTroli() {
    var jumlah = 0;
    troli.forEach(function (baris) {
      jumlah += (Number(baris.harga) || 0) * (Number(baris.kuantiti) || 0);
    });
    return pusing2(jumlah);
  }

  function jenisDipilih() {
    var radio = document.querySelector('input[name="jenis"]:checked');
    return radio ? radio.value : "deposit";
  }

  function kiraJumlah() {
    var jumlah = jumlahTroli();
    var peratus = Number(tetapan.deposit_peratus);
    if (!isFinite(peratus) || peratus <= 0 || peratus > 100) { peratus = 50; }

    var deposit = jenisDipilih() === "deposit" ? pusing2(jumlah * peratus / 100) : jumlah;
    var baki = pusing2(jumlah - deposit);

    el.paparJumlah.textContent = wang(jumlah);
    el.paparDeposit.textContent = wang(deposit);
    el.paparBaki.textContent = wang(baki);

    // Ringkasan troli: jumlah dan bilangan baris, supaya jelas troli tidak kosong.
    if (el.troliJumlah) { el.troliJumlah.textContent = wang(jumlah); }

    if (el.troliBilangan) {
      var bilangan = 0;
      for (var i = 0; i < troli.length; i += 1) {
        bilangan += Number(troli[i].kuantiti) || 0;
      }
      el.troliBilangan.textContent = troli.length === 0
        ? ""
        : troli.length + " baris item · " + bilangan + " unit";
    }

    if (el.troliRingkas) { el.troliRingkas.hidden = troli.length === 0; }
  }

  /* ── Hantar ────────────────────────────────────────────── */
  function hantarPesanan() {
    sembunyiRalatBorang();

    if (troli.length === 0) { tunjukRalatBorang("Sila tambah sekurang-kurangnya satu item."); return; }
    if (!el.tarikh.value) { tunjukRalatBorang("Sila pilih tarikh pickup."); return; }
    if (!slotDipilih) { tunjukRalatBorang("Sila pilih slot pickup."); return; }
    if (!el.nama.value.trim()) { tunjukRalatBorang("Sila isi nama anda."); return; }
    if (!el.telefon.value.trim()) { tunjukRalatBorang("Sila isi nombor telefon anda."); return; }
    if (!el.pdpa.checked) { tunjukRalatBorang("Sila tandakan persetujuan penggunaan maklumat."); return; }

    var barang = troli.map(function (baris) {
      return { menu_id: baris.menu_id, perisa: baris.perisa, kuantiti: baris.kuantiti };
    });

    var data = new URLSearchParams();
    data.append("nama", el.nama.value.trim());
    data.append("telefon", el.telefon.value.trim());
    data.append("tarikh_pickup", el.tarikh.value);
    data.append("slot_pickup", slotDipilih);
    data.append("jenis_bayaran", jenisDipilih());
    data.append("items_json", JSON.stringify(barang));
    data.append("catatan", el.catatan.value.trim());
    data.append("setuju_pdpa", "true");
    data.append("website", el.website.value);

    el.btnHantar.disabled = true;
    el.btnHantar.textContent = "Menghantar…";

    fetch(KONFIG.API_ORDER, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: data.toString()
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          return { ok: res.ok, status: res.status, json: json };
        });
      })
      .then(function (hasil) {
        if (!hasil.ok || !hasil.json || hasil.json.success !== true) {
          var mesej = (hasil.json && hasil.json.error) ? hasil.json.error : "Pesanan gagal dihantar. Sila cuba lagi.";
          throw new Error(mesej);
        }
        paparPengesahan(hasil.json);
      })
      .catch(function (err) {
        tunjukRalatBorang(err && err.message ? err.message : "Ralat rangkaian. Sila cuba lagi.");
      })
      .then(function () {
        el.btnHantar.disabled = false;
        el.btnHantar.textContent = "Hantar pesanan";
      });
  }

  /* ── Pengesahan ────────────────────────────────────────── */
  function paparPengesahan(json) {
    var noOrder = String(json.no_order || "");
    var wa = String(tetapan.no_whatsapp_peniaga || "").replace(/[^0-9]/g, "");

    document.getElementById("paparNoOrder").textContent = noOrder;
    document.getElementById("sahRingkasan").textContent = json.ringkasan || "";
    document.getElementById("sahPickup").textContent = (json.tarikh_pickup || "") + " · " + (json.slot_pickup || "");
    document.getElementById("sahJumlah").textContent = wang(json.jumlah);
    document.getElementById("sahBaki").textContent = wang(json.baki);

    var btnWa = document.getElementById("btnWa");
    if (wa) {
      var teks = "Saya dah order " + noOrder + ". Ini resit bayaran saya.";
      btnWa.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent(teks);
      btnWa.hidden = false;
    } else {
      btnWa.hidden = true;
    }

    el.borang.hidden = true;
    el.pengesahan.hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ── Ikatan peristiwa ──────────────────────────────────── */
  el.btnHantar.addEventListener("click", hantarPesanan);

  el.catatan.addEventListener("input", function () {
    el.kiraCatatan.textContent = String(el.catatan.value.length);
  });

  var radioJenis = document.querySelectorAll('input[name="jenis"]');
  for (var i = 0; i < radioJenis.length; i += 1) {
    radioJenis[i].addEventListener("change", kiraJumlah);
  }

  muatMenu();
})();
