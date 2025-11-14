// frontend/app/admin/page.tsx
"use client";

import React, { useRef, useState } from "react";
import axios from "axios";
import QRCodeStyling from "qr-code-styling";
import { nanoid } from "nanoid";

const BACKEND = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

export default function AdminPage() {
  const [serial, setSerial] = useState("");
  const [weight, setWeight] = useState("");
  const [purity, setPurity] = useState("");
  const [shortId, setShortId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const qrContainerRef = useRef<HTMLDivElement | null>(null);
  const qrInstanceRef = useRef<any | null>(null);

  async function handleCreateCoin() {
    try {
      setMessage("Creating coin...")
      // POST to FastAPI admin endpoint
      const res = await axios.post(`${BACKEND}/api/admin/coins`, {
        serial: serial || null,
        weight: weight ? Number(weight) : null,
        purity: purity ? Number(purity) : null,
      });
      setShortId(res.data.short_id);
      setMessage(`Coin created: ${res.data.short_id}`);
    } catch (err: any) {
      console.error(err);
      setMessage("Error creating coin: " + (err.response?.data?.detail ?? err.message));
    }
  }

  async function handleUploadCert() {
    if (!shortId) {
      setMessage("Create coin first");
      return;
    }
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage("Choose a certificate file to upload");
      return;
    }
    try {
      setMessage("Uploading certificate...")
      const form = new FormData();
      form.append("file", file);
      // Optionally include issued_by
      form.append("issued_by", "Admin (UI)");
      const res = await axios.post(
        `${BACKEND}/api/admin/coins/${shortId}/upload_cert`,
        form,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );
      setMessage("Uploaded: " + res.data.storage_path);
    } catch (err: any) {
      console.error(err);
      setMessage("Upload error: " + (err.response?.data?.detail ?? err.message));
    }
  }

  function generateQR() {
    if (!shortId) {
      setMessage("Create coin first");
      return;
    }
    const url = `${window.location.origin}/c/${shortId}`;

    // destroy previous instance if present
    if (qrInstanceRef.current) {
      try {
        // qr-code-styling doesn't provide a destroy method; clear container
        qrContainerRef.current!.innerHTML = "";
      } catch (e) {}
      qrInstanceRef.current = null;
    }

    const qr = new QRCodeStyling({
      width: 800,
      height: 800,
      margin: 10,
      type: "svg",
      data: url,
      image: "/logo.png", // optional (put logo in public/)
      dotsOptions: {
        type: "rounded",
      },
      cornersSquareOptions: {
        type: "extra-rounded",
      },
      qrOptions: {
        // highest error correction level
        ecLevel: "H",
      },
      backgroundOptions: {
        // keep background transparent so engraver can place on matte area
        color: "transparent",
      },
    });

    qr.append(qrContainerRef.current!);
    qrInstanceRef.current = qr;
    setMessage("QR generated (preview below). Use Download SVG to get vector for print.");
  }

  async function downloadSVG() {
    if (!qrInstanceRef.current) {
      setMessage("Generate QR first");
      return;
    }
    try {
      // qr-instance.getRawData is Promise-based in many versions
      const raw = await qrInstanceRef.current.getRawData("svg"); // string SVG
      // Ensure SVG includes viewBox and width/height for printing; adjust if necessary
      const svgString: string = typeof raw === "string" ? raw : new TextDecoder().decode(raw);
      const blob = new Blob([svgString], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `qr_${shortId || nanoid()}.svg`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setMessage("SVG downloaded");
    } catch (err: any) {
      console.error(err);
      setMessage("Download error: " + (err.message ?? String(err)));
    }
  }

  return (
    <div style={{ padding: 20, maxWidth: 900 }}>
      <h1>Admin — Create coin & upload certificate</h1>

      <div style={{ marginTop: 16 }}>
        <label>Serial (optional)</label>
        <input value={serial} onChange={(e) => setSerial(e.target.value)} style={{ display: "block", width: "100%", padding: 8 }} />
      </div>

      <div style={{ marginTop: 8 }}>
        <label>Weight (g)</label>
        <input value={weight} onChange={(e) => setWeight(e.target.value)} style={{ display: "block", width: "100%", padding: 8 }} />
      </div>

      <div style={{ marginTop: 8 }}>
        <label>Purity (%)</label>
        <input value={purity} onChange={(e) => setPurity(e.target.value)} style={{ display: "block", width: "100%", padding: 8 }} />
      </div>

      <div style={{ marginTop: 12 }}>
        <button onClick={handleCreateCoin} style={{ padding: "8px 14px" }}>Create coin</button>
      </div>

      {shortId && (
        <div style={{ marginTop: 12 }}>
          <strong>Short ID:</strong> <span style={{ fontFamily: "monospace" }}>{shortId}</span>
          <div>Public URL: <a href={`/c/${shortId}`} target="_blank" rel="noreferrer">{`${window.location.origin}/c/${shortId}`}</a></div>
        </div>
      )}

      <hr style={{ margin: "20px 0" }} />

      <div>
        <h3>Upload certificate</h3>
        <input type="file" ref={fileRef} accept=".pdf,.png,.jpg,.jpeg" />
        <div style={{ marginTop: 8 }}>
          <button onClick={handleUploadCert} style={{ padding: "8px 14px" }}>Upload certificate</button>
        </div>
      </div>

      <hr style={{ margin: "20px 0" }} />

      <div>
        <h3>Generate & download QR (SVG)</h3>
        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={generateQR} style={{ padding: "8px 14px" }}>Generate QR Preview</button>
          <button onClick={downloadSVG} style={{ padding: "8px 14px" }}>Download SVG</button>
        </div>
        <div ref={qrContainerRef} style={{ marginTop: 12, width: 300, height: 300, border: "1px solid #ddd", display: "flex", alignItems: "center", justifyContent: "center" }}>
          {/* QR will be appended here */}
          {!qrInstanceRef.current && <span style={{ color: "#999" }}>QR preview will appear here</span>}
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        <strong>Status:</strong> {message ?? "idle"}
      </div>
    </div>
  );
}
