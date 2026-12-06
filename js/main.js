
/* =========================================
   KONFIGURASI UTAMA
========================================= */

const weddingDate = new Date("2027-01-09T08:00:00+07:00");

const music = document.querySelector("#wedding-music");
const musicToggle = document.querySelector("#music-toggle");
const musicStatus = document.querySelector("#music-status");
const toast = document.querySelector("#toast");

const guestCountOutput = document.querySelector("#guest-count");

const RSVP_ENDPOINT =
  "https://script.google.com/macros/s/AKfycbynHdJt_VTxDmNf0OGDsl-_C5H6NjVzCDAkSLGei7VCoPIZg5KxU52cN0HKQGHUYNOfQQ/exec";

const rsvpForm = document.querySelector("#rsvp-form");
const rsvpResponseFrame = document.querySelector("#rsvp-response-frame");

const rsvpSubmitButton = rsvpForm.querySelector(
  'button[type="submit"]'
);

const formFeedback = document.querySelector("#form-feedback");


/* =========================================
   STATE
========================================= */

let guestCount = 1;

let toastTimer;
let musicStatusTimer;

let resumeAfterVisibility = false;

let rsvpRequestId = null;
let rsvpTimeout = null;
let rsvpPending = null;
let rsvpWaitingForFrameLoad = false;


/* =========================================
   ANIMASI AOS
========================================= */

document.documentElement.classList.add("aos-ready");

const aosElements = [
  ...document.querySelectorAll("[data-aos]")
];

aosElements.forEach((element) => {
  const delay = Number.parseInt(
    element.dataset.aosDelay || "0",
    10
  );

  if (Number.isFinite(delay) && delay > 0) {
    element.style.transitionDelay = `${delay}ms`;
  }
});

if ("IntersectionObserver" in window) {

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {

      entries.forEach((entry) => {

        if (entry.isIntersecting) {
          entry.target.classList.add("aos-visible");
          observer.unobserve(entry.target);
        }

      });

    },
    { threshold: 0.12 }
  );

  aosElements.forEach((element) => {
    revealObserver.observe(element);
  });

} else {

  aosElements.forEach((element) => {
    element.classList.add("aos-visible");
  });

}


/* =========================================
   TOAST NOTIFICATION
========================================= */

function showToast(message) {

  toast.textContent = message;
  toast.classList.add("is-visible");

  window.clearTimeout(toastTimer);

  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 3000);

}


/* =========================================
   STATUS MUSIK
========================================= */

function showMusicStatus(message) {

  musicStatus.textContent = message;
  musicStatus.classList.add("is-visible");

  window.clearTimeout(musicStatusTimer);

  musicStatusTimer = window.setTimeout(() => {
    musicStatus.classList.remove("is-visible");
  }, 3500);

}


/* =========================================
   KONTROL MUSIK
========================================= */

function updateMusicButton() {

  const playing = !music.paused;

  musicToggle.setAttribute(
    "aria-pressed",
    String(playing)
  );

  musicToggle.setAttribute(
    "aria-label",
    playing ? "Jeda musik" : "Putar musik"
  );

  musicToggle.querySelector("span").textContent =
    playing ? "♫" : "♪";

}


function playMusic() {

  music.play()
    .then(() => {

      updateMusicButton();
      musicStatus.classList.remove("is-visible");

    })
    .catch((error) => {

      updateMusicButton();

      if (error.name === "NotAllowedError") {
        showMusicStatus("Ketuk ikon musik untuk memutar.");
        return;
      }

      console.error("Musik gagal diputar.", error);

      showMusicStatus(
        "Musik gagal diputar. Coba ketuk ikon musik."
      );

    });

}


/* =========================================
   COVER UNDANGAN
========================================= */

const invitation = document.querySelector("#undangan");
const cover = document.querySelector("#cover");
const hero = document.querySelector("#hero");

document.querySelector("#open-invitation")
  .addEventListener("click", () => {

    if (
      !invitation.classList.contains("is-locked") ||
      cover.classList.contains("is-opening")
    ) {
      return;
    }

    cover.classList.add("is-opening");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    window.setTimeout(() => {

      invitation.classList.remove("is-locked");
      cover.classList.remove("is-opening");

      invitation.classList.add("is-opened");

      hero.focus({ preventScroll: true });

      hero.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start"
      });

    }, reducedMotion ? 0 : 600);

    playMusic();

  });


/* =========================================
   TOMBOL MUSIK
========================================= */

musicToggle.addEventListener("click", () => {

  if (music.paused) {
    playMusic();
    return;
  }

  resumeAfterVisibility = false;

  music.pause();
  updateMusicButton();

});

music.addEventListener("play", updateMusicButton);
music.addEventListener("pause", updateMusicButton);


/* =========================================
   VISIBILITY MUSIK
========================================= */

document.addEventListener("visibilitychange", () => {

  if (document.hidden) {

    resumeAfterVisibility = !music.paused;
    music.pause();

    return;
  }

  if (resumeAfterVisibility) {

    resumeAfterVisibility = false;
    playMusic();

  }

});


window.addEventListener("pagehide", () => {

  resumeAfterVisibility = !music.paused;
  music.pause();

});


window.addEventListener("pageshow", () => {

  if (!document.hidden && resumeAfterVisibility) {

    resumeAfterVisibility = false;
    playMusic();

  }

});


/* =========================================
   NAMA TAMU DARI URL
========================================= */

const guestName = new URLSearchParams(
  window.location.search
).get("to");

if (guestName && guestName.trim()) {

  const displayName = guestName
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 70);

  document.querySelectorAll("[data-guest-name]")
    .forEach((element) => {
      element.textContent = displayName;
    });

}


/* =========================================
   COUNTDOWN PERNIKAHAN
========================================= */

function updateCountdown() {

  const secondsRemaining = Math.max(
    0,
    Math.floor(
      (weddingDate.getTime() - Date.now()) / 1000
    )
  );

  const values = {

    days: Math.floor(secondsRemaining / 86400),

    hours: Math.floor(
      (secondsRemaining % 86400) / 3600
    ),

    minutes: Math.floor(
      (secondsRemaining % 3600) / 60
    ),

    seconds: secondsRemaining % 60

  };

  Object.entries(values).forEach(([unit, value]) => {

    const output = document.querySelector(
      `[data-count="${unit}"]`
    );

    if (output) {
      output.textContent = String(value).padStart(2, "0");
    }

  });

}

updateCountdown();

window.setInterval(updateCountdown, 1000);


/* =========================================
   GOOGLE CALENDAR
========================================= */

const calendarStart = "20270109T010000Z";
const calendarEnd = "20270109T150000Z";

const calendarTitle = encodeURIComponent(
  "Pernikahan Izza & Hilfni"
);

const calendarDetails = encodeURIComponent(
  "Akad dan resepsi pernikahan Izza & Hilfni."
);

const calendarLocation = encodeURIComponent(
  "Pondok Pesantren Darul Ulum Manik, Desa Ketapang, Kecamatan Mauk, Kabupaten Tangerang"
);

document.querySelector("#calendar-link").href =
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${calendarTitle}&dates=${calendarStart}/${calendarEnd}&details=${calendarDetails}&location=${calendarLocation}`;


/* =========================================
   COPY BUTTON
========================================= */

document.querySelectorAll(".copy-button")
  .forEach((button) => {

    button.addEventListener("click", async () => {

      if (
        !navigator.clipboard ||
        !navigator.clipboard.writeText
      ) {

        showToast(
          `Tidak dapat menyalin ${button.dataset.copyLabel}. Silakan salin manual.`
        );

        return;
      }

      try {

        await navigator.clipboard.writeText(
          button.dataset.copy
        );

        showToast(
          `${button.dataset.copyLabel} berhasil disalin.`
        );

      } catch (error) {

        console.error("Gagal menyalin detail.", error);

        showToast(
          `Gagal menyalin ${button.dataset.copyLabel}.`
        );

      }

    });

  });


/* =========================================
   GUEST COUNTER
========================================= */

document.querySelector("#guest-minus")
  .addEventListener("click", () => {

    guestCount = Math.max(1, guestCount - 1);

    guestCountOutput.value = String(guestCount);
    guestCountOutput.textContent = String(guestCount);

  });


document.querySelector("#guest-plus")
  .addEventListener("click", () => {

    guestCount = Math.min(5, guestCount + 1);

    guestCountOutput.value = String(guestCount);
    guestCountOutput.textContent = String(guestCount);

  });


/* =========================================
   RSVP - RESET STATUS
========================================= */

function resetRsvpButton() {

  rsvpSubmitButton.disabled = false;
  rsvpSubmitButton.textContent = "Kirim";

}


function finishRsvpRequest() {

  window.clearTimeout(rsvpTimeout);

  rsvpRequestId = null;
  rsvpPending = null;

  rsvpWaitingForFrameLoad = false;

  resetRsvpButton();

}


/* =========================================
   RSVP - RESPONS IFRAME
========================================= */

// Tidak menggunakan postMessage.
// Tunggu iframe selesai memuat respons POST.

rsvpResponseFrame.addEventListener("load", () => {

  if (!rsvpWaitingForFrameLoad || !rsvpRequestId) {
    return;
  }

  console.log("Respons iframe RSVP selesai dimuat.");

  const pending = rsvpPending;

  finishRsvpRequest();

  formFeedback.textContent =
    "Respons server sudah diterima. Silakan periksa hasil penyimpanan RSVP.";

  showToast(
    "Pengiriman RSVP selesai. Terima kasih!"
  );

  // Form tidak direset otomatis karena event load
  // belum membuktikan bahwa penyimpanan berhasil.

  console.log("Data RSVP yang dikirim:", pending);

});


/* =========================================
   RSVP - KIRIM DATA
========================================= */

rsvpForm.addEventListener("submit", (event) => {

  event.preventDefault();

  // Cegah pengiriman ganda
  if (rsvpRequestId) {
    return;
  }

  if (!rsvpResponseFrame || !rsvpResponseFrame.name) {

    formFeedback.textContent =
      "Frame respons RSVP tidak ditemukan.";

    return;
  }

  // Ambil data form
  const formData = new FormData(rsvpForm);

  const name = String(
    formData.get("name") || ""
  ).trim();

  const phone = String(
    formData.get("phone") || ""
  ).trim();

  const attendance = String(
    formData.get("attendance") || ""
  ).trim();

  const message = String(
    formData.get("message") || ""
  ).trim();


  /* VALIDASI NAMA */

  if (!name || name.length > 70) {

    formFeedback.textContent =
      "Mohon masukkan nama yang valid.";

    return;
  }


  /* VALIDASI WHATSAPP */

  if (!phone || phone.length > 20) {

    formFeedback.textContent =
      "Mohon masukkan nomor WhatsApp yang valid.";

    return;
  }


  /* VALIDASI KEHADIRAN */

  if (
    attendance !== "Hadir" &&
    attendance !== "Tidak Hadir"
  ) {

    formFeedback.textContent =
      "Mohon pilih konfirmasi kehadiran.";

    return;
  }


  /* VALIDASI JUMLAH TAMU */

  if (
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 5
  ) {

    formFeedback.textContent =
      "Jumlah tamu harus antara 1 sampai 5.";

    return;
  }


  /* VALIDASI UCAPAN */

  if (message.length > 280) {

    formFeedback.textContent =
      "Ucapan maksimal 280 karakter.";

    return;
  }


  /* VALIDASI ENDPOINT */

  if (!RSVP_ENDPOINT) {

    formFeedback.textContent =
      "Pengiriman RSVP belum aktif.";

    return;
  }


  /* BUAT REQUEST ID */

  rsvpRequestId =
    `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  rsvpPending = {
    name,
    attendance,
    phone,
    guestCount,
    message
  };


  /* STATUS PENGIRIMAN */

  rsvpSubmitButton.disabled = true;
  rsvpSubmitButton.textContent = "Mengirim...";

  formFeedback.textContent =
    "Mengirim konfirmasi RSVP...";


  /* BUAT FORM POST SEMENTARA */

  const submission = document.createElement("form");

  submission.method = "POST";
  submission.action = RSVP_ENDPOINT;
  submission.target = rsvpResponseFrame.name;
  submission.hidden = true;


  /* DATA YANG DIKIRIM */

  const values = {

    name: name,

    phone: phone,

    attendance: attendance,

    "guest-count": String(guestCount),

    message: message,

    requestId: rsvpRequestId

  };


  Object.entries(values).forEach(([key, value]) => {

    const input = document.createElement("input");

    input.type = "hidden";
    input.name = key;
    input.value = value;

    submission.appendChild(input);

  });


  document.body.appendChild(submission);


  /* AKTIFKAN DETEKSI LOAD */

  rsvpWaitingForFrameLoad = true;


  /* TIMEOUT */

  rsvpTimeout = window.setTimeout(() => {

    if (!rsvpRequestId) {
      return;
    }

    finishRsvpRequest();

    formFeedback.textContent =
      "Respons server belum diterima. Periksa log Apps Script dan Google Sheets sebelum mengirim ulang agar tidak terjadi data ganda.";

    showToast(
      "Respons RSVP belum diterima."
    );

  }, 30000);


  /* KIRIM POST */

  try {

    console.log("Target:", submission.target);
    console.log("Action:", submission.action);
    console.log("Method:", submission.method);

    console.log(
      "Form payload:",
      [...new FormData(submission).entries()]
    );

    submission.submit();

    // Hapus form sementara setelah submit dimulai
    window.setTimeout(() => {
      submission.remove();
    }, 1000);

  } catch (error) {

    finishRsvpRequest();

    formFeedback.textContent =
      "Terjadi kesalahan saat mengirim RSVP.";

    console.error(
      "Kesalahan pengiriman RSVP:",
      error
    );

    showToast(
      "Pengiriman RSVP gagal."
    );

    submission.remove();

  }

});
