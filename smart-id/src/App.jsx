
import { useState, useRef, useEffect } from "react";
import { PDFDocument } from "pdf-lib";
import "./App.css";

const initialData = {
  organisation: "Sample Organisation",
  fullName: "James Peter",
  position: "Sales Officer",
  idNumber: "ID-0001",
  expiry: "2027-12-31",
  cardType: "EMPLOYEE ID CARD",
  orientation: "portrait",
  colour: "#164679",
};

// Draw text and automatically reduce its size to fit.
function drawText(ctx, text, x, y, maxWidth, size,
  colour, bold = false, align = "center") {
  const weight = bold ? "bold" : "normal";

  ctx.font = `${weight} ${size}px Arial`;

  while (ctx.measureText(text).width > maxWidth && size > 8) {
    size--;
    ctx.font = `${weight} ${size}px Arial`;
  }

  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, x, y, maxWidth);
}

// Centre-crop a photograph without stretching it.
function drawPhoto(ctx, image, x, y, w, h) {
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(x, y, w, h);

  if (!image) {
    drawText(ctx, "PHOTO", x + w / 2, y + h / 2,
      w - 10, 24, "#64748b", true);
    return;
  }

  const scale = Math.max(
    w / image.naturalWidth,
    h / image.naturalHeight
  );

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.drawImage(
    image,
    x + (w - image.naturalWidth * scale) / 2,
    y + (h - image.naturalHeight * scale) / 2,
    image.naturalWidth * scale,
    image.naturalHeight * scale
  );

  ctx.restore();
}

// Draw the organisation logo without distorting it.
function drawLogo(ctx, image, x, y, w, h) {
  if (!image) return;

  const scale = Math.min(
    w / image.naturalWidth,
    h / image.naturalHeight
  );

  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;

  ctx.drawImage(
    image,
    x + (w - width) / 2,
    y + (h - height) / 2,
    width,
    height
  );
}

export default function App() {
  const [data, setData] = useState(initialData);
  const [photo, setPhoto] = useState(null);
  const [logo, setLogo] = useState(null);
  const [error, setError] = useState("");
  const canvasRef = useRef(null);

  function update(event) {
    const { name, value } = event.target;
    setData(previous => ({ ...previous, [name]: value }));
  }

  function upload(event, setter) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"]
      .includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError("Choose a JPG, PNG or WebP image under 10 MB.");
      return;
    }

    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      setter(image);
      setError("");
      URL.revokeObjectURL(url);
    };

    image.onerror = () => {
      setError("The image could not be opened.");
      URL.revokeObjectURL(url);
    };

    image.src = url;
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const portrait = data.orientation === "portrait";

    // Approximately 300 DPI at standard ID card size.
    canvas.width = portrait ? 638 : 1011;
    canvas.height = portrait ? 1011 : 638;

    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = data.colour;
    ctx.fillRect(0, 0, w, portrait ? 300 : 165);
    ctx.fillRect(0, h - 28, w, 28);

    const expiry = data.expiry
      ? data.expiry.split("-").reverse().join("/")
      : "Not specified";

    if (portrait) {
      drawLogo(ctx, logo, 254, 18, 130, 82);

      drawText(ctx, data.organisation.toUpperCase(),
        319, 150, 580, 36, "#ffffff", true);

      drawText(ctx, data.cardType,
        319, 197, 580, 25, "#ffffff", true);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(143, 232, 352, 392);

      drawPhoto(ctx, photo, 153, 242, 332, 372);

      drawText(ctx, data.fullName.toUpperCase(),
        319, 688, 580, 43, "#17212c", true);

      drawText(ctx, data.position,
        319, 743, 580, 29, data.colour);

      ctx.fillStyle = "#dbe2ea";
      ctx.fillRect(42, 775, 554, 2);

      drawText(ctx, "ID NUMBER",
        319, 819, 580, 19, "#64748b");

      drawText(ctx, data.idNumber,
        319, 855, 580, 30, "#17212c", true);

      drawText(ctx, "VALID UNTIL",
        319, 903, 580, 19, "#64748b");

      drawText(ctx, expiry,
        319, 938, 580, 28, "#17212c");
    } else {
      drawLogo(ctx, logo, 25, 22, 125, 120);

      drawText(ctx, data.organisation.toUpperCase(),
        575, 75, 810, 40, "#ffffff", true);

      drawText(ctx, data.cardType,
        575, 120, 810, 24, "#ffffff", true);

      drawPhoto(ctx, photo, 35, 200, 285, 365);

      drawText(ctx, data.fullName.toUpperCase(),
        360, 270, 610, 42, "#17212c", true, "left");

      drawText(ctx, data.position,
        360, 325, 610, 30, data.colour, false, "left");

      ctx.fillStyle = "#dbe2ea";
      ctx.fillRect(360, 350, 610, 2);

      drawText(ctx, "ID NUMBER",
        360, 400, 610, 20, "#64748b", false, "left");

      drawText(ctx, data.idNumber,
        360, 440, 610, 32, "#17212c", true, "left");

      drawText(ctx, "VALID UNTIL",
        360, 495, 610, 20, "#64748b", false, "left");

      drawText(ctx, expiry,
        360, 535, 610, 30, "#17212c", false, "left");
    }
  }, [data, photo, logo]);

  function filename() {
    return (data.idNumber || "id-card")
      .replace(/[^a-zA-Z0-9_-]/g, "_");
  }

  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadPNG() {
    canvasRef.current.toBlob(blob => {
      if (blob) download(blob, filename() + ".png");
    }, "image/png");
  }

  async function downloadPDF() {
    try {
      const pdf = await PDFDocument.create();
      const portrait = data.orientation === "portrait";

      // Convert millimetres to PDF points.
      const mm = 72 / 25.4;
      const width = (portrait ? 53.98 : 85.60) * mm;
      const height = (portrait ? 85.60 : 53.98) * mm;

      const page = pdf.addPage([width, height]);

      const image = await pdf.embedPng(
        canvasRef.current.toDataURL("image/png")
      );

      page.drawImage(image, {
        x: 0,
        y: 0,
        width,
        height
      });

      const bytes = await pdf.save();

      download(
        new Blob([bytes], { type: "application/pdf" }),
        filename() + ".pdf"
      );
    } catch {
      setError("PDF generation failed. Please try again.");
    }
  }

  function reset() {
    setData({ ...initialData });
    setPhoto(null);
    setLogo(null);
    setError("");
  }

  const fields = [
    ["organisation", "Organisation", "text"],
    ["fullName", "Full name", "text"],
    ["position", "Position / class", "text"],
    ["idNumber", "ID number", "text"],
    ["expiry", "Expiry date", "date"]
  ];

  return (
    <>
      <header className="header">
        <h1>Smart ID</h1>
        <p>Automatic ID Card Creator</p>
      </header>

      <main className="workspace">
        <section className="panel">
          <h2>Card Information</h2>

          {fields.map(([name, label, type]) => (
            <label key={name}>
              {label}
              <input
                name={name}
                type={type}
                value={data[name]}
                onChange={update}
              />
            </label>
          ))}

          <label>
            Card type
            <select name="cardType"
              value={data.cardType} onChange={update}>
              <option>EMPLOYEE ID CARD</option>
              <option>STUDENT ID CARD</option>
            </select>
          </label>

          <label>
            Orientation
            <select name="orientation"
              value={data.orientation} onChange={update}>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </label>

          <label>
            Card colour
            <input type="color" name="colour"
              value={data.colour} onChange={update} />
          </label>

          <label>
            {photo ? "Replace photograph" : "Upload photograph"}
            <input type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={event => upload(event, setPhoto)} />
          </label>

          <label>
            {logo ? "Replace logo" : "Upload organisation logo"}
            <input type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={event => upload(event, setLogo)} />
          </label>

          {error && <p role="alert" className="error">{error}</p>}
        </section>

        <section className="panel preview">
          <h2>Live Card Preview</h2>

          <canvas ref={canvasRef} aria-label="ID card preview" />

          <p className="note">
            CR80 standard size · Approx. 300 DPI
          </p>

          <div className="actions">
            <button onClick={downloadPNG}>Download PNG</button>
            <button onClick={downloadPDF}>Download PDF</button>
            <button className="secondary" onClick={reset}>
              Reset Card
            </button>
          </div>
        </section>
      </main>

      <footer>
        Smart ID — Phase 1 Development Version
      </footer>
    </>
  );
}
