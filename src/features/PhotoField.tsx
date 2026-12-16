"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

const MAX_SIDE = 1600;

/** A phone photo is several megabytes; a 1600px JPEG is plenty for a portrait and uploads quickly. */
async function prepare(file: File): Promise<File | null> {
  // a JPEG is always redrawn, which turns a sideways phone photo upright (the PDF would not)
  if (file.type === "image/png" && file.size <= 1024 * 1024) return new File([file], "CEO-photo.png", { type: file.type });
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.9));
    return blob && new File([blob], "CEO-photo.jpg", { type: "image/jpeg" });
  } catch {
    return null; // not a picture the browser can read
  }
}

/**
 * One picture, taken with the camera or chosen from the device.
 * Phones open their own camera app; computers get a camera window on the page.
 * Whichever way it arrives, it is placed in the hidden input called `name`, which the form sends.
 */
export function PhotoField({ id, name, label, help = "Take a picture of the CEO or upload a picture.", takeLabel = "Take Photo", uploadLabel = "Upload Photo" }: { id: string; name: string; label: string; help?: string; takeLabel?: string; uploadLabel?: string }) {
  const sent = useRef<HTMLInputElement>(null);
  const capture = useRef<HTMLInputElement>(null);
  const upload = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [preview, setPreview] = useState("");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [problem, setProblem] = useState("");

  // the camera is switched off as soon as the window closes, and the preview's memory released
  useEffect(() => {
    if (stream && video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [stream]);
  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);

  async function use(file: File | undefined) {
    if (!file) return;
    setProblem("");
    const ready = await prepare(file);
    if (!ready) return setProblem("That file is not a picture. Please choose a JPG or PNG.");
    const list = new DataTransfer();
    list.items.add(ready);
    sent.current!.files = list.files;
    setPreview(URL.createObjectURL(ready));
  }

  /** A picked file is handed on and the picker emptied, so the same file can be picked again after "Remove". */
  const picked = (e: React.ChangeEvent<HTMLInputElement>) => {
    void use(e.target.files?.[0]);
    e.target.value = "";
  };

  async function takePhoto() {
    setProblem("");
    if (window.matchMedia("(pointer: coarse)").matches || !navigator.mediaDevices?.getUserMedia) return capture.current!.click();
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false }));
    } catch {
      setProblem("The camera could not be opened. Please allow camera access, or use Upload Photo.");
    }
  }

  function snap() {
    const v = video.current!;
    if (!v.videoWidth) return; // still starting
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    canvas.toBlob((blob) => {
      setStream(null);
      if (blob) void use(new File([blob], "camera.jpg", { type: "image/jpeg" }));
    }, "image/jpeg", 0.92);
  }

  function remove() {
    sent.current!.value = "";
    setPreview("");
  }

  return (
    <div className="pc-photo" role="group" aria-labelledby={id}>
      <span id={id} className="pc-photo-label">
        {label}
      </span>
      <small className="pc-help">{help}</small>
      <input ref={sent} name={name} type="file" hidden tabIndex={-1} />
      <input ref={capture} type="file" accept="image/*" capture="environment" hidden tabIndex={-1} onChange={picked} />
      <input ref={upload} type="file" accept=".jpg,.jpeg,.png" hidden tabIndex={-1} onChange={picked} />

      {stream ? (
        <div className="pc-photo-camera">
          <video ref={video} autoPlay playsInline muted />
          <div className="pc-photo-actions">
            <button type="button" className="pc-btn pc-btn-primary pc-btn-sm" onClick={snap}>
              <Icon name="camera" size={18} /> Capture
            </button>
            <button type="button" className="pc-btn pc-btn-outline pc-btn-sm" onClick={() => setStream(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* a blob: URL of the visitor's own picture, nothing for next/image to optimise */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview && <img className="pc-photo-preview" src={preview} alt="The CEO photo you selected" />}
          <div className="pc-photo-actions">
            <button type="button" className="pc-btn pc-btn-outline pc-btn-sm" onClick={takePhoto}>
              <Icon name="camera" size={18} /> {preview ? "Retake" : takeLabel}
            </button>
            <button type="button" className="pc-btn pc-btn-outline pc-btn-sm" onClick={() => upload.current!.click()}>
              <Icon name="image" size={18} /> {uploadLabel}
            </button>
            {preview && (
              <button type="button" className="pc-textlink" onClick={remove}>
                Remove
              </button>
            )}
          </div>
        </>
      )}
      {problem && (
        <small className="pc-lookup miss" role="alert">
          {problem}
        </small>
      )}
    </div>
  );
}
