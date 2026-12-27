const $ = (s) => document.querySelector(s);
const installBtn = $("#installBtn");
let installPrompt = null;
let pendingAdultUrl = null;

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  installBtn.hidden = false;
});
installBtn.addEventListener("click", async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installBtn.hidden = true;
});
window.addEventListener("appinstalled", () => { installBtn.hidden = true; });

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
}

document.querySelectorAll(".adult-link").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    pendingAdultUrl = link.href;
    $("#ageDialog").showModal();
  });
});
$("#ageYes").addEventListener("click", () => {
  $("#ageDialog").close();
  if (pendingAdultUrl) window.open(pendingAdultUrl, "_blank", "noopener,noreferrer");
  pendingAdultUrl = null;
});
$("#ageNo").addEventListener("click", () => {
  pendingAdultUrl = null;
  $("#ageDialog").close();
});

$("#registerOpen").addEventListener("click", () => $("#registerDialog").showModal());
$("#registerForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const profile = { name: String(data.get("name") || "").trim(), email: String(data.get("email") || "").trim() };
  localStorage.setItem("joeSavanPreviewProfile", JSON.stringify(profile));
  $("#registerStatus").textContent = "Saved on this device. No information was sent.";
  event.currentTarget.reset();
  setTimeout(() => $("#registerDialog").close(), 1100);
});

$("#locationBtn").addEventListener("click", async () => {
  const status = $("#locationStatus");
  if (!navigator.geolocation) {
    status.textContent = "Location sharing is not supported by this browser.";
    return;
  }
  status.textContent = "Waiting for location permission…";
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const url = `https://maps.google.com/?q=${pos.coords.latitude},${pos.coords.longitude}`;
    try {
      if (navigator.share) await navigator.share({ title: "My location", text: "Here is my location", url });
      else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        status.textContent = "Location link copied. You can send it to Joe.";
      } else status.textContent = url;
    } catch (err) {
      if (err.name !== "AbortError") status.textContent = "Could not share the location link.";
    }
  }, () => { status.textContent = "Location permission was denied or the location could not be found."; }, { enableHighAccuracy: true, timeout: 15000 });
});

let currentVideoUrl = null;
$("#videoPicker").addEventListener("change", (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  if (currentVideoUrl) URL.revokeObjectURL(currentVideoUrl);
  currentVideoUrl = URL.createObjectURL(file);
  const player = $("#videoPreview");
  player.src = currentVideoUrl;
  player.hidden = false;
  $("#videoStatus").textContent = `${file.name} selected. It stays on your device.`;
});
