  const shareButton = document.getElementById("shareButton");
  const shareDialog = document.getElementById("shareDialog");
  const qrCode = document.getElementById("qrCode");
  const shareUrl = document.getElementById("shareUrl");
  const copyLink = document.getElementById("copyLink");
  const downloadQr = document.getElementById("downloadQr");

  function getShareUrl() {
    return window.location.protocol === "file:"
      ? ""
      : window.location.href;
  }

  shareButton.addEventListener("click", () => {
    const url = getShareUrl();
    shareUrl.value = url || "Publish this folder to get a shareable website URL";
    qrCode.replaceChildren();

    if (url && window.QRCode) {
      new QRCode(qrCode, {
        text: url,
        width: 220,
        height: 220,
        colorDark: "#20211f",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
      });
    } else if (url) {
      qrCode.textContent = "QR library could not load.";
    } else {
      qrCode.textContent = "QR appears after the page is published.";
    }

    if (typeof shareDialog.showModal === "function") shareDialog.showModal();
  });

  shareDialog.addEventListener("click", event => {
    if (event.target === shareDialog) shareDialog.close();
  });

  copyLink.addEventListener("click", async () => {
    const url = getShareUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      copyLink.textContent = "Copied!";
      setTimeout(() => copyLink.textContent = "Copy link", 1400);
    } catch (_) {}
  });

  downloadQr.addEventListener("click", () => {
    const canvas = qrCode.querySelector("canvas");
    const image = qrCode.querySelector("img");
    const source = canvas || image;
    if (!source) return;
    const link = document.createElement("a");
    link.download = "qr-music-player.png";
    link.href = canvas ? canvas.toDataURL("image/png") : source.src;
    link.click();
  });
