import React, { useEffect, useMemo, useState } from "react";
import { FiChevronLeft, FiChevronRight, FiMaximize2, FiX } from "react-icons/fi";

const imageContext = require.context(
  "../images",
  true,
  /\.(png|jpe?g|webp|gif|svg)$/i
);

const toTitleCase = (value) =>
  value
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
    .trim();

const getEventName = (segments) => {
  if (!segments.length) {
    return "Gallery";
  }

  return toTitleCase(segments[0]);
};

const buildCollections = () => {
  const items = imageContext.keys().map((path) => {
    const relativePath = path.replace(/^\.\//, "");
    const segments = relativePath.split("/");
    const fileName = segments[segments.length - 1];
    const eventSegments = segments.slice(0, -1);

    return {
      id: path,
      src: imageContext(path),
      fileName,
      eventKey: eventSegments.length ? eventSegments.join("/") : "gallery",
      eventName: getEventName(eventSegments),
      baseName: fileName.replace(/\.[^.]+$/, ""),
    };
  });

  const grouped = items.reduce((accumulator, item) => {
    if (!accumulator[item.eventKey]) {
      accumulator[item.eventKey] = {
        key: item.eventKey,
        name: item.eventName,
        images: [],
      };
    }

    accumulator[item.eventKey].images.push(item);
    return accumulator;
  }, {});

  return Object.values(grouped)
    .map((collection) => ({
      ...collection,
      images: collection.images
        .slice()
        .sort((left, right) =>
          left.fileName.localeCompare(right.fileName, undefined, {
            numeric: true,
            sensitivity: "base",
          })
        )
        .map((image, index) => ({
          ...image,
          title: `${collection.name} ${String(index + 1).padStart(2, "0")}`,
          caption: toTitleCase(image.baseName),
        })),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
};

const collections = buildCollections();
const flatImages = collections.flatMap((collection) => collection.images);
const MAX_VISIBLE_IMAGES = 10;

const Gallery = () => {
  const [activeIndex, setActiveIndex] = useState(null);
  const [expandedEvents, setExpandedEvents] = useState([]);

  const activeImage = activeIndex === null ? null : flatImages[activeIndex];

  useEffect(() => {
    document.body.style.overflow = activeIndex === null ? "" : "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null) {
      return undefined;
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setActiveIndex(null);
        return;
      }

      if (!flatImages.length) {
        return;
      }

      if (event.key === "ArrowRight") {
        setActiveIndex((currentIndex) =>
          currentIndex === null ? 0 : (currentIndex + 1) % flatImages.length
        );
      }

      if (event.key === "ArrowLeft") {
        setActiveIndex((currentIndex) =>
          currentIndex === null
            ? 0
            : (currentIndex - 1 + flatImages.length) % flatImages.length
        );
      }
    };

    window.addEventListener("keydown", onKeyDown);

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex]);

  const imageCountLabel = useMemo(
    () => String(flatImages.length).padStart(2, "0"),
    []
  );

  const isEventExpanded = (eventKey) => expandedEvents.includes(eventKey);

  const toggleEvent = (eventKey) => {
    setExpandedEvents((currentEvents) =>
      currentEvents.includes(eventKey)
        ? currentEvents.filter((currentEvent) => currentEvent !== eventKey)
        : [...currentEvents, eventKey]
    );
  };

  const openImage = (index) => setActiveIndex(index);

  const moveImage = (direction) => {
    if (activeIndex === null || !flatImages.length) {
      return;
    }

    setActiveIndex((currentIndex) => {
      if (currentIndex === null) {
        return 0;
      }

      return (currentIndex + direction + flatImages.length) % flatImages.length;
    });
  };

  if (!flatImages.length) {
    return (
      <main className="min-h-screen px-16 py-16 max-md:px-8">
        <div className="mx-auto max-w-5xl">
          <h1 className="pb-6 text-4xl font-medium">Gallery</h1>
          <p className="text-xl leading-relaxed text-slate-600">
            Add image files to src/images and they will appear here automatically.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-16 py-16 max-md:px-8">
      <section className="mx-auto max-w-7xl">
        <h1 className="pb-6 text-4xl font-medium">Gallery</h1>
        <p className="max-w-4xl text-xl leading-relaxed text-slate-600">
          Browse the event photos grouped by title. Click any photo to view it full screen.
        </p>
      </section>

      <section className="mx-auto max-w-7xl pt-12">
        <div className="space-y-12">
          {collections.map((collection) => (
            <article key={collection.key} className="space-y-4">
              <div className="border-b border-slate-200 pb-3">
                <p className="text-3xl font-semibold text-slate-900 max-md:text-2xl">
                  {collection.name}
                </p>
              </div>

              <div className="grid grid-cols-5 gap-2 sm:grid-cols-3 lg:grid-cols-5">
                {(isEventExpanded(collection.key)
                  ? collection.images
                  : collection.images.slice(0, MAX_VISIBLE_IMAGES)
                ).map((image) => {
                  const flatIndex = flatImages.findIndex(
                    (candidate) => candidate.id === image.id
                  );

                  return (
                    <button
                      key={image.id}
                      type="button"
                      onClick={() => openImage(flatIndex)}
                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-green-700 focus:ring-offset-2"
                    >
                      <div className="relative aspect-square overflow-hidden">
                        <img
                          src={image.src}
                          alt={image.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                        <div className="absolute left-2 top-2 inline-flex rounded-full bg-black/45 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-white">
                          {collection.name}
                        </div>
                        <div className="absolute right-2 top-2 rounded-full bg-black/45 p-2 text-white opacity-0 transition group-hover:opacity-100">
                          <FiMaximize2 className="h-3.5 w-3.5" />
                        </div>
                      </div>
                    </button>
                  );
                })}

                {collection.images.length > MAX_VISIBLE_IMAGES && !isEventExpanded(collection.key) ? (
                  <button
                    type="button"
                    onClick={() => toggleEvent(collection.key)}
                    className="col-span-2 flex items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 py-6 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-green-700 focus:ring-offset-2 sm:col-span-3 lg:col-span-5"
                  >
                    show more
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </section>

      {activeImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.title}
          onClick={() => setActiveIndex(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="relative flex h-screen w-screen flex-col overflow-hidden bg-black"
          >
            <div className="flex items-center justify-between bg-black/80 px-4 py-3 text-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-300">
                  {activeImage.collectionName}
                </p>
                <h2 className="mt-1 text-sm font-semibold">{activeImage.title}</h2>
              </div>

              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                className="inline-flex items-center justify-center rounded-full bg-white/10 p-2 text-white transition hover:bg-white/20"
                aria-label="Close viewer"
              >
                <FiX className="h-5 w-5" />
              </button>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-hidden bg-black">
              <button
                type="button"
                onClick={() => moveImage(-1)}
                className="absolute left-4 top-1/2 z-10 inline-flex -translate-y-1/2 items-center justify-center rounded-full bg-black/45 p-3 text-white transition hover:bg-black/70"
                aria-label="Previous image"
              >
                <FiChevronLeft className="h-5 w-5" />
              </button>

              <img
                src={activeImage.src}
                alt={activeImage.title}
                className="block h-full w-full object-contain"
              />

              <button
                type="button"
                onClick={() => moveImage(1)}
                className="absolute right-4 top-1/2 z-10 inline-flex -translate-y-1/2 items-center justify-center rounded-full bg-black/45 p-3 text-white transition hover:bg-black/70"
                aria-label="Next image"
              >
                <FiChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-between bg-black/80 px-4 py-3 text-xs text-white">
              <span>{activeImage.caption}</span>
              <span>
                {String(activeIndex + 1).padStart(2, "0")} / {String(flatImages.length).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
};

export default Gallery;