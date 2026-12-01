/* dashboard.js — papan pemuka peniaga (vanilla JS, tiada build) */
(function () {
  "use strict";

  var KONFIG = window.PREORDERKU_CONFIG || {};
  var STOR_PIN = "preorderku_admin_pin";
  var julatSemasa = "hari-ini";
  var sedangMuat = false;

  var el = {
    pin: document.getElementById("pin"),
    btnSimpanPin: document.getElementById("btnSimpanPin"),
    muat: document.getElementById("stateMuat"),
    ralat: document.getElementById("stateRalat"),
    berjaya: document.getElementById("stateBerjaya"),
    ringkasan: document.getElementById("ringkasanItem"),
    senarai: document.getElementById("senaraiOrder"),
    chips: document.querySelectorAll(".penapis .chip[data-julat]"),
    btnMuatSemula: document.getElementById("btnMuatSemula")
  };

  /* ── Utiliti ───────────────────────────────────────────── */
  function wang(nilai) {
    var n = Number(nilai) || 0;
    try {
      return new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR" }).format(n);
    } catch (e) {
      return "RM " + n.toFixed(2);
    }
  }

  function tarikhISO(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function hariIni() {
    var s = new Date();
    return new Date(s.getFullYear(), s.getMonth(), s.getDate());
  }

  function tambahHari(d, n) {
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  }

  function pinSesi() {
    try { return sessionStorage.getItem(STOR_PIN) || ""; } catch (e) { return ""; }
  }

  function paparRalat(mesej) {
    el.ralat.textContent = mesej;
    el.ralat.hidden = false;
  }

  function paparBerjaya(mesej) {
    el.berjaya.textContent = mesej;
    el.berjaya.hidden = false;
    window.setTimeout(function () { el.berjaya.hidden = true; }, 4000);
  }

  function sembunyiMesej() {
    el.ralat.hidden = true;
    el.berjaya.hidden = true;
    el.ralat.textContent = "";
    el.berjaya.textContent = "";
  }

  /* ── Julat tarikh ──────────────────────────────────────── */
  function julatUntuk(nama) {
    var hari = hariIni();
    if (nama === "hari-ini") { return { dari: tarikhISO(hari), hingga: tarikhISO(hari) }; }
    if (nama === "esok") { return { dari: tarikhISO(tambahHari(hari, 1)), hingga: tarikhISO(tambahHari(hari, 1)) }; }
    if (nama === "tujuh-hari") { return { dari: tarikhISO(hari), hingga: tarikhISO(tambahHari(hari, 7)) }; }
    return { dari: tarikhISO(hari), hingga: tarikhISO(tambahHari(hari, 62)) };
  }

  /* ── Panggilan API ─────────────────────────────────────── */
  function panggilAdmin(param) {
    var headers = { "Content-Type": "application/x-www-form-urlencoded" };
    var pin = pinSesi();
    if (pin) { headers["X-Admin-Pin"] = pin; }

    return fetch(KONFIG.API_ADMIN, {
      method: "POST",
      headers: headers,
      body: param.toString()
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (json) {
        return { ok: res.ok, status: res.status, json: json };
      });
    });
  }

  function muatSenarai() {
    if (sedangMuat) { return; }
    sembunyiMesej();

    if (!KONFIG.API_ADMIN) {
      paparRalat("config.js belum diisi. Salin config.example.js sebagai config.js dan isi URL API.");
      return;
    }

    sedangMuat = true;
    el.muat.hidden = false;

    var julat = julatUntuk(julatSemasa);
    var param = new URLSearchParams();
    param.append("aksi", "senarai");
    param.append("tarikh_dari", julat.dari);
    param.append("tarikh_hingga", julat.hingga);
    param.append("termasuk_batal", "true");

    panggilAdmin(param)
      .then(function (hasil) {
        if (!hasil.ok || !hasil.json || hasil.json.success !== true) {
          var mesej = (hasil.json && hasil.json.error) ? hasil.json.error : "Senarai pesanan tidak dapat dimuatkan.";
          throw new Error(mesej);
        }

        var orders = Array.isArray(hasil.json.orders) ? hasil.json.orders : [];
        if (julatSemasa === "belum-diambil") {
          orders = orders.filter(function (o) { return String(o.status || "") !== "diambil"; });
        }

        lukisRingkasan(orders);
        lukisOrders(orders);
      })
      .catch(function (err) {
        paparRalat(err && err.message ? err.message : "Ralat rangkaian. Sila cuba lagi.");
        el.ringkasan.textContent = "";
        el.senarai.textContent = "";
      })
      .then(function () {
        el.muat.hidden = true;
        sedangMuat = false;
      });
  }

  /* ── Ringkasan item ────────────────────────────────────── */
  function kumpulItem(orders) {
    var kiraan = {};

    orders.forEach(function (o) {
      var teks = String(o.ringkasan_item || "");
      if (!teks) { return; }

      teks.split(",").forEach(function (bahagian) {
        var potong = bahagian.trim();
        if (!potong) { return; }

        var padanan = potong.match(/^(.+?)\s*[×x]\s*(\d+)$/i);
        if (padanan) {
          var nama = padanan[1].trim();
          var qty = parseInt(padanan[2], 10) || 0;
          kiraan[nama] = (kiraan[nama] || 0) + qty;
        } else {
          kiraan[potong] = (kiraan[potong] || 0) + 0;
        }
      });
    });

    return kiraan;
  }

  function lukisRingkasan(orders) {
    el.ringkasan.textContent = "";

    var kiraan = kumpulItem(orders);
    var kunci = Object.keys(kiraan).sort();

    var jumlahKeseluruhan = 0;
    var jumlahBaki = 0;
    orders.forEach(function (o) {
      jumlahKeseluruhan += Number(o.jumlah) || 0;
      jumlahBaki += Number(o.baki) || 0;
    });

    var selOrder = document.createElement("div");
    selOrder.className = "sel";
    var bOrder = document.createElement("b");
    bOrder.textContent = String(orders.length);
    var sOrder = document.createElement("span");
    sOrder.textContent = "Pesanan";
    selOrder.appendChild(bOrder);
    selOrder.appendChild(sOrder);
    el.ringkasan.appendChild(selOrder);

    var selJumlah = document.createElement("div");
    selJumlah.className = "sel";
    var bJumlah = document.createElement("b");
    bJumlah.textContent = wang(jumlahKeseluruhan);
    var sJumlah = document.createElement("span");
    sJumlah.textContent = "Jumlah nilai";
    selJumlah.appendChild(bJumlah);
    selJumlah.appendChild(sJumlah);
    el.ringkasan.appendChild(selJumlah);

    var selBaki = document.createElement("div");
    selBaki.className = "sel";
    var bBaki = document.createElement("b");
    bBaki.textContent = wang(jumlahBaki);
    var sBaki = document.createElement("span");
    sBaki.textContent = "Baki belum diterima";
    selBaki.appendChild(bBaki);
    selBaki.appendChild(sBaki);
    el.ringkasan.appendChild(selBaki);

    if (kunci.length === 0) { return; }

    kunci.forEach(function (nama) {
      var sel = document.createElement("div");
      sel.className = "sel";
      var b = document.createElement("b");
      b.textContent = String(kiraan[nama]);
      var s = document.createElement("span");
      s.textContent = nama;
      sel.appendChild(b);
      sel.appendChild(s);
      el.ringkasan.appendChild(sel);
    });
  }

  /* ── Kad pesanan ───────────────────────────────────────── */
  function badgeStatusBayaran(order) {
    var span = document.createElement("span");
    var status = String(order.status_bayaran || "");

    if (status === "disahkan") {
      span.className = "badge badge-ok";
      span.textContent = "✅ Bayaran disahkan";
    } else if (status === "ditolak") {
      span.className = "badge badge-batal";
      span.textContent = "❌ Bayaran ditolak";
    } else {
      span.className = "badge badge-tunggu";
      span.textContent = "⚠️ Menunggu resit";
    }

    return span;
  }

  function badgeStatus(order) {
    var span = document.createElement("span");
    var status = String(order.status || "baru");
    span.className = status === "batal" ? "badge badge-batal" : "badge badge-neutral";
    span.textContent = "Status: " + status;
    return span;
  }

  function butangTindakan(label, kelas, onClick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn " + kelas;
    btn.textContent = label;
    btn.addEventListener("click", onClick);
    return btn;
  }

  function kemasStatus(noOrder, medan, btn) {
    if (KONFIG.MOD_DEMO) {
      paparRalat("Mod demo: tindakan dimatikan pada pratonton ini.");
      return;
    }

    var asal = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Menyimpan…";

    var param = new URLSearchParams();
    param.append("aksi", "kemas_status");
    param.append("no_order", noOrder);
    if (medan.status) { param.append("status", medan.status); }
    if (medan.status_bayaran) { param.append("status_bayaran", medan.status_bayaran); }

    panggilAdmin(param)
      .then(function (hasil) {
        if (!hasil.ok || !hasil.json || hasil.json.success !== true) {
          var mesej = (hasil.json && hasil.json.error) ? hasil.json.error : "Kemas kini gagal.";
          throw new Error(mesej);
        }
        paparBerjaya("Pesanan " + noOrder + " dikemas kini.");
        muatSenarai();
      })
      .catch(function (err) {
        paparRalat(err && err.message ? err.message : "Ralat rangkaian. Sila cuba lagi.");
      })
      .then(function () {
        btn.disabled = false;
        btn.textContent = asal;
      });
  }

  function lukisOrders(orders) {
    el.senarai.textContent = "";

    if (orders.length === 0) {
      var kosong = document.createElement("p");
      kosong.className = "kosong";
      kosong.textContent = "Tiada pesanan untuk julat ini.";
      el.senarai.appendChild(kosong);
      return;
    }

    orders.forEach(function (order) {
      var kad = document.createElement("article");
      kad.className = "kad-order";

      var kepala = document.createElement("header");
      var no = document.createElement("div");
      no.className = "no";
      no.textContent = String(order.no_order || "(tiada no)");
      kepala.appendChild(no);

      var kanan = document.createElement("div");
      kanan.appendChild(badgeStatusBayaran(order));
      kepala.appendChild(kanan);
      kad.appendChild(kepala);

      var meta = document.createElement("div");
      meta.className = "meta";
      meta.textContent = (order.nama || "") + " · Pickup " + (order.tarikh_pickup || "") + " " + (order.slot_pickup || "");
      kad.appendChild(meta);

      var item = document.createElement("div");
      item.className = "item";
      item.textContent = String(order.ringkasan_item || "");
      kad.appendChild(item);

      var duit = document.createElement("div");
      duit.className = "duit";
      duit.textContent = "Jumlah " + wang(order.jumlah) + " · Deposit " + wang(order.deposit) + " · Baki " + wang(order.baki);
      kad.appendChild(duit);

      var statusBaris = document.createElement("div");
      statusBaris.className = "meta";
      statusBaris.appendChild(badgeStatus(order));
      kad.appendChild(statusBaris);

      if (order.catatan) {
        var nota = document.createElement("div");
        nota.className = "meta";
        nota.textContent = "Catatan: " + order.catatan;
        kad.appendChild(nota);
      }

      var tindakan = document.createElement("div");
      tindakan.className = "tindakan";

      tindakan.appendChild(butangTindakan("Sahkan bayaran", "btn-kecil", function (ev) {
        kemasStatus(order.no_order, { status_bayaran: "disahkan" }, ev.currentTarget);
      }));
      tindakan.appendChild(butangTindakan("Siap", "btn-kecil", function (ev) {
        kemasStatus(order.no_order, { status: "siap" }, ev.currentTarget);
      }));
      tindakan.appendChild(butangTindakan("Diambil", "btn-kecil", function (ev) {
        kemasStatus(order.no_order, { status: "diambil" }, ev.currentTarget);
      }));
      tindakan.appendChild(butangTindakan("Batal", "btn-merah", function (ev) {
        if (!window.confirm("Batalkan pesanan " + order.no_order + "? Tindakan ini tidak boleh dibatalkan.")) { return; }
        kemasStatus(order.no_order, { status: "batal" }, ev.currentTarget);
      }));

      kad.appendChild(tindakan);

      var tel = String(order.telefon || "").replace(/[^0-9]/g, "");
      if (tel) {
        var pautanWa = document.createElement("a");
        pautanWa.className = "btn btn-kecil btn-wa";
        pautanWa.style.marginTop = "8px";
        pautanWa.href = "https://wa.me/" + tel + "?text=" + encodeURIComponent("Hai " + (order.nama || "") + ", pesanan " + (order.no_order || "") + " anda.");
        pautanWa.target = "_blank";
        pautanWa.rel = "noopener";
        pautanWa.textContent = "WhatsApp pelanggan";
        kad.appendChild(pautanWa);
      }

      el.senarai.appendChild(kad);
    });
  }

  /* ── Peristiwa ─────────────────────────────────────────── */
  for (var i = 0; i < el.chips.length; i += 1) {
    el.chips[i].addEventListener("click", function (ev) {
      var btn = ev.currentTarget;
      julatSemasa = btn.getAttribute("data-julat");
      for (var j = 0; j < el.chips.length; j += 1) {
        el.chips[j].setAttribute("aria-pressed", el.chips[j] === btn ? "true" : "false");
      }
      muatSenarai();
    });
  }

  el.btnMuatSemula.addEventListener("click", muatSenarai);

  el.btnSimpanPin.addEventListener("click", function () {
    try { sessionStorage.setItem(STOR_PIN, el.pin.value.trim()); } catch (e) { /* storan tidak tersedia */ }
    paparBerjaya("PIN disimpan untuk sesi ini sahaja.");
  });

  el.pin.value = pinSesi();
  muatSenarai();
})();
