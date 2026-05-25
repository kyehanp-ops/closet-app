"use client";

import { useEffect, useRef, useState } from "react";

export default function Home() {
  const [showForm, setShowForm] = useState(false);
  const [items, setItems] = useState([]);
  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Shirt");
  const [image, setImage] = useState(null);
  const [filter, setFilter] = useState("All");
  const [selectedItems, setSelectedItems] = useState([]);
  const [outfits, setOutfits] = useState([]);
  const [view, setView] = useState("closet");
  const [randomOutfit, setRandomOutfit] = useState([]);
  const [selectedOutfitIndex, setSelectedOutfitIndex] = useState(null);
  const [showCamera, setShowCamera] = useState(false);
  const [builder, setBuilder] = useState({ Shirt: 0, Pants: 0, Shoes: 0 });

  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const CATEGORIES = ["Shirt", "Pants", "Shoes"];

  const upNextOutfits =
    selectedOutfitIndex === null
      ? []
      : Array.from({ length: Math.min(5, outfits.length - 1) }, (_, i) => {
          const index = (selectedOutfitIndex + i + 1) % outfits.length;
          return { outfit: outfits[index], index };
        });

  const previousOutfits =
    selectedOutfitIndex === null
      ? []
      : Array.from({ length: Math.min(5, outfits.length - 1) }, (_, i) => {
          const index =
            (selectedOutfitIndex - i - 1 + outfits.length) % outfits.length;
          return { outfit: outfits[index], index };
        });

  useEffect(() => {
    const savedItems = localStorage.getItem("closetItems");
    if (savedItems) setItems(JSON.parse(savedItems));
    const savedOutfits = localStorage.getItem("closetOutfits");
    if (savedOutfits) setOutfits(JSON.parse(savedOutfits));
  }, []);

  useEffect(() => {
    localStorage.setItem("closetItems", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("closetOutfits", JSON.stringify(outfits));
  }, [outfits]);

  async function startCamera() {
    setShowCamera(true);
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    streamRef.current = stream;
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    }, 100);
  }

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  }

  function capturePhoto() {
    if (!videoRef.current) return;
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoRef.current, 0, 0);
    setImage(canvas.toDataURL("image/png"));
    stopCamera();
  }

  function saveItem() {
    if (itemName.trim() === "") return;
    const newItem = { id: Date.now(), name: itemName, category, image };
    setItems([...items, newItem]);
    setItemName("");
    setCategory("Shirt");
    setImage(null);
    setShowForm(false);
    stopCamera();
  }

  function deleteItem(itemId) {
    setItems(items.filter((item) => item.id !== itemId));
    setOutfits(
      outfits
        .map((outfit) => ({
          ...outfit,
          items: outfit.items.filter((id) => id !== itemId),
        }))
        .filter((outfit) => outfit.items.length > 0)
    );
    setSelectedItems(selectedItems.filter((id) => id !== itemId));
    setRandomOutfit(randomOutfit.filter((item) => item.id !== itemId));
  }

  function saveOutfit() {
    if (selectedItems.length === 0) return;
    setOutfits([...outfits, { id: Date.now(), items: selectedItems }]);
    setSelectedItems([]);
  }

  function deleteOutfit(outfitId, index) {
    const updatedOutfits = outfits.filter((outfit) => outfit.id !== outfitId);
    setOutfits(updatedOutfits);
    if (selectedOutfitIndex === index) {
      setSelectedOutfitIndex(null);
    } else if (selectedOutfitIndex !== null && selectedOutfitIndex > index) {
      setSelectedOutfitIndex(selectedOutfitIndex - 1);
    }
  }

  function generateRandomOutfit() {
    const generated = CATEGORIES.map((cat) => {
      const matchingItems = items.filter((item) => item.category === cat);
      if (matchingItems.length === 0) return null;
      return matchingItems[Math.floor(Math.random() * matchingItems.length)];
    }).filter(Boolean);
    setRandomOutfit(generated);
  }

  function saveRandomOutfit() {
    if (randomOutfit.length === 0) return;
    setOutfits([
      ...outfits,
      { id: Date.now(), items: randomOutfit.map((item) => item.id) },
    ]);
    setRandomOutfit([]);
    setView("outfits");
  }

  function getItemsByCategory(cat) {
    return items.filter((item) => item.category === cat);
  }

  function cycleItem(cat, direction) {
    const list = getItemsByCategory(cat);
    if (list.length === 0) return;
    setBuilder((prev) => {
      const current = prev[cat] || 0;
      const next =
        direction === "next"
          ? (current + 1) % list.length
          : (current - 1 + list.length) % list.length;
      return { ...prev, [cat]: next };
    });
  }

  function saveBuilderOutfit() {
    const selectedIds = CATEGORIES.map((cat) => {
      const list = getItemsByCategory(cat);
      const item = list[builder[cat] || 0];
      return item ? item.id : null;
    }).filter(Boolean);
    if (selectedIds.length === 0) return;
    setOutfits([...outfits, { id: Date.now(), items: selectedIds }]);
    setView("outfits");
  }

  // Fixed image box: always the exact size given, full image visible, no cropping, gray fill for empty space
  function FixedImage({ src, alt, width, height }) {
    return (
      <div
        style={{ width, height, minWidth: width, minHeight: height, maxWidth: width, maxHeight: height }}
        className="overflow-hidden rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0"
      >
        {src ? (
          <img
            src={src}
            alt={alt}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        ) : (
          <span className="text-xs text-gray-400">No image</span>
        )}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-gray-100 p-8">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-4xl font-bold text-black">My Closet App</h1>

        <p className="mt-2 text-gray-700">
          Organize your clothes and build outfits.
        </p>

        <div className="mt-6 flex gap-6 border-b pb-3">
          {["closet", "outfits", "builder", "random"].map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setView(tab);
                setSelectedOutfitIndex(null);
              }}
              className={`font-medium ${
                view === tab ? "text-black" : "text-gray-600"
              }`}
            >
              {tab === "closet"
                ? "Closet"
                : tab === "outfits"
                  ? "Outfits"
                  : tab === "builder"
                    ? "Builder"
                    : "Random"}
            </button>
          ))}
        </div>

        {/* ── CLOSET ── */}
        {view === "closet" && (
          <>
            <button
              onClick={() => setShowForm(!showForm)}
              className="mt-6 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800"
            >
              Add Clothing
            </button>

            {showForm && (
              <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow">
                <input
                  type="text"
                  placeholder="Item name (e.g. Blue Shirt)"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="mb-3 w-full rounded-lg border p-3 text-black placeholder-gray-500"
                />

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="mb-3 w-full rounded-lg border p-3 text-black"
                >
                  <option>Shirt</option>
                  <option>Pants</option>
                  <option>Shoes</option>
                </select>

                <button
                  type="button"
                  onClick={() => document.getElementById("photo-upload").click()}
                  className="mb-3 w-full rounded-lg border bg-white p-3 text-left text-black hover:bg-gray-50"
                >
                  Upload Photo
                </button>

                <input
                  id="photo-upload"
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onloadend = () => setImage(reader.result);
                    reader.readAsDataURL(file);
                  }}
                  style={{ display: "none" }}
                />

                <button
                  type="button"
                  onClick={startCamera}
                  className="mb-3 w-full rounded-lg border bg-white p-3 text-left text-black hover:bg-gray-50"
                >
                  Take Photo
                </button>

                {showCamera && (
                  <div className="mb-4 rounded-xl bg-gray-100 p-4">
                    <video
                      ref={videoRef}
                      className="w-full rounded-lg bg-black"
                    />
                    <div className="mt-3 flex gap-3">
                      <button
                        type="button"
                        onClick={capturePhoto}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                      >
                        Capture Photo
                      </button>
                      <button
                        type="button"
                        onClick={stopCamera}
                        className="rounded-lg bg-gray-600 px-4 py-2 text-white hover:bg-gray-700"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {image && (
                  <div className="mb-4 rounded-xl bg-gray-100 p-4">
                    <p className="mb-2 font-medium text-black">
                      Selected Image Preview
                    </p>
                    <FixedImage src={image} alt="Preview" width="100%" height="160px" />
                  </div>
                )}

                <button
                  onClick={saveItem}
                  className="rounded-lg bg-blue-600 px-5 py-3 text-white hover:bg-blue-700"
                >
                  Save Item
                </button>
              </div>
            )}

            <div className="mt-8 flex gap-3">
              {["All", "Shirt", "Pants", "Shoes"].map((type) => (
                <button
                  key={type}
                  onClick={() => setFilter(type)}
                  className={`rounded-lg border px-4 py-2 ${
                    filter === type
                      ? "bg-black text-white"
                      : "bg-white text-gray-700"
                  }`}
                >
                  {type === "Shirt"
                    ? "Shirts"
                    : type === "Pants"
                      ? "Pants"
                      : type === "Shoes"
                        ? "Shoes"
                        : "All"}
                </button>
              ))}
            </div>

            <button
              onClick={saveOutfit}
              className="mt-6 rounded-lg bg-green-600 px-5 py-3 text-white hover:bg-green-700"
            >
              Save Outfit
            </button>

            <h2 className="mt-8 text-2xl font-semibold text-black">
              My Closet
            </h2>

            {items.length === 0 ? (
              <p className="mt-4 text-gray-700">No clothing added yet.</p>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                {items
                  .filter(
                    (item) => filter === "All" || item.category === filter
                  )
                  .map((item) => (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (selectedItems.includes(item.id)) {
                          setSelectedItems(
                            selectedItems.filter((id) => id !== item.id)
                          );
                        } else {
                          setSelectedItems([...selectedItems, item.id]);
                        }
                      }}
                      className={`cursor-pointer rounded-xl p-5 shadow ${
                        selectedItems.includes(item.id)
                          ? "border-4 border-blue-600 bg-blue-200"
                          : "bg-white"
                      }`}
                    >
                      <div className="mb-4">
                        <FixedImage src={item.image} alt={item.name} width="100%" height="160px" />
                      </div>
                      <h3 className="text-lg font-semibold text-black">
                        {item.name}
                      </h3>
                      <p className="text-gray-700">{item.category}</p>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteItem(item.id);
                        }}
                        className="mt-4 rounded-lg bg-red-500 px-4 py-2 text-white hover:bg-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </>
        )}

        {/* ── OUTFITS ── */}
        {view === "outfits" && (
          <>
            <h2 className="mt-8 text-2xl font-semibold text-black">
              Saved Outfits
            </h2>

            {selectedOutfitIndex !== null && outfits[selectedOutfitIndex] && (
              <div className="mt-6 flex items-start justify-center gap-10">

                {/* Previous side panel */}
                <div style={{ width: "180px", minWidth: "180px" }} className="flex flex-col gap-3">
                  <h3 className="font-semibold text-black">Previous</h3>
                  {previousOutfits.map(({ outfit, index }) => (
                    <button
                      key={outfit.id}
                      onClick={() => setSelectedOutfitIndex(index)}
                      className="rounded-2xl border border-gray-200 bg-white p-3 text-left shadow-md hover:shadow-lg"
                      style={{ width: "180px", minWidth: "180px" }}
                    >
                      <p className="mb-2 text-sm font-semibold text-black">
                        Outfit #{outfit.id.toString().slice(-3)}
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {Array.from({ length: 3 }).map((_, i) => {
                          const itemId = outfit.items[i];
                          const item = items.find((it) => it.id === itemId);
                          return (
                            <FixedImage
                              key={i}
                              src={item?.image}
                              alt={item?.name || ""}
                              width="100%"
                              height="56px"
                            />
                          );
                        })}
                      </div>
                    </button>
                  ))}
                </div>

                {/* Main detail card */}
                <div
                  style={{ width: "500px", minWidth: "500px" }}
                  className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <button
                      onClick={() =>
                        setSelectedOutfitIndex(
                          selectedOutfitIndex === 0
                            ? outfits.length - 1
                            : selectedOutfitIndex - 1
                        )
                      }
                      className="rounded-lg bg-black px-4 py-2 text-white hover:bg-gray-800"
                    >
                      ←
                    </button>
                    <h3 className="text-xl font-semibold text-black">
                      Outfit #{outfits[selectedOutfitIndex].id.toString().slice(-3)}
                    </h3>
                    <button
                      onClick={() =>
                        setSelectedOutfitIndex(
                          selectedOutfitIndex === outfits.length - 1
                            ? 0
                            : selectedOutfitIndex + 1
                        )
                      }
                      className="rounded-lg bg-black px-4 py-2 text-white hover:bg-gray-800"
                    >
                      →
                    </button>
                  </div>

                  <div className="flex flex-col gap-4">
                    {outfits[selectedOutfitIndex].items.map((itemId) => {
                      const item = items.find((i) => i.id === itemId);
                      if (!item) return null;
                      return (
                        <div key={itemId} className="rounded-xl bg-gray-100 p-4">
                          <FixedImage
                            src={item.image}
                            alt={item.name}
                            width="100%"
                            height="160px"
                          />
                          <h4 className="mt-3 font-semibold text-black">
                            {item.name}
                          </h4>
                          <p className="text-gray-700">{item.category}</p>
                        </div>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => setSelectedOutfitIndex(null)}
                    className="mt-6 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800"
                  >
                    Back to Grid View
                  </button>
                </div>

                {/* Up Next side panel */}
                <div style={{ width: "180px", minWidth: "180px" }} className="flex flex-col gap-3">
                  <h3 className="font-semibold text-black">Up Next</h3>
                  {upNextOutfits.map(({ outfit, index }) => (
                    <button
                      key={outfit.id}
                      onClick={() => setSelectedOutfitIndex(index)}
                      className="rounded-2xl border border-gray-200 bg-white p-3 text-left shadow-md hover:shadow-lg"
                      style={{ width: "180px", minWidth: "180px" }}
                    >
                      <p className="mb-2 text-sm font-semibold text-black">
                        Outfit #{outfit.id.toString().slice(-3)}
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {Array.from({ length: 3 }).map((_, i) => {
                          const itemId = outfit.items[i];
                          const item = items.find((it) => it.id === itemId);
                          return (
                            <FixedImage
                              key={i}
                              src={item?.image}
                              alt={item?.name || ""}
                              width="100%"
                              height="56px"
                            />
                          );
                        })}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selectedOutfitIndex === null && (
              outfits.length === 0 ? (
                <p className="mt-4 text-gray-800">No outfits saved yet.</p>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                  {outfits.map((outfit, index) => (
                    <div
                      key={outfit.id}
                      onClick={() => setSelectedOutfitIndex(index)}
                      className="cursor-pointer rounded-2xl border border-gray-200 bg-white p-4 shadow-md hover:shadow-lg"
                    >
                      <div className="mb-3 flex items-center justify-between">
                        <p className="font-semibold text-black">
                          Outfit #{outfit.id.toString().slice(-3)}
                        </p>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteOutfit(outfit.id, index);
                          }}
                          className="rounded-lg bg-red-500 px-4 py-2 text-white hover:bg-red-600"
                        >
                          Delete
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {Array.from({ length: 3 }).map((_, i) => {
                          const itemId = outfit.items[i];
                          const item = items.find((it) => it.id === itemId);
                          return (
                            <FixedImage
                              key={i}
                              src={item?.image}
                              alt={item?.name || ""}
                              width="100%"
                              height="80px"
                            />
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}
          </>
        )}

 {/* ── BUILDER ── */}
        {view === "builder" && (
          <>
            <h2 className="mt-8 text-2xl font-semibold text-black">
              Outfit Builder
            </h2>

            <div className="mt-6 flex items-start justify-center gap-10">

              {/* Previous column */}
              <div style={{ width: "180px", minWidth: "180px" }} className="flex flex-col">
                <h3 className="mb-4 font-semibold text-black">Previous</h3>
                <div className="flex flex-col gap-4">
                  {CATEGORIES.map((cat) => {
                    const list = getItemsByCategory(cat);
                    const index = builder[cat] || 0;
                    const prevIndex = (index - 1 + list.length) % list.length;
                    const prevItem = list.length > 0 ? list[prevIndex] : null;
                    return (
                      <div
                        key={cat}
                        style={{ height: "220px", minHeight: "220px", maxHeight: "220px" }}
                        className="flex flex-col"
                      >
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          {cat}
                        </p>
                        <button
                          onClick={() =>
                            list.length > 0 &&
                            setBuilder((prev) => ({ ...prev, [cat]: prevIndex }))
                          }
                          disabled={list.length === 0}
                          style={{ height: "192px", minHeight: "192px", maxHeight: "192px", width: "100%" }}
                          className="rounded-2xl border border-gray-200 bg-white p-3 shadow-md hover:shadow-lg text-left flex flex-col overflow-hidden"
                        >
                          <div style={{ height: "148px", minHeight: "148px", maxHeight: "148px", width: "100%", overflow: "hidden" }} className="rounded-lg bg-gray-100 flex items-center justify-center">
                            {prevItem?.image ? (
                              <img
                                src={prevItem.image}
                                alt={prevItem.name}
                                style={{ width: "100%", height: "100%", objectFit: "contain" }}
                              />
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </div>
                          <p className="mt-2 truncate text-sm font-medium text-black">
                            {prevItem?.name ?? "—"}
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Main builder card */}
              <div
                style={{ width: "430px", minWidth: "430px" }}
                className="rounded-2xl border border-gray-200 bg-white p-6 shadow-lg"
              >
                <h3 className="mb-4 text-center text-lg font-semibold text-black">
                  Current Outfit
                </h3>
                <div className="flex flex-col gap-4">
                  {CATEGORIES.map((cat) => {
                    const list = getItemsByCategory(cat);
                    const index = builder[cat] || 0;
                    const current = list[index];
                    return (
                      <div
                        key={cat}
                        style={{ height: "220px", minHeight: "220px", maxHeight: "220px" }}
                        className="rounded-xl bg-gray-100 p-4 overflow-hidden flex flex-col"
                      >
                        <p className="mb-2 font-semibold text-black">{cat}</p>
                        <div
                          style={{ height: "132px", minHeight: "132px", maxHeight: "132px", width: "100%", overflow: "hidden" }}
                          className="rounded-lg bg-white flex items-center justify-center"
                        >
                          {current?.image ? (
                            <img
                              src={current.image}
                              alt={current.name}
                              style={{ width: "100%", height: "100%", objectFit: "contain" }}
                            />
                          ) : (
                            <span className="text-sm text-gray-500">No {cat} added</span>
                          )}
                        </div>
                        <div className="mt-3 flex items-center justify-between">
                          <button
                            onClick={() => cycleItem(cat, "prev")}
                            className="rounded-lg bg-black px-3 py-1.5 text-white hover:bg-gray-800"
                          >
                            ←
                          </button>
                          <p className="truncate px-2 text-center text-sm font-semibold text-black">
                            {current?.name || `No ${cat}`}
                          </p>
                          <button
                            onClick={() => cycleItem(cat, "next")}
                            className="rounded-lg bg-black px-3 py-1.5 text-white hover:bg-gray-800"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  onClick={saveBuilderOutfit}
                  className="mt-6 w-full rounded-lg bg-green-600 px-5 py-3 text-white hover:bg-green-700"
                >
                  Save Outfit
                </button>
              </div>

              {/* Up Next column */}
              <div style={{ width: "180px", minWidth: "180px" }} className="flex flex-col">
                <h3 className="mb-4 font-semibold text-black">Up Next</h3>
                <div className="flex flex-col gap-4">
                  {CATEGORIES.map((cat) => {
                    const list = getItemsByCategory(cat);
                    const index = builder[cat] || 0;
                    const nextIndex = (index + 1) % list.length;
                    const nextItem = list.length > 0 ? list[nextIndex] : null;
                    return (
                      <div
                        key={cat}
                        style={{ height: "220px", minHeight: "220px", maxHeight: "220px" }}
                        className="flex flex-col"
                      >
                        <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          {cat}
                        </p>
                        <button
                          onClick={() =>
                            list.length > 0 &&
                            setBuilder((prev) => ({ ...prev, [cat]: nextIndex }))
                          }
                          disabled={list.length === 0}
                          style={{ height: "192px", minHeight: "192px", maxHeight: "192px", width: "100%" }}
                          className="rounded-2xl border border-gray-200 bg-white p-3 shadow-md hover:shadow-lg text-left flex flex-col overflow-hidden"
                        >
                          <div style={{ height: "148px", minHeight: "148px", maxHeight: "148px", width: "100%", overflow: "hidden" }} className="rounded-lg bg-gray-100 flex items-center justify-center">
                            {nextItem?.image ? (
                              <img
                                src={nextItem.image}
                                alt={nextItem.name}
                                style={{ width: "100%", height: "100%", objectFit: "contain" }}
                              />
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </div>
                          <p className="mt-2 truncate text-sm font-medium text-black">
                            {nextItem?.name ?? "—"}
                          </p>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
        
        {/* ── RANDOM ── */}
        {view === "random" && (
          <>
            <h2 className="mt-8 text-2xl font-semibold text-black">
              Random Outfit
            </h2>

            <p className="mt-4 text-gray-700">
              Generate an outfit using one item from each category.
            </p>

            <button
              onClick={generateRandomOutfit}
              className="mt-6 rounded-lg bg-black px-5 py-3 text-white hover:bg-gray-800"
            >
              Generate Outfit
            </button>

            {randomOutfit.length > 0 && (
              <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-md">
                <h3 className="text-xl font-semibold text-black">
                  Suggested Outfit
                </h3>

                <div className="mt-4 flex flex-col items-center gap-4">
                  {randomOutfit.map((item) => (
                    <div
                      key={item.id}
                      className="w-56 rounded-xl bg-gray-100 p-4"
                    >
                      <FixedImage
                        src={item.image}
                        alt={item.name}
                        width="100%"
                        height="160px"
                      />
                      <h4 className="mt-3 font-semibold text-black">
                        {item.name}
                      </h4>
                      <p className="text-gray-700">{item.category}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex gap-3">
                  <button
                    onClick={saveRandomOutfit}
                    className="rounded-lg bg-green-600 px-5 py-3 text-white hover:bg-green-700"
                  >
                    Save Outfit
                  </button>
                  <button
                    onClick={generateRandomOutfit}
                    className="rounded-lg bg-gray-800 px-5 py-3 text-white hover:bg-gray-700"
                  >
                    Reroll
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}