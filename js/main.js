const weddingDate = new Date("2027-01-09T08:00:00+07:00");
const music = document.querySelector("#wedding-music");
const musicToggle = document.querySelector("#music-toggle");
const musicStatus = document.querySelector("#music-status");
const toast = document.querySelector("#toast");
const guestCountOutput = document.querySelector("#guest-count");
const RSVP_ENDPOINT = "https://script.google.com/macros/s/AKfycbynHdJt_VTxDmNf0OGDsl-_C5H6NjVzCDAkSLGei7VCoPIZg5KxU52cN0HKQGHUYNOfQQ/exec";
const rsvpForm = document.querySelector("#rsvp-form");
const rsvpResponseFrame = document.querySelector("#rsvp-response-frame");
const rsvpSubmitButton = rsvpForm.querySelector('button[type="submit"]');

let guestCount = 1;
let toastTimer;
let musicStatusTimer;
let resumeAfterVisibility = false;
let rsvpRequestId = null;
let rsvpTimeout;

document.documentElement.classList.add("aos-ready");

const aosElements = [...document.querySelectorAll("[data-aos]")];
aosElements.forEach((element) => {
  const delay = Number.parseInt(element.dataset.aosDelay || "0", 10);
  if (Number.isFinite(delay) && delay > 0) element.style.transitionDelay = `${delay}ms`;
});

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("aos-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  aosElements.forEach((element) => revealObserver.observe(element));
} else {
  aosElements.forEach((element) => element.classList.add("aos-visible"));
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3000);
}

function showMusicStatus(message) {
  musicStatus.textContent = message;
  musicStatus.classList.add("is-visible");
  window.clearTimeout(musicStatusTimer);
  musicStatusTimer = window.setTimeout(() => musicStatus.classList.remove("is-visible"), 3500);
}

function updateMusicButton() {
  const playing = !music.paused;
  musicToggle.setAttribute("aria-pressed", String(playing));
  musicToggle.setAttribute("aria-label", playing ? "Jeda musik" : "Putar musik");
  musicToggle.querySelector("span").textContent = playing ? "♫" : "♪";
}

function playMusic() {
  music.play().then(() => {
    updateMusicButton();
    musicStatus.classList.remove("is-visible");
  }).catch((error) => {
    updateMusicButton();
    if (error.name === "NotAllowedError") {
      showMusicStatus("Ketuk ikon musik untuk memutar.");
      return;
    }
    console.error("Musik undangan tidak dapat diputar.", error);
    showMusicStatus("Musik gagal diputar. Coba ketuk ikon musik.");
  });
}

const invitation = document.querySelector("#undangan");
const cover = document.querySelector("#cover");
const hero = document.querySelector("#hero");

document.querySelector("#open-invitation").addEventListener("click", () => {
  if (!invitation.classList.contains("is-locked") || cover.classList.contains("is-opening")) return;

  cover.classList.add("is-opening");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.setTimeout(() => {
    invitation.classList.remove("is-locked");
    cover.classList.remove("is-opening");
    invitation.classList.add("is-opened");
    hero.focus({ preventScroll: true });
    hero.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, reducedMotion ? 0 : 600);

  playMusic();
});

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

const guestName = new URLSearchParams(window.location.search).get("to");
if (guestName && guestName.trim()) {
  const displayName = guestName.replace(/-/g, " ").replace(/\s+/g, " ").trim().slice(0, 70);
  document.querySelectorAll("[data-guest-name]").forEach((element) => {
    element.textContent = displayName;
  });
}

function updateCountdown() {
  const secondsRemaining = Math.max(0, Math.floor((weddingDate.getTime() - Date.now()) / 1000));
  const values = {
    days: Math.floor(secondsRemaining / 86400),
    hours: Math.floor((secondsRemaining % 86400) / 3600),
    minutes: Math.floor((secondsRemaining % 3600) / 60),
    seconds: secondsRemaining % 60,
  };

  Object.entries(values).forEach(([unit, value]) => {
    const output = document.querySelector(`[data-count="${unit}"]`);
    output.textContent = String(value).padStart(2, "0");
  });
}

updateCountdown();
window.setInterval(updateCountdown, 1000);

const calendarStart = "20270109T010000Z";
const calendarEnd = "20270109T150000Z";
const calendarTitle = encodeURIComponent("Pernikahan Izza & Hilfni");
const calendarDetails = encodeURIComponent("Akad dan resepsi pernikahan Izza & Hilfni.");
const calendarLocation = encodeURIComponent("Pondok Pesantren Darul Ulum Manik, Desa Ketapang, Kecamatan Mauk, Kabupaten Tangerang");
document.querySelector("#calendar-link").href =
  `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${calendarTitle}&dates=${calendarStart}/${calendarEnd}&details=${calendarDetails}&location=${calendarLocation}`;

document.querySelectorAll(".copy-button").forEach((button) => {
  button.addEventListener("click", async () => {
    if (!navigator.clipboard || !navigator.clipboard.writeText) {
      showToast(`Tidak dapat menyalin ${button.dataset.copyLabel}. Silakan salin secara manual.`);
      return;
    }

    try {
      await navigator.clipboard.writeText(button.dataset.copy);
      showToast(`${button.dataset.copyLabel} berhasil disalin.`);
    } catch (error) {
      if (error.name === "NotAllowedError" || error.name === "SecurityError") {
        showToast(`Tidak dapat menyalin ${button.dataset.copyLabel}. Silakan salin secara manual.`);
        return;
      }
      console.error("Gagal menyalin detail hadiah.", error);
      showToast(`Gagal menyalin ${button.dataset.copyLabel}.`);
    }
  });
});

document.querySelector("#guest-minus").addEventListener("click", () => {
  guestCount = Math.max(1, guestCount - 1);
  guestCountOutput.value = String(guestCount);
  guestCountOutput.textContent = String(guestCount);
});

document.querySelector("#guest-plus").addEventListener("click", () => {
  guestCount = Math.min(5, guestCount + 1);
  guestCountOutput.value = String(guestCount);
  guestCountOutput.textContent = String(guestCount);
});

window.addEventListener("message", (event) => {
  if (event.source !== rsvpResponseFrame.contentWindow) return;

  const result = event.data;
  if (
    !result ||
    result.type !== "rsvp-result" ||
    result.requestId !== rsvpRequestId
  ) return;

  window.clearTimeout(rsvpTimeout);
  rsvpRequestId = null;
  rsvpSubmitButton.disabled = false;
  rsvpSubmitButton.textContent = "Kirim";

  if (!result.success) {
    document.querySelector("#form-feedback").textContent =
      result.message || "RSVP gagal dikirim. Silakan coba kembali.";
    return;
  }

  const formData = new FormData(rsvpForm);
  const name = String(formData.get("name")).trim();
  const attendance = formData.get("attendance");
  document.querySelector("#form-feedback").textContent =
    `Terima kasih, ${name}, atas konfirmasi ${attendance.toLowerCase()} dan doa baiknya.`;
  showToast("RSVP berhasil dikirim. Terima kasih atas doa dan konfirmasinya.");
  rsvpForm.reset();
  guestCount = 1;
  guestCountOutput.value = "1";
  guestCountOutput.textContent = "1";
});

rsvpForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(rsvpForm);
  const name = String(formData.get("name")).trim();
  const attendance = formData.get("attendance");
  const feedback = document.querySelector("#form-feedback");

  if (!name || !attendance) {
    feedback.textContent = "Mohon lengkapi nama dan konfirmasi kehadiran.";
    return;
  }

  if (!RSVP_ENDPOINT) {
    feedback.textContent = "Pengiriman RSVP belum aktif. URL Apps Script perlu dipasang terlebih dahulu.";
    return;
  }

  rsvpRequestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  rsvpSubmitButton.disabled = true;
  rsvpSubmitButton.textContent = "Mengirim...";
  feedback.textContent = "Mengirim konfirmasi RSVP...";

  const submission = document.createElement("form");
  submission.method = "POST";
  submission.action = RSVP_ENDPOINT;
  submission.target = rsvpResponseFrame.name;
  submission.hidden = true;

  const values = {
    name,
    phone: String(formData.get("phone")).trim(),
    attendance: String(attendance),
    "guest-count": String(guestCount),
    message: String(formData.get("message") || "").trim(),
    requestId: rsvpRequestId,
  };
  Object.entries(values).forEach(([key, value]) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = key;
    input.value = value;
    submission.append(input);
  });

  document.body.append(submission);
  rsvpTimeout = window.setTimeout(() => {
    if (!rsvpRequestId) return;
    rsvpRequestId = null;
    rsvpSubmitButton.disabled = false;
    rsvpSubmitButton.textContent = "Kirim";
    feedback.textContent =
      "Belum ada konfirmasi dari spreadsheet. Periksa koneksi sebelum mencoba lagi.";
  }, 20000);
  submission.submit();
  submission.remove();
});
