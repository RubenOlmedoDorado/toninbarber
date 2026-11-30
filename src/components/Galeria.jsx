import React, { useEffect, useState } from 'react';

const fotos = [
  {
    src: '/gallery/corte7.jpg',
    alt: 'Diseño Freestyle a Navaja & Fade',
    position: 'object-[center_25%]',
  },
  {
    src: '/gallery/corte6.jpg',
    alt: 'Taper Fade & Textura Mullet',
    position: 'object-[center_30%]',
  },
  {
    src: '/gallery/corte1.png',
    alt: 'Degradado Fade & Tijera',
    position: 'object-center',
  },
  {
    src: '/gallery/corte2.png',
    alt: 'Textura Superior & Acabado Mate',
    position: 'object-center',
  },
  {
    src: '/gallery/corte3.png',
    alt: 'Corte Urbano Street Style',
    position: 'object-center',
  },
  {
    src: '/gallery/corte4.png',
    alt: 'Perfilado de Barba & Ritual Navaja',
    position: 'object-center',
  },
  {
    src: '/gallery/corte5.png',
    alt: 'Diseño Personalizado & Fade',
    position: 'object-center',
  },
];

const Galeria = () => {
  const [activeIndex, setActiveIndex] = useState(null);

  useEffect(() => {
    if (activeIndex === null) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev + 1) % fotos.length);
      }
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev - 1 + fotos.length) % fotos.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex]);

  const activeImage = activeIndex !== null ? fotos[activeIndex] : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Grid Responsive: 2 columnas en móvil, 3 columnas en escritorio */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {fotos.map((foto, index) => (
          <button
            key={foto.src}
            type="button"
            onClick={() => setActiveIndex(index)}
            style={{ animationDelay: `${index * 60}ms` }}
            aria-label={`Ampliar ${foto.alt}`}
            className="animate-fade-slide-in group relative aspect-square w-full text-left rounded-2xl overflow-hidden bg-surface-container-low border border-outline-variant/30 hover:border-primary/60 cursor-pointer shadow-md transition-all duration-300 hover:shadow-[0_14px_30px_rgba(0,0,0,0.65)] hover:-translate-y-1.5 focus:outline-none focus:ring-2 focus:ring-primary/60"
          >
            <img
              src={foto.src}
              alt={foto.alt}
              className={`w-full h-full object-cover ${foto.position || 'object-center'} transition-transform duration-700 ease-out group-hover:scale-110`}
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
              <span className="text-[11px] font-medium text-white/90 truncate pr-9">
                {foto.alt}
              </span>
            </div>
            {/* Icono de expandir en la esquina inferior derecha */}
            <div className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-full bg-surface-container-high/90 text-primary border border-primary/30 flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:bg-primary group-hover:text-on-primary-fixed shadow-md">
              <span className="material-symbols-outlined text-[18px]">zoom_in</span>
            </div>
          </button>
        ))}
      </div>

      {/* Botón Instagram estilo Toñín Barber */}
      <div className="flex justify-center mt-2">
        <a
          href="https://instagram.com/tonin.barber"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-primary border border-outline-variant/30 hover:border-primary/50 font-label-button text-xs sm:text-sm uppercase tracking-wider font-bold transition-all duration-300 hover:-translate-y-0.5 shadow-md active:scale-95 group"
        >
          <span className="material-symbols-outlined text-lg text-primary transition-transform duration-300 group-hover:scale-110">
            photo_camera
          </span>
          <span>Ver más trabajos en Instagram</span>
          <span className="material-symbols-outlined text-sm group-hover:translate-x-1.5 transition-transform duration-300">
            arrow_forward
          </span>
        </a>
      </div>

      {/* Modal Lightbox fluido con navegación entre fotos */}
      {activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Vista ampliada del corte"
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 animate-fade-slide-in"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative max-w-lg sm:max-w-xl w-full max-h-[88vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="absolute -top-12 right-0 w-10 h-10 rounded-full bg-surface-container-high text-on-surface hover:text-primary hover:bg-surface-container-highest flex items-center justify-center transition-colors border border-outline-variant/40"
              aria-label="Cerrar vista previa"
            >
              <span className="material-symbols-outlined text-2xl">close</span>
            </button>

            <img
              key={activeImage.src}
              src={activeImage.src}
              alt={activeImage.alt}
              className="animate-fade-slide-in w-full h-auto max-h-[74vh] object-contain rounded-2xl shadow-2xl border border-outline-variant/30 bg-surface-container-lowest"
            />

            <div className="w-full flex items-center justify-between gap-3 mt-3">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev - 1 + fotos.length) % fotos.length)
                }
                className="px-3 py-1.5 rounded-xl bg-surface-container-high/90 hover:bg-primary hover:text-on-primary-fixed text-on-surface border border-outline-variant/30 text-xs font-label-tag uppercase tracking-wider flex items-center gap-1 transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-[16px]">
                  chevron_left
                </span>
                Anterior
              </button>

              <p className="text-on-surface-variant text-xs sm:text-sm text-center font-medium font-body-md truncate">
                {activeImage.alt} ·{' '}
                <span className="text-primary font-bold">
                  {activeIndex + 1}/{fotos.length}
                </span>
              </p>

              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev + 1) % fotos.length)
                }
                className="px-3 py-1.5 rounded-xl bg-surface-container-high/90 hover:bg-primary hover:text-on-primary-fixed text-on-surface border border-outline-variant/30 text-xs font-label-tag uppercase tracking-wider flex items-center gap-1 transition-all active:scale-95"
              >
                Siguiente
                <span className="material-symbols-outlined text-[16px]">
                  chevron_right
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Galeria;
